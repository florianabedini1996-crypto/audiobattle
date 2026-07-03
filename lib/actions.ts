// lib/actions.ts
// All privileged writes. These run on the server with the service role, so they
// are the only place rules are enforced:
//   - host actions verify room.host_session_id === caller session
//   - one_submission_per_guest enforced before insert (DB unique index backs it)
//   - votes assigned a weight and deduped (DB unique constraint backs it)
//   - audio links validated; uploads use server-issued signed URLs
// Clients call these directly (App Router server actions); they cannot write to
// Supabase any other way because RLS gives anon SELECT-only.
"use server";

import { getSupabaseServiceClient } from "@/lib/supabase/server";
import { CODE_CHARS } from "@/lib/constants";
import { isValidAudioLink } from "@/lib/format";
import { splitCents, TIERS } from "@/lib/pricing";
import { checkRateLimit } from "@/lib/ratelimit";
import { verifyTurnstile } from "@/lib/turnstile";
import { moderateText } from "@/lib/moderation";
import { MONETIZATION_ENABLED } from "@/lib/flags";
import { captureError } from "@/lib/monitoring";
import {
  advanceState,
  disqualify,
  nextBattle,
  openVoting,
  pauseBattle,
  pickPair,
  resolveBattle,
  resumeBattle,
  skipBattle,
  startOrContinue,
} from "@/lib/battle-engine";
import type {
  Battle,
  CreateRoomInput,
  EngineState,
  HostActionType,
  PaymentKind,
  Room,
  Submission,
  SubmissionTier,
  Vote,
} from "@/types/audiobattle";

type Result<T = void> =
  | ({ ok: true } & (T extends void ? {} : { data: T }))
  | { ok: false; error: string };

function genCode() {
  let c = "";
  for (let i = 0; i < 6; i++)
    c += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  return c;
}

/** Map a missing-schema Postgres error to a clear, actionable message. */
function schemaHint(message: string): string | null {
  const m = message.toLowerCase();
  if (
    (m.includes("payments") && (m.includes("does not exist") || m.includes("could not find"))) ||
    (m.includes("tier") && (m.includes("column") || m.includes("could not find"))) ||
    m.includes("schema cache")
  ) {
    return "Database not migrated yet. Run supabase/migration_all.sql in the Supabase SQL editor, then try again.";
  }
  return null;
}

/** True if this session was blocked by the host in this room. */
async function isBlocked(sb: ReturnType<typeof getSupabaseServiceClient>, roomId: string, sessionId: string): Promise<boolean> {
  const { data } = await sb
    .from("blocked_sessions")
    .select("session_id")
    .eq("room_id", roomId)
    .eq("session_id", sessionId)
    .maybeSingle();
  return !!data;
}

// ---------------------------------------------------------------------------
// load + persist helpers
// ---------------------------------------------------------------------------
async function loadEngineState(code: string): Promise<EngineState | null> {
  const sb = getSupabaseServiceClient();
  const { data: room } = await sb
    .from("rooms")
    .select("*")
    .eq("code", code)
    .maybeSingle();
  if (!room) return null;
  const [{ data: submissions }, { data: battles }, { data: votes }] =
    await Promise.all([
      sb.from("submissions").select("*").eq("room_id", room.id),
      sb.from("battles").select("*").eq("room_id", room.id),
      sb.from("votes").select("*").eq("room_id", room.id),
    ]);
  return {
    room: room as Room,
    submissions: (submissions ?? []) as Submission[],
    battles: (battles ?? []) as Battle[],
    votes: (votes ?? []) as Vote[],
    newFeed: [],
    deleteVotesForBattles: [],
  };
}

/** Persist the engine's mutated state, writing only what changed. */
async function persist(before: EngineState, after: EngineState) {
  const sb = getSupabaseServiceClient();

  // rooms (bump optimistic version)
  await sb
    .from("rooms")
    .update({
      status: after.room.status,
      paused: after.room.paused,
      paused_remaining_ms: after.room.paused_remaining_ms,
      submissions_open: after.room.submissions_open,
      selection_mode: after.room.selection_mode,
      blind_mode: after.room.blind_mode,
      current_round: after.room.current_round,
      current_battle_id: after.room.current_battle_id,
      battle_number: after.room.battle_number,
      final_winner_id: after.room.final_winner_id,
      version: after.room.version + 1,
      killed: after.room.killed,
    })
    .eq("id", after.room.id)
    .eq("version", before.room.version); // optimistic concurrency guard

  // submissions: update only rows whose mutable fields changed
  const beforeSub = new Map(before.submissions.map((s) => [s.id, s]));
  for (const s of after.submissions) {
    const b = beforeSub.get(s.id);
    if (
      !b ||
      b.status !== s.status ||
      b.round_number !== s.round_number ||
      b.pinned !== s.pinned
    ) {
      await sb
        .from("submissions")
        .update({ status: s.status, round_number: s.round_number, pinned: s.pinned })
        .eq("id", s.id);
    }
  }

  // battles: insert new, update changed
  const beforeBat = new Map(before.battles.map((b) => [b.id, b]));
  for (const bat of after.battles) {
    const prev = beforeBat.get(bat.id);
    if (!prev) {
      await sb.from("battles").insert(bat);
    } else if (
      prev.status !== bat.status ||
      prev.winner_submission_id !== bat.winner_submission_id ||
      prev.tie_rounds !== bat.tie_rounds ||
      prev.voting_started_at !== bat.voting_started_at ||
      prev.voting_ends_at !== bat.voting_ends_at ||
      prev.ended_at !== bat.ended_at
    ) {
      await sb
        .from("battles")
        .update({
          status: bat.status,
          winner_submission_id: bat.winner_submission_id,
          tie_rounds: bat.tie_rounds,
          started_at: bat.started_at,
          voting_started_at: bat.voting_started_at,
          voting_ends_at: bat.voting_ends_at,
          ended_at: bat.ended_at,
        })
        .eq("id", bat.id);
    }
  }

  // sudden-death vote clears
  for (const battleId of after.deleteVotesForBattles) {
    await sb.from("votes").delete().eq("battle_id", battleId);
  }

  // feed events
  if (after.newFeed.length) {
    await sb.from("feed_events").insert(
      after.newFeed.map((f) => ({ room_id: after.room.id, type: f.type, text: f.text }))
    );
  }
}

function snapshot(state: EngineState): EngineState {
  return JSON.parse(JSON.stringify(state));
}

// ---------------------------------------------------------------------------
// create room
// ---------------------------------------------------------------------------
export async function createRoom(
  input: CreateRoomInput,
  hostSessionId: string,
  turnstileToken?: string
): Promise<Result<{ code: string }>> {
  if (!hostSessionId) return { ok: false, error: "Missing session." };
  const rl = checkRateLimit("createRoom", hostSessionId);
  if (!rl.ok) return { ok: false, error: `Too many rooms created. Try again in ${Math.ceil(rl.retryAfterMs / 1000)}s.` };
  if (!(await verifyTurnstile(turnstileToken))) return { ok: false, error: "Bot check failed. Please retry." };
  if (!input.title.trim()) return { ok: false, error: "Event name is required." };
  const modErr = moderateText(input.title, "event name") || moderateText(input.theme || "", "theme");
  if (modErr) return { ok: false, error: modErr };
  if (input.minSubmissions < 2)
    return { ok: false, error: "Min submissions must be at least 2." };
  if (input.maxSubmissions < input.minSubmissions)
    return { ok: false, error: "Max entries can't be lower than min submissions." };

  const sb = getSupabaseServiceClient();
  // retry on the rare code collision
  for (let attempt = 0; attempt < 5; attempt++) {
    const code = genCode();
    const { data, error } = await sb
      .from("rooms")
      .insert({
        code,
        slug: code,
        host_session_id: hostSessionId,
        title: input.title.trim(),
        theme: input.theme.trim() || null,
        mode: "tournament",
        min_submissions: input.minSubmissions,
        max_submissions: input.maxSubmissions,
        submission_mode: input.submissionMode,
        allow_uploads: input.subType !== "links",
        allow_links: input.subType !== "uploads",
        one_submission_per_guest: input.oneSubmissionPerGuest,
        voting_duration_seconds: input.votingDurationSeconds,
        host_vote_weight: input.hostVoteWeight,
        guest_vote_weight: input.guestVoteWeight,
        tie_behavior: input.tieBehavior,
        selection_mode: input.selectionMode,
        blind_mode: input.blindMode,
      })
      .select("id, code")
      .single();

    if (!error && data) {
      await sb.from("feed_events").insert({
        room_id: data.id,
        type: "room",
        text: "Battle Event created",
      });
      return { ok: true, data: { code: data.code } };
    }
    if (error && !`${error.message}`.includes("duplicate")) {
      return { ok: false, error: `Storage error: ${error.message}` };
    }
  }
  return { ok: false, error: "Could not generate a unique room code. Try again." };
}

// ---------------------------------------------------------------------------
// join (register guest display name)
// ---------------------------------------------------------------------------
export async function joinRoom(
  code: string,
  sessionId: string,
  name: string
): Promise<Result> {
  if (!sessionId || !name.trim()) return { ok: false, error: "Missing name." };
  const modErr = moderateText(name, "name");
  if (modErr) return { ok: false, error: modErr };
  const sb = getSupabaseServiceClient();
  const { data: room } = await sb.from("rooms").select("id, killed").eq("code", code).maybeSingle();
  if (!room) return { ok: false, error: "Room not found." };
  if (room.killed) return { ok: false, error: "This event has been closed by the host." };
  if (await isBlocked(sb, room.id, sessionId)) return { ok: false, error: "You can't join this event." };
  const { error } = await sb
    .from("guests")
    .upsert(
      { room_id: room.id, session_id: sessionId, display_name: name.trim() },
      { onConflict: "room_id,session_id" }
    );
  if (error) return { ok: false, error: error.message };
  await sb.from("feed_events").insert({ room_id: room.id, type: "guest", text: `${name.trim()} joined` });
  return { ok: true };
}

// ---------------------------------------------------------------------------
// signed upload URL (keeps the audio bucket closed to anonymous writes)
// ---------------------------------------------------------------------------
export async function createSignedUpload(
  code: string,
  sessionId: string,
  fileName: string
): Promise<Result<{ path: string; token: string }>> {
  const sb = getSupabaseServiceClient();
  const { data: room } = await sb.from("rooms").select("id").eq("code", code).maybeSingle();
  if (!room) return { ok: false, error: "Room not found." };
  const safe = fileName.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-60);
  const path = `${room.id}/${sessionId}-${Date.now()}-${safe}`;
  const { data, error } = await sb.storage.from("audio").createSignedUploadUrl(path);
  if (error || !data) return { ok: false, error: error?.message || "Upload URL failed." };
  return { ok: true, data: { path: data.path, token: data.token } };
}

export async function publicAudioUrl(path: string): Promise<string> {
  const sb = getSupabaseServiceClient();
  return sb.storage.from("audio").getPublicUrl(path).data.publicUrl;
}

// ---------------------------------------------------------------------------
// submit a drop
// ---------------------------------------------------------------------------
export async function submitDrop(
  code: string,
  sessionId: string,
  payload: {
    title: string;
    submitterName: string;
    socialHandle: string;
    sourceType: "upload" | "link";
    audioUrl: string; // public URL (link or uploaded file's public URL)
    tier?: SubmissionTier;
    paymentId?: string; // required for paid tiers
  },
  turnstileToken?: string
): Promise<Result> {
  if (!sessionId) return { ok: false, error: "Missing session." };
  const rl = checkRateLimit("submitDrop", sessionId);
  if (!rl.ok) return { ok: false, error: `Slow down — try again in ${Math.ceil(rl.retryAfterMs / 1000)}s.` };
  if (!(await verifyTurnstile(turnstileToken))) return { ok: false, error: "Bot check failed. Please retry." };
  if (!payload.title.trim() || !payload.submitterName.trim())
    return { ok: false, error: "Title and name are required." };
  const modErr = moderateText(payload.title, "title") || moderateText(payload.submitterName, "name");
  if (modErr) return { ok: false, error: modErr };
  if (payload.sourceType === "link" && !isValidAudioLink(payload.audioUrl))
    return { ok: false, error: "That audio link doesn't look valid." };
  if (!payload.audioUrl) return { ok: false, error: "Missing audio." };

  // Free Soft Launch: force everyone to Standard when monetization is off.
  const tier: SubmissionTier = MONETIZATION_ENABLED ? (payload.tier || "standard") : "standard";
  const sb = getSupabaseServiceClient();
  const { data: room } = await sb.from("rooms").select("*").eq("code", code).maybeSingle();
  if (!room) return { ok: false, error: "Room not found." };
  if (room.killed) return { ok: false, error: "This event has been closed by the host." };
  if (await isBlocked(sb, room.id, sessionId)) return { ok: false, error: "You can't submit to this event." };
  if (!room.submissions_open) return { ok: false, error: "Submissions are closed." };

  // Paid tiers must reference an unconsumed matching payment.
  if (tier !== "standard") {
    if (!payload.paymentId) return { ok: false, error: "Payment required for this tier." };
    const { data: pay } = await sb
      .from("payments")
      .select("id, kind, submission_id, session_id")
      .eq("id", payload.paymentId)
      .maybeSingle();
    if (!pay || pay.session_id !== sessionId || pay.kind !== tier || pay.submission_id)
      return { ok: false, error: "Payment could not be verified." };
  }

  const { count } = await sb
    .from("submissions")
    .select("id", { count: "exact", head: true })
    .eq("room_id", room.id);
  if (room.max_submissions && (count ?? 0) >= room.max_submissions)
    return { ok: false, error: "Submissions are full." };

  if (room.one_submission_per_guest) {
    const { data: existing } = await sb
      .from("submissions")
      .select("id")
      .eq("room_id", room.id)
      .eq("guest_session_id", sessionId)
      .maybeSingle();
    if (existing) return { ok: false, error: "You already submitted an entry." };
  }

  const { data: inserted, error } = await sb.from("submissions").insert({
    room_id: room.id,
    guest_session_id: sessionId,
    title: payload.title.trim(),
    submitter_name: payload.submitterName.trim(),
    social_handle: payload.socialHandle.trim() || null,
    source_type: payload.sourceType,
    audio_url: payload.audioUrl,
    status: "in_pool",
    tier,
    round_number: room.current_round,
  }).select("id").single();
  if (error) {
    if (`${error.message}`.includes("duplicate"))
      return { ok: false, error: "You already submitted an entry." };
    return { ok: false, error: schemaHint(error.message) || error.message };
  }

  // consume the payment + shout out featured drops
  if (tier !== "standard" && payload.paymentId && inserted) {
    await sb.from("payments").update({ submission_id: inserted.id }).eq("id", payload.paymentId);
  }
  if (tier === "featured") {
    await sb.from("feed_events").insert({ room_id: room.id, type: "submission", text: `⭐ Featured drop: "${payload.title.trim()}" by ${payload.submitterName.trim()}` });
  }

  const newCount = (count ?? 0) + 1;
  if (room.max_submissions && newCount >= room.max_submissions)
    await sb.from("rooms").update({ submissions_open: false }).eq("id", room.id);

  await sb.from("feed_events").insert({
    room_id: room.id,
    type: "submission",
    text: `${payload.submitterName.trim()} dropped "${payload.title.trim()}"`,
  });
  return { ok: true };
}

// ---------------------------------------------------------------------------
// monetization: mock purchases (Stripe-ready seam), donations, revenue
// ---------------------------------------------------------------------------
export async function mockPurchase(
  code: string,
  sessionId: string,
  kind: PaymentKind,
  amountCents: number,
  opts?: { supporterName?: string; note?: string }
): Promise<Result<{ paymentId: string }>> {
  if (!MONETIZATION_ENABLED) return { ok: false, error: "Payments are disabled." };
  if (!sessionId) return { ok: false, error: "Missing session." };
  if (!Number.isInteger(amountCents) || amountCents <= 0)
    return { ok: false, error: "Invalid amount." };
  const sb = getSupabaseServiceClient();
  const { data: room } = await sb.from("rooms").select("id").eq("code", code).maybeSingle();
  if (!room) return { ok: false, error: "Room not found." };
  const { creator, platform } = splitCents(amountCents);
  // NOTE: this records a completed 'mock' payment immediately. To go live,
  // create a Stripe Checkout session here instead and insert the row from the
  // webhook on payment success — callers and the ledger shape stay identical.
  const { data, error } = await sb
    .from("payments")
    .insert({
      room_id: room.id, session_id: sessionId, kind, amount_cents: amountCents,
      creator_cents: creator, platform_cents: platform, provider: "mock",
      supporter_name: opts?.supporterName || null, note: opts?.note || null,
    })
    .select("id")
    .single();
  if (error || !data) return { ok: false, error: (error && schemaHint(error.message)) || error?.message || "Payment failed." };
  return { ok: true, data: { paymentId: data.id } };
}

export async function supportCreator(
  code: string,
  sessionId: string,
  amountCents: number,
  supporterName: string,
  note: string
): Promise<Result> {
  const res = await mockPurchase(code, sessionId, "support", amountCents, { supporterName, note });
  if (!res.ok) return res;
  const sb = getSupabaseServiceClient();
  const { data: room } = await sb.from("rooms").select("id").eq("code", code).maybeSingle();
  if (room) {
    await sb.from("feed_events").insert({
      room_id: room.id, type: "champion",
      text: `💸 ${supporterName || "Someone"} supported with ${(amountCents / 100).toFixed(2)}${note ? ` — "${note}"` : ""}`,
    });
  }
  return { ok: true };
}

export async function getRevenue(
  code: string,
  hostSessionId: string
): Promise<Result<{ totalCents: number; creatorCents: number; platformCents: number; byKind: Record<string, number>; recent: { kind: string; amount_cents: number; supporter_name: string | null; created_at: string }[] }>> {
  const sb = getSupabaseServiceClient();
  const { data: room } = await sb.from("rooms").select("id, host_session_id").eq("code", code).maybeSingle();
  if (!room) return { ok: false, error: "Room not found." };
  if (room.host_session_id !== hostSessionId) return { ok: false, error: "Host only." };
  const { data: rows } = await sb
    .from("payments")
    .select("kind, amount_cents, creator_cents, platform_cents, supporter_name, created_at")
    .eq("room_id", room.id)
    .order("created_at", { ascending: false });
  const list = rows ?? [];
  const totalCents = list.reduce((a, p) => a + p.amount_cents, 0);
  const creatorCents = list.reduce((a, p) => a + p.creator_cents, 0);
  const platformCents = list.reduce((a, p) => a + p.platform_cents, 0);
  const byKind: Record<string, number> = {};
  for (const p of list) byKind[p.kind] = (byKind[p.kind] || 0) + p.amount_cents;
  return { ok: true, data: { totalCents, creatorCents, platformCents, byKind, recent: list.slice(0, 8) } };
}

// ---------------------------------------------------------------------------
// cast a vote (dedupe enforced by DB unique constraint)
// ---------------------------------------------------------------------------
export async function castVote(
  code: string,
  sessionId: string,
  battleId: string,
  selectedSubmissionId: string
): Promise<Result> {
  if (!sessionId) return { ok: false, error: "Missing session." };
  const rl = checkRateLimit("castVote", sessionId);
  if (!rl.ok) return { ok: false, error: "Too many votes too fast." };
  const sb = getSupabaseServiceClient();
  const { data: room } = await sb.from("rooms").select("*").eq("code", code).maybeSingle();
  if (!room) return { ok: false, error: "Room not found." };
  if (room.killed) return { ok: false, error: "This event has been closed." };
  if (await isBlocked(sb, room.id, sessionId)) return { ok: false, error: "You can't vote in this event." };

  const { data: battle } = await sb
    .from("battles")
    .select("*")
    .eq("id", battleId)
    .maybeSingle();
  if (!battle || battle.status !== "active")
    return { ok: false, error: "Voting is closed for this battle." };
  if (
    selectedSubmissionId !== battle.left_submission_id &&
    selectedSubmissionId !== battle.right_submission_id
  )
    return { ok: false, error: "Invalid choice." };

  const isHost = room.host_session_id === sessionId;
  const { error } = await sb.from("votes").insert({
    room_id: room.id,
    battle_id: battleId,
    voter_session_id: sessionId,
    voter_type: isHost ? "host" : "guest",
    selected_submission_id: selectedSubmissionId,
    vote_weight: isHost ? room.host_vote_weight : room.guest_vote_weight,
  });
  if (error) {
    if (`${error.message}`.includes("duplicate"))
      return { ok: false, error: "Your vote is already locked in." };
    return { ok: false, error: error.message };
  }
  await sb.from("feed_events").insert({
    room_id: room.id,
    type: "vote",
    text: isHost ? "Host voted" : "New vote in",
  });
  return { ok: true };
}

// ---------------------------------------------------------------------------
// host actions (single verified entry point)
// ---------------------------------------------------------------------------
export async function hostAction(
  code: string,
  sessionId: string,
  action: HostActionType,
  payload?: { winnerId?: string; subId?: string; selectionMode?: Room["selection_mode"]; manualIds?: string[]; battleId?: string; blockSessionId?: string }
): Promise<Result> {
  const state = await loadEngineState(code);
  if (!state) return { ok: false, error: "Room not found." };
  if (state.room.host_session_id !== sessionId)
    return { ok: false, error: "Only the host can do that." }; // <-- host verification

  if (state.room.killed && action !== "kill_room")
    return { ok: false, error: "This event has ended." };

  const sb = getSupabaseServiceClient();

  // Safety actions write directly (not part of the engine state machine).
  if (action === "block_session") {
    if (!payload?.blockSessionId) return { ok: false, error: "Missing session to block." };
    await sb.from("blocked_sessions").upsert(
      { room_id: state.room.id, session_id: payload.blockSessionId },
      { onConflict: "room_id,session_id" }
    );
    // also DQ any of their submissions
    const before = snapshot(state);
    for (const s of state.submissions) {
      if (s.guest_session_id === payload.blockSessionId && !["eliminated", "disqualified", "winner"].includes(s.status)) {
        disqualify(state, s.id);
      }
    }
    await persist(before, state);
    await sb.from("feed_events").insert({ room_id: state.room.id, type: "removed", text: "A participant was blocked by the host" });
    return { ok: true };
  }
  if (action === "kill_room") {
    state.room.killed = true;
    state.room.submissions_open = false;
    await sb.from("rooms").update({ killed: true, submissions_open: false }).eq("id", state.room.id);
    await sb.from("feed_events").insert({ room_id: state.room.id, type: "room", text: "Event closed by host (kill switch)" });
    return { ok: true };
  }

  const before = snapshot(state);
  const findBattle = (id?: string) =>
    state.battles.find((b) => b.id === (id || state.room.current_battle_id));

  switch (action) {
    case "start_battle":
      if (!state.room.current_battle_id) startOrContinue(state);
      break;
    case "start_manual":
      if (!state.room.current_battle_id && payload?.manualIds) {
        advanceState(state);
        pickPair(state, payload.manualIds);
      }
      break;
    case "next_battle":
      nextBattle(state);
      break;
    case "open_voting":
      openVoting(state);
      break;
    case "resolve": {
      const b = findBattle(payload?.battleId);
      if (b) resolveBattle(state, b, null);
      break;
    }
    case "pick_winner": {
      const b = findBattle(payload?.battleId);
      if (b) resolveBattle(state, b, payload?.winnerId || null);
      break;
    }
    case "disqualify_in_battle": {
      const b = findBattle(payload?.battleId);
      if (b && payload?.subId) {
        const sub = state.submissions.find((s) => s.id === payload.subId);
        if (sub) sub.status = "disqualified";
        resolveBattle(
          state,
          b,
          b.left_submission_id === payload.subId
            ? b.right_submission_id
            : b.left_submission_id
        );
      }
      break;
    }
    case "disqualify":
      if (payload?.subId) disqualify(state, payload.subId);
      break;
    case "skip":
      skipBattle(state);
      break;
    case "pause":
      pauseBattle(state);
      break;
    case "resume":
      resumeBattle(state);
      break;
    case "toggle_submissions":
      state.room.submissions_open = !state.room.submissions_open;
      state.room.status =
        !state.room.submissions_open && state.room.status === "collecting"
          ? "closed"
          : state.room.submissions_open && state.room.status === "closed"
          ? "collecting"
          : state.room.status;
      break;
    case "toggle_blind":
      state.room.blind_mode = !state.room.blind_mode;
      break;
    case "set_selection_mode":
      if (payload?.selectionMode) state.room.selection_mode = payload.selectionMode;
      break;
    case "pin":
      if (payload?.subId) {
        const s = state.submissions.find((x) => x.id === payload.subId);
        if (s) s.pinned = !s.pinned;
      }
      break;
    default:
      return { ok: false, error: "Unknown action." };
  }

  await persist(before, state);
  return { ok: true };
}

// ---------------------------------------------------------------------------
// DEV-ONLY tooling: seed demo drops + simulate votes for local testing.
// Hard-gated to non-production on the server, and host-verified. These insert
// completely normal rows, so the battle engine treats them like real entries.
// ---------------------------------------------------------------------------
const DEMO_DROPS: { title: string; submitter_name: string; handle: string; url: string; tier: SubmissionTier }[] = [
  { title: "Neon Runner", submitter_name: "OBLA", handle: "@obla", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3", tier: "featured" },
  { title: "Midnight Bounce", submitter_name: "FLOVE", handle: "@flove", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3", tier: "priority" },
  { title: "Ghost Melody", submitter_name: "LUNA", handle: "@luna", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3", tier: "super" },
  { title: "Redline Demo", submitter_name: "KAI", handle: "@kai", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-5.mp3", tier: "standard" },
];

export async function seedDemoDrops(
  code: string,
  hostSessionId: string
): Promise<Result<{ inserted: number }>> {
  if (process.env.NODE_ENV === "production")
    return { ok: false, error: "Demo seeding is disabled in production." };
  const sb = getSupabaseServiceClient();
  const { data: room } = await sb.from("rooms").select("id, host_session_id").eq("code", code).maybeSingle();
  if (!room) return { ok: false, error: "Room not found." };
  if (room.host_session_id !== hostSessionId) return { ok: false, error: "Only the host can seed demo drops." };

  const { data: roomFull } = await sb.from("rooms").select("current_round").eq("id", room.id).single();
  const round = roomFull?.current_round ?? 1;
  const rows = DEMO_DROPS.map((d) => ({
    room_id: room.id,
    guest_session_id: `demo-${crypto.randomUUID()}`,
    title: d.title,
    submitter_name: d.submitter_name,
    social_handle: d.handle,
    source_type: "link" as const,
    audio_url: d.url,
    status: "in_pool" as const,
    tier: d.tier,
    round_number: round,
  }));
  const { data: insertedRows, error } = await sb.from("submissions").insert(rows).select("id, tier, title, submitter_name");
  if (error) return { ok: false, error: error.message };

  // record mock payments for the paid demo tiers so the revenue dashboard has data
  const payRows = (insertedRows ?? [])
    .filter((s) => s.tier !== "standard")
    .map((s) => {
      const amount = TIERS[s.tier as SubmissionTier].priceCents;
      const { creator, platform } = splitCents(amount);
      return { room_id: room.id, session_id: `demo`, kind: s.tier as PaymentKind, amount_cents: amount, creator_cents: creator, platform_cents: platform, provider: "mock" as const, submission_id: s.id };
    });
  if (payRows.length) await sb.from("payments").insert(payRows);

  const feed = DEMO_DROPS.map((d) => ({ room_id: room.id, type: "submission", text: `${d.submitter_name} dropped "${d.title}" (demo)` }));
  const featured = (insertedRows ?? []).find((s) => s.tier === "featured");
  if (featured) feed.unshift({ room_id: room.id, type: "submission", text: `⭐ Featured drop: "${featured.title}" by ${featured.submitter_name}` });
  await sb.from("feed_events").insert(feed);
  return { ok: true, data: { inserted: rows.length } };
}

export async function simulateVotes(
  code: string,
  hostSessionId: string,
  battleId: string,
  count = 9
): Promise<Result<{ inserted: number }>> {
  if (process.env.NODE_ENV === "production")
    return { ok: false, error: "Vote simulation is disabled in production." };
  const sb = getSupabaseServiceClient();
  const { data: room } = await sb.from("rooms").select("id, host_session_id").eq("code", code).maybeSingle();
  if (!room) return { ok: false, error: "Room not found." };
  if (room.host_session_id !== hostSessionId) return { ok: false, error: "Only the host can simulate votes." };
  const { data: battle } = await sb.from("battles").select("*").eq("id", battleId).maybeSingle();
  if (!battle || battle.status !== "active") return { ok: false, error: "No active battle to vote on." };

  const rows = Array.from({ length: count }, () => ({
    room_id: room.id,
    battle_id: battleId,
    voter_session_id: `sim-${crypto.randomUUID()}`,
    voter_type: "guest" as const,
    selected_submission_id: Math.random() < 0.5 ? battle.left_submission_id : battle.right_submission_id,
    vote_weight: 1,
  }));
  const { error } = await sb.from("votes").insert(rows);
  if (error) return { ok: false, error: error.message };
  await sb.from("feed_events").insert({ room_id: room.id, type: "vote", text: `${count} simulated votes` });
  return { ok: true, data: { inserted: rows.length } };
}

// ---------------------------------------------------------------------------
// moderation: report a drop + copyright takedown intake
// ---------------------------------------------------------------------------
export async function reportSubmission(
  code: string,
  sessionId: string,
  submissionId: string,
  reason: string
): Promise<Result> {
  const rl = checkRateLimit("report", sessionId || "anon");
  if (!rl.ok) return { ok: false, error: "You've reported a lot recently. Try again later." };
  const sb = getSupabaseServiceClient();
  const { data: room } = await sb.from("rooms").select("id").eq("code", code).maybeSingle();
  if (!room) return { ok: false, error: "Room not found." };
  await sb.from("reports").insert({
    room_id: room.id, submission_id: submissionId || null,
    reporter_session_id: sessionId || null, reason: (reason || "").slice(0, 500),
  });
  return { ok: true };
}

export async function submitTakedown(input: {
  roomCode?: string;
  submissionId?: string;
  claimantName: string;
  claimantEmail: string;
  workDescription: string;
  infringingUrl?: string;
  statement?: string;
}): Promise<Result> {
  const rl = checkRateLimit("takedown", (input.claimantEmail || "anon").toLowerCase());
  if (!rl.ok) return { ok: false, error: "Too many requests. Please try again later." };
  if (!input.claimantName?.trim() || !input.claimantEmail?.trim() || !input.workDescription?.trim())
    return { ok: false, error: "Name, email and a description of the work are required." };
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(input.claimantEmail))
    return { ok: false, error: "Please enter a valid email." };
  try {
    const sb = getSupabaseServiceClient();
    const { error } = await sb.from("takedown_requests").insert({
      room_code: input.roomCode || null,
      submission_id: input.submissionId || null,
      claimant_name: input.claimantName.trim(),
      claimant_email: input.claimantEmail.trim(),
      work_description: input.workDescription.trim(),
      infringing_url: input.infringingUrl?.trim() || null,
      statement: input.statement?.trim() || null,
    });
    if (error) return { ok: false, error: schemaHint(error.message) || error.message };
    return { ok: true };
  } catch (e) {
    captureError(e, { where: "submitTakedown" });
    return { ok: false, error: "Could not submit your request. Please email us directly." };
  }
}

// ---------------------------------------------------------------------------
// presence fallback heartbeat (primary path is Realtime Presence)
// ---------------------------------------------------------------------------
export async function heartbeat(
  code: string,
  sessionId: string,
  role: "host" | "guest",
  name: string
): Promise<Result> {
  const sb = getSupabaseServiceClient();
  const { data: room } = await sb.from("rooms").select("id").eq("code", code).maybeSingle();
  if (!room) return { ok: false, error: "Room not found." };
  await sb
    .from("presence")
    .upsert(
      { room_id: room.id, session_id: sessionId, role, name, last_seen: new Date().toISOString() },
      { onConflict: "room_id,session_id" }
    );
  return { ok: true };
}

// lib/battle-engine.ts
// Pure, deterministic-where-it-matters tournament engine. No I/O, no React, no
// Supabase. Server actions assemble an EngineState from DB rows, run these
// functions, then persist the mutated state. Ported 1:1 from the prototype's
// proven engine (validated across thousands of simulated brackets) and
// re-normalized: votes live in their own array, feed events and vote-deletes
// are collected as side effects for the action to flush.
//
// Designed mode-agnostically (room.mode) so King-of-the-Hill / Blind / Genre /
// Team modes can branch here later without touching the persistence layer.

import type {
  EngineState,
  Battle,
  Submission,
  FeedType,
} from "@/types/audiobattle";

const nowIso = () => new Date().toISOString();
const ms = (iso: string | null) => (iso ? Date.parse(iso) : 0);
const uuid = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : "xxxxxxxxxxxx".replace(/x/g, () => ((Math.random() * 16) | 0).toString(16));

function feed(state: EngineState, type: FeedType, text: string) {
  state.newFeed.push({ type, text });
}

const poolFor = (s: EngineState, round: number) =>
  s.submissions.filter((x) => x.status === "in_pool" && x.round_number === round);

const nonEliminated = (s: EngineState) =>
  s.submissions.filter(
    (x) => x.status !== "eliminated" && x.status !== "disqualified"
  );

export function tallyVotes(state: EngineState, battle: Battle) {
  let leftWeight = 0,
    rightWeight = 0,
    leftCount = 0,
    rightCount = 0;
  for (const v of state.votes) {
    if (v.battle_id !== battle.id) continue;
    if (v.selected_submission_id === battle.left_submission_id) {
      leftWeight += v.vote_weight;
      leftCount++;
    } else if (v.selected_submission_id === battle.right_submission_id) {
      rightWeight += v.vote_weight;
      rightCount++;
    }
  }
  return { leftWeight, rightWeight, leftCount, rightCount };
}

function crownChampion(state: EngineState, sub: Submission) {
  sub.status = "winner";
  state.room.final_winner_id = sub.id;
  state.room.status = "finished";
  state.room.current_battle_id = null;
  feed(state, "champion", `${sub.title} is the Champion!`);
}

/** Resolve byes / round transitions / champion. Returns 'ready' | 'done'. */
export function advanceState(state: EngineState): "ready" | "done" {
  let guard = 0;
  while (guard++ < 500) {
    const cur = poolFor(state, state.room.current_round);
    if (cur.length >= 2) return "ready";
    const alive = nonEliminated(state);
    if (alive.length <= 1) {
      if (alive.length === 1 && state.room.status !== "finished")
        crownChampion(state, alive[0]);
      return "done";
    }
    if (cur.length === 1) {
      const bye = cur[0];
      bye.round_number = state.room.current_round + 1;
      feed(state, "bye", `${bye.title} got a bye to round ${bye.round_number}`);
      continue;
    }
    state.room.current_round += 1;
    feed(state, "round", `Round ${state.room.current_round} started`);
  }
  return "done";
}

function makeBattle(state: EngineState, left: Submission, right: Submission): Battle {
  left.status = "active";
  right.status = "active";
  left.pinned = false;
  right.pinned = false;
  state.room.battle_number = (state.room.battle_number || 0) + 1;
  const battle: Battle = {
    id: uuid(),
    room_id: state.room.id,
    round_number: state.room.current_round,
    battle_number: state.room.battle_number,
    left_submission_id: left.id,
    right_submission_id: right.id,
    winner_submission_id: null,
    // Battles begin in a LISTENING phase: the pair is on screen but voting is
    // not open and no timer runs. voting_started_at / voting_ends_at stay null
    // until the host clicks Open Voting.
    status: "listening",
    tie_rounds: 0,
    started_at: nowIso(),
    voting_started_at: null,
    voting_ends_at: null,
    ended_at: null,
    created_at: nowIso(),
  };
  state.battles.push(battle);
  state.room.current_battle_id = battle.id;
  state.room.status = "battling";
  feed(
    state,
    "battle_started",
    `Battle ${battle.battle_number}: ${left.title} vs ${right.title} — listening`
  );
  return battle;
}

/** Host opened voting: start the clock. Only valid from the listening phase. */
export function openVoting(state: EngineState) {
  const b = state.room.current_battle_id
    ? state.battles.find((x) => x.id === state.room.current_battle_id)
    : null;
  if (!b || b.status !== "listening") return;
  b.status = "active";
  b.voting_started_at = nowIso();
  b.voting_ends_at = new Date(Date.now() + state.room.voting_duration_seconds * 1000).toISOString();
  feed(state, "battle_started", `Voting open: battle ${b.battle_number}`);
}

export function pickPair(state: EngineState, manualIds?: string[]): Battle | null {
  const cur = poolFor(state, state.room.current_round);
  let left: Submission | undefined;
  let right: Submission | undefined;
  if (manualIds && manualIds.length === 2) {
    left = cur.find((s) => s.id === manualIds[0]);
    right = cur.find((s) => s.id === manualIds[1]);
    if (!left || !right || left.id === right.id) return null;
  } else {
    let ordered =
      state.room.selection_mode === "oldest_first"
        ? [...cur].sort((a, b) => ms(a.created_at) - ms(b.created_at))
        : [...cur].sort(() => Math.random() - 0.5);
    // Priority Pool: paid priority/featured drops are picked before the normal
    // queue, then pinned entries. This is VISIBILITY ONLY — it changes how soon
    // an entry battles, never its odds or vote weight once it does.
    const rank = (s: Submission) =>
      (s.tier === "featured" || s.tier === "priority" ? 2 : 0) + (s.pinned ? 1 : 0);
    ordered = [...ordered].sort((a, b) => rank(b) - rank(a));
    [left, right] = ordered;
  }
  if (!left || !right) return null;
  return makeBattle(state, left, right);
}

/** Host pressed Start / Continue. Auto-pairs unless manual mode (then waits). */
export function startOrContinue(state: EngineState, manualIds?: string[]) {
  const st = advanceState(state);
  if (st === "done") return;
  if (state.room.selection_mode === "manual" && !manualIds) return;
  pickPair(state, manualIds);
}

/**
 * Resolve a battle. `manualWinnerId` overrides the vote tally (host override,
 * tie pick, or in-battle DQ). Mutates state; for a sudden-death restart it
 * pushes the battle id to deleteVotesForBattles for the action to flush.
 */
export function resolveBattle(
  state: EngineState,
  battle: Battle,
  manualWinnerId?: string | null
) {
  if (battle.status !== "active" && battle.status !== "tie_pending") return;
  let winnerId: string | null = manualWinnerId || null;

  if (!winnerId) {
    const { leftWeight, rightWeight } = tallyVotes(state, battle);
    if (leftWeight === rightWeight) {
      if (state.room.tie_behavior === "host_decides") {
        battle.status = "tie_pending";
        feed(state, "tie", "Tie — host decides");
        return;
      }
      if (
        state.room.tie_behavior === "sudden_death_vote" &&
        (battle.tie_rounds || 0) < 2
      ) {
        battle.tie_rounds += 1;
        battle.started_at = nowIso();
        battle.voting_ends_at = new Date(
          Date.now() + state.room.voting_duration_seconds * 1000
        ).toISOString();
        battle.status = "active";
        // clear this battle's votes (in-memory + signal DB delete)
        state.votes = state.votes.filter((v) => v.battle_id !== battle.id);
        state.deleteVotesForBattles.push(battle.id);
        feed(state, "tie", "Tie — sudden death round");
        return;
      }
      winnerId = Math.random() < 0.5 ? battle.left_submission_id : battle.right_submission_id;
    } else {
      winnerId = leftWeight > rightWeight ? battle.left_submission_id : battle.right_submission_id;
    }
  }

  const loserId =
    winnerId === battle.left_submission_id
      ? battle.right_submission_id
      : battle.left_submission_id;
  battle.status = "winner_revealed";
  battle.winner_submission_id = winnerId;
  battle.ended_at = nowIso();

  const w = state.submissions.find((s) => s.id === winnerId);
  const l = state.submissions.find((s) => s.id === loserId);
  if (w) {
    w.status = "in_pool";
    w.round_number = battle.round_number + 1;
  }
  if (l && l.status !== "disqualified") l.status = "eliminated";
  if (w) feed(state, "winner", `${w.title} beat ${l ? l.title : "—"} (R${battle.round_number})`);

  const alive = nonEliminated(state);
  if (alive.length === 1) crownChampion(state, alive[0]);
}

export function nextBattle(state: EngineState) {
  const b = state.room.current_battle_id
    ? state.battles.find((x) => x.id === state.room.current_battle_id)
    : null;
  if (b && (b.status === "winner_revealed" || b.status === "skipped")) {
    b.status = "finished";
    state.room.current_battle_id = null;
  }
  if (state.room.status === "finished") return;
  if (state.room.selection_mode !== "manual") startOrContinue(state);
  else advanceState(state);
}

export function skipBattle(state: EngineState) {
  const b = state.room.current_battle_id
    ? state.battles.find((x) => x.id === state.room.current_battle_id)
    : null;
  if (!b || (b.status !== "active" && b.status !== "listening")) return;
  b.status = "skipped";
  b.ended_at = nowIso();
  const l = state.submissions.find((s) => s.id === b.left_submission_id);
  const r = state.submissions.find((s) => s.id === b.right_submission_id);
  if (l && l.status === "active") l.status = "in_pool";
  if (r && r.status === "active") r.status = "in_pool";
  state.room.current_battle_id = null;
}

export function disqualify(state: EngineState, subId: string) {
  const sub = state.submissions.find((s) => s.id === subId);
  if (!sub || ["eliminated", "disqualified", "winner"].includes(sub.status)) return;
  feed(state, "removed", `${sub.title} removed`);
  if (sub.status === "active" && state.room.current_battle_id) {
    const b = state.battles.find((x) => x.id === state.room.current_battle_id);
    if (
      b &&
      (b.status === "active" || b.status === "tie_pending" || b.status === "listening") &&
      (b.left_submission_id === subId || b.right_submission_id === subId)
    ) {
      sub.status = "disqualified";
      const otherId = b.left_submission_id === subId ? b.right_submission_id : b.left_submission_id;
      // listening has no votes yet — force the surviving contender through.
      if (b.status === "listening") b.status = "active";
      resolveBattle(state, b, otherId);
      return;
    }
  }
  sub.status = "disqualified";
  const alive = nonEliminated(state);
  if (alive.length === 1) crownChampion(state, alive[0]);
}

export function pauseBattle(state: EngineState) {
  const b = state.room.current_battle_id
    ? state.battles.find((x) => x.id === state.room.current_battle_id)
    : null;
  if (!b || b.status !== "active" || state.room.paused) return;
  state.room.paused = true;
  state.room.paused_remaining_ms = ms(b.voting_ends_at) - Date.now();
  state.room.status = "paused";
}

export function resumeBattle(state: EngineState) {
  const b = state.room.current_battle_id
    ? state.battles.find((x) => x.id === state.room.current_battle_id)
    : null;
  if (!b || !state.room.paused) return;
  state.room.paused = false;
  b.voting_ends_at = new Date(
    Date.now() + (state.room.paused_remaining_ms || state.room.voting_duration_seconds * 1000)
  ).toISOString();
  state.room.paused_remaining_ms = null;
  state.room.status = "battling";
}

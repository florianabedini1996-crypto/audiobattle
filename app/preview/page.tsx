// app/preview/page.tsx
// Showcase of every battle/display state with fake in-memory data. Writes
// nothing to Supabase — purely for reviewing the visuals without needing
// multiple real guests. Linked from the host dashboard's Dev tools.
"use client";
import { useState, type ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, RefreshCw, Radio } from "lucide-react";
import { Logo } from "@/components/Logo";
import { Pill } from "@/components/Pill";
import { BattleIntro } from "@/components/BattleIntro";
import { CinematicBattle } from "@/components/CinematicBattle";
import { WinnerReveal } from "@/components/WinnerReveal";
import { ChampionScreen } from "@/components/BattleStage";
import type { Battle, Room, RoomSnapshot, Submission, Vote } from "@/types/audiobattle";

const now = () => new Date().toISOString();
const baseRoom: Room = {
  id: "room-demo", code: "DEMO", slug: "DEMO", host_session_id: "host", title: "Friday Night AudioBattle",
  theme: "Beat Battle", description: null, mode: "tournament", min_submissions: 4, max_submissions: 32,
  submission_mode: "limited", allow_uploads: true, allow_links: true, one_submission_per_guest: true,
  voting_duration_seconds: 60, host_vote_weight: 2, guest_vote_weight: 1, tie_behavior: "host_decides",
  selection_mode: "random", blind_mode: false, submissions_open: true, status: "battling", paused: false,
  paused_remaining_ms: null, current_round: 1, current_battle_id: "b1", battle_number: 3, final_winner_id: null,
  version: 1, killed: false, created_at: now(), updated_at: now(),
};
function sub(id: string, title: string, name: string, url: string, status: Submission["status"] = "active"): Submission {
  return { id, room_id: "room-demo", guest_session_id: "g-" + id, title, submitter_name: name, social_handle: "@" + name.toLowerCase(),
    source_type: "link", audio_url: url, status, pinned: false, tier: "standard", round_number: 1, created_at: now() };
}
const L = sub("s1", "Neon Runner", "OBLA", "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3");
const R = sub("s2", "Midnight Bounce", "FLOVE", "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3");
function votes(battleId: string, l: number, r: number): Vote[] {
  const out: Vote[] = [];
  for (let i = 0; i < l; i++) out.push({ id: `vl${i}`, room_id: "room-demo", battle_id: battleId, voter_session_id: `vl${i}`, voter_type: "guest", selected_submission_id: "s1", vote_weight: 1, created_at: now() });
  for (let i = 0; i < r; i++) out.push({ id: `vr${i}`, room_id: "room-demo", battle_id: battleId, voter_session_id: `vr${i}`, voter_type: "guest", selected_submission_id: "s2", vote_weight: 1, created_at: now() });
  return out;
}
function battle(status: Battle["status"], winner?: string, endsInSec = 30): Battle {
  const votingActive = status === "active";
  return { id: "b1", room_id: "room-demo", round_number: 1, battle_number: 3, left_submission_id: "s1", right_submission_id: "s2",
    winner_submission_id: winner ?? null, status, tie_rounds: 0, started_at: now(),
    voting_started_at: votingActive ? new Date(Date.now() - 12000).toISOString() : null,
    voting_ends_at: votingActive ? new Date(Date.now() + endsInSec * 1000).toISOString() : null,
    ended_at: null, created_at: now() };
}
function snap(
  over: Omit<Partial<RoomSnapshot>, "room"> & { room?: Partial<Room> } = {}
): RoomSnapshot {
  return {
    room: { ...baseRoom, ...(over.room || {}) },
    submissions: over.submissions ?? [L, R],
    battles: over.battles ?? [battle("active")],
    votes: over.votes ?? [],
    feed: over.feed ?? [],
  };
}

function Frame({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="mb-8">
      <div className="ab-mono text-xs t-gold uppercase tracking-widest mb-2 flex items-center gap-2">
        <span className="w-1.5 h-1.5 rounded-full bg-gold" /> {label}
      </div>
      <div className="relative rounded-2xl overflow-hidden ab-panel p-6 sm:p-10 flex items-center justify-center" style={{ minHeight: 360 }}>
        <div className="stage-glow" /><div className="vignette" />
        <div className="relative z-10 w-full max-w-5xl">{children}</div>
      </div>
    </div>
  );
}

export default function PreviewPage() {
  const [k, setK] = useState(0); // remount key to replay animations

  const voting = snap({ battles: [battle("active", undefined, 30)], votes: votes("b1", 53, 47) });
  const listening = snap({ battles: [battle("listening")], votes: [] });
  const winner = snap({ battles: [battle("winner_revealed", "s1")], votes: votes("b1", 72, 28), room: { current_battle_id: "b1" } });
  const champion = snap({
    submissions: [{ ...L, status: "winner" }, { ...R, status: "eliminated" }],
    battles: [battle("winner_revealed", "s1")],
    votes: votes("b1", 72, 28),
    room: { status: "finished", final_winner_id: "s1", current_battle_id: null },
  });

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 page-in">
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div className="flex items-center gap-3"><Logo /><Pill tone="gold">Preview</Pill></div>
        <div className="flex items-center gap-2">
          <button onClick={() => setK((x) => x + 1)} className="ab-btn ab-panel2 rounded-lg px-3 py-2 text-sm flex items-center gap-1.5"><RefreshCw size={14} /> Replay animations</button>
          <Link href="/" className="ab-btn ab-panel2 rounded-lg px-3 py-2 text-sm flex items-center gap-1.5"><ArrowLeft size={14} /> Home</Link>
        </div>
      </div>
      <p className="ab-dim text-sm mb-8">Every display state rendered with fake data — nothing is written to Supabase. Use this to review the look without seeding a real room.</p>

      <div key={k}>
        <Frame label="Waiting screen">
          <div className="text-center py-6">
            <div className="inline-flex mb-4"><Pill tone="coral"><Radio size={12} className="anim-pulse" /> Next match</Pill></div>
            <div className="ab-mono t-cyan tracking-[0.4em] text-sm mb-3">STARTING SOON</div>
            <div className="ab-h font-black text-4xl sm:text-6xl mb-4">Friday Night AudioBattle</div>
            <div className="flex justify-center mb-4"><div className="loader-eq"><i /><i /><i /><i /><i /></div></div>
            <div className="ab-mono text-sm ab-dim"><span className="t-gold font-bold">4</span> drops in pool · Round 1</div>
          </div>
        </Frame>

        <Frame label="Battle intro · VS + countdown (3 · 2 · 1 · DROP)">
          <BattleIntro key={"intro" + k} left={L} right={R} round={1} battleNumber={3} big onDone={() => {}} />
        </Frame>

        <Frame label="Listening phase · players on screen, no timer or votes yet">
          <CinematicBattle snapshot={listening} battle={listening.battles[0]} sessionId="viewer" onVote={null} big />
        </Frame>

        <Frame label="Voting active · big vote bars + timer">
          <CinematicBattle snapshot={voting} battle={voting.battles[0]} sessionId="viewer" onVote={null} big />
        </Frame>

        <Frame label="Winner reveal">
          <WinnerReveal snapshot={winner} battle={winner.battles[0]} big />
        </Frame>

        <Frame label="Champion reveal">
          <ChampionScreen snapshot={champion} big />
        </Frame>
      </div>
    </div>
  );
}

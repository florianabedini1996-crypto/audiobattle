// components/StreamDisplay.tsx
"use client";
import { Flame, Users, Radio } from "lucide-react";
import type { RoomSnapshot } from "@/types/audiobattle";
import { Logo } from "./Logo";
import { Pill } from "./Pill";
import { ChampionScreen } from "./BattleStage";
import { CinematicBattle } from "./CinematicBattle";
import { SfxToggle } from "./SfxToggle";

function AmbientBackground() {
  // deterministic particle positions (SSR-safe)
  const parts = Array.from({ length: 22 }, (_, i) => ({
    left: (i * 41) % 100,
    delay: (i * 0.7) % 8,
    dur: 8 + ((i * 3) % 7),
  }));
  return (
    <>
      <div className="ab-eqbg" aria-hidden>
        {Array.from({ length: 32 }, (_, i) => <i key={i} style={{ animationDelay: `${(i * 0.13) % 2.6}s`, animationDuration: `${2.2 + (i % 5) * 0.25}s` }} />)}
      </div>
      <div className="particles" aria-hidden>
        {parts.map((p, i) => <span key={i} style={{ left: `${p.left}%`, animationDelay: `${p.delay}s`, animationDuration: `${p.dur}s` }} />)}
      </div>
      <div className="stage-glow" aria-hidden />
      <div className="vignette" aria-hidden />
    </>
  );
}

function WaitingBlock({ snapshot }: { snapshot: RoomSnapshot }) {
  const { room, submissions } = snapshot;
  const poolCount = submissions.filter((s) => s.status === "in_pool" && s.round_number === room.current_round).length;
  const total = submissions.length;
  return (
    <div className="relative z-10 text-center py-10 anim-fadeup">
      <div className="inline-flex mb-5"><Pill tone="coral"><Radio size={12} className="anim-pulse" /> Next battle starting soon</Pill></div>
      <div className="ab-h font-black text-5xl sm:text-7xl mb-3 leading-none">🔥 {room.title}</div>
      <div className="ab-dim text-lg sm:text-2xl mb-7">Drop your best song. Your track could be played live.</div>
      <div className="flex items-center justify-center gap-4 flex-wrap mb-7">
        <div className="ab-panel2 rounded-2xl px-6 py-4">
          <div className="ab-faint text-xs uppercase tracking-widest mb-1">Join with code</div>
          <div className="ab-h font-black text-4xl sm:text-5xl t-cyan tracking-[0.2em]">{room.code}</div>
        </div>
        <div className="ab-panel2 rounded-2xl px-6 py-4">
          <div className="ab-faint text-xs uppercase tracking-widest mb-1">Drops in pool</div>
          <div className="ab-h font-black text-4xl sm:text-5xl t-gold">{total}{room.max_submissions ? <span className="ab-faint text-2xl"> / {room.max_submissions}</span> : null}</div>
        </div>
      </div>
      <div className="flex items-center justify-center"><div className="loader-eq"><i /><i /><i /><i /><i /></div></div>
      <div className="ab-dim mt-5">{poolCount} ready · Round {room.current_round}</div>
    </div>
  );
}

export function StreamDisplay({
  snapshot, sessionId, liveViewers,
}: {
  snapshot: RoomSnapshot;
  sessionId: string;
  liveViewers: number;
}) {
  const { room, battles } = snapshot;
  const battle = room.current_battle_id ? battles.find((b) => b.id === room.current_battle_id) ?? null : null;

  return (
    <div className="relative h-screen flex flex-col px-6 sm:px-12 py-6 overflow-hidden stream-enter">
      <AmbientBackground />

      {/* broadcast top bar */}
      <div className="relative z-10 flex items-center justify-between mb-8 flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <Logo size="text-xl" />
          <div className="hidden sm:block h-6 w-px" style={{ background: "var(--border)" }} />
          <Pill tone="coral"><span className="w-1.5 h-1.5 rounded-full bg-coral anim-pulse inline-block" /> LIVE</Pill>
        </div>
        <div className="flex items-center gap-2">
          {room.theme && <Pill tone="dim">{room.theme}</Pill>}
          <Pill tone="gold">Round {room.status === "finished" ? "Final" : room.current_round}</Pill>
          {battle && <Pill tone="dim">Battle {battle.battle_number}</Pill>}
          <Pill tone="green"><Users size={11} /> {liveViewers}</Pill>
          <SfxToggle compact />
        </div>
      </div>

      {/* stage */}
      <div className="relative z-10 flex-1 flex flex-col items-center justify-center w-full">
        <div className="w-full max-w-6xl">
          {room.status === "finished" ? (
            <div className="grad-border glow-gold rounded-2xl"><ChampionScreen snapshot={snapshot} big /></div>
          ) : battle ? (
            <CinematicBattle snapshot={snapshot} battle={battle} sessionId={sessionId} onVote={null} big />
          ) : (
            <WaitingBlock snapshot={snapshot} />
          )}
        </div>
      </div>

      {!battle && room.status !== "finished" && (
        <div className="relative z-10 text-center ab-faint ab-mono text-xs mt-6 flex items-center justify-center gap-2">
          <Flame size={12} className="t-coral" /> AudioBattle · Stream Mode
        </div>
      )}
    </div>
  );
}

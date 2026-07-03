// components/CinematicBattle.tsx
// Orchestrates the live battle experience for display + guest across the
// corrected lifecycle:
//   listening  -> LISTENING PHASE (players, no timer, no vote bars/buttons)
//   active     -> if voting just opened, play the 3-2-1-DROP countdown, then
//                 show the voting layout (big vote bars + vote buttons + timer)
//   winner     -> dramatic WinnerReveal
// Voting stays fully functional; this only sequences the visuals around it.
"use client";
import { useEffect, useRef, useState } from "react";
import { Radio, Zap, Loader2 } from "lucide-react";
import type { Battle, RoomSnapshot } from "@/types/audiobattle";
import { BattleStage } from "./BattleStage";
import { BattleIntro } from "./BattleIntro";
import { WinnerReveal, VoteBars } from "./WinnerReveal";
import { Pill } from "./Pill";
import { useSfx } from "@/lib/sfx";

function ListeningBanner({ big }: { big?: boolean }) {
  return (
    <div className="text-center mb-5 motion-panel-enter">
      <div className="inline-flex mb-2"><Pill tone="cyan"><Radio size={12} className="anim-pulse" /> Listening phase</Pill></div>
      <div className={`ab-h font-black ${big ? "text-4xl sm:text-6xl" : "text-2xl"} leading-none motion-slam`}>LISTENING PHASE</div>
      <div className="ab-dim text-sm mt-2">Listen first · Voting opens soon</div>
    </div>
  );
}

function VotingOpenBadge() {
  return (
    <div className="text-center mb-3">
      <span className="motion-slam inline-flex"><Pill tone="coral"><Zap size={12} /> Voting open</Pill></span>
    </div>
  );
}

function SuspenseScreen({ big }: { big?: boolean }) {
  return (
    <div className={`text-center ${big ? "py-16" : "py-10"} motion-panel-enter`} role="status" aria-live="polite">
      <Loader2 className="t-gold animate-spin mx-auto mb-3" size={big ? 40 : 28} />
      <div className={`ab-h font-black ${big ? "text-3xl" : "text-xl"}`}>Calculating winner…</div>
      <div className="ab-dim text-sm mt-1">Tallying the crowd</div>
    </div>
  );
}

export function CinematicBattle({
  snapshot, battle, sessionId, onVote, big,
}: {
  snapshot: RoomSnapshot;
  battle: Battle;
  sessionId: string;
  onVote?: ((id: string) => void) | null;
  big?: boolean;
}) {
  const { play } = useSfx();
  const [countdownDoneFor, setCountdownDoneFor] = useState<string | null>(null);
  const [suspenseFor, setSuspenseFor] = useState<string | null>(null);
  const listenAnnounced = useRef<string | null>(null);
  const winnerAnnounced = useRef<string | null>(null);
  const prevStatus = useRef(battle.status);

  const left = snapshot.submissions.find((s) => s.id === battle.left_submission_id) ?? null;
  const right = snapshot.submissions.find((s) => s.id === battle.right_submission_id) ?? null;

  const listening = battle.status === "listening";
  const votingActive = battle.status === "active";
  const startedMs = battle.voting_started_at ? Date.parse(battle.voting_started_at) : 0;
  const votingJustOpened = votingActive && startedMs > 0 && Date.now() - startedMs < 5000;
  const showCountdown = votingJustOpened && countdownDoneFor !== battle.id;

  // suspense beat: when voting closes into a result, pause ~800ms before reveal
  useEffect(() => {
    if (prevStatus.current === "active" && battle.status === "winner_revealed") {
      setSuspenseFor(battle.id);
      const t = setTimeout(() => setSuspenseFor(null), 800);
      prevStatus.current = battle.status;
      return () => clearTimeout(t);
    }
    prevStatus.current = battle.status;
  }, [battle.status, battle.id]);
  const suspense = suspenseFor === battle.id && battle.status === "winner_revealed";

  // sfx: entering listening (new battle intro cue)
  useEffect(() => {
    if (listening && listenAnnounced.current !== battle.id) {
      listenAnnounced.current = battle.id;
      play("battle_intro");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listening, battle.id]);

  // sfx: winner / champion
  useEffect(() => {
    if (battle.status === "winner_revealed" && winnerAnnounced.current !== battle.id) {
      winnerAnnounced.current = battle.id;
      play(snapshot.room.status === "finished" ? "champion_reveal" : "winner_reveal");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [battle.status, battle.id]);

  if (listening) {
    return (
      <div className="stage-darken">
        <ListeningBanner big={big} />
        <BattleStage snapshot={snapshot} battle={battle} sessionId={sessionId} onVote={null} big={big} hideMeter />
      </div>
    );
  }

  if (showCountdown) {
    return (
      <BattleIntro
        left={left} right={right} round={battle.round_number} battleNumber={battle.battle_number} big={big}
        onDone={() => setCountdownDoneFor(battle.id)}
        onTick={() => play("countdown_tick")}
        onDrop={() => play("drop")}
      />
    );
  }

  if (battle.status === "winner_revealed") {
    if (suspense) return <SuspenseScreen big={big} />;
    return <WinnerReveal snapshot={snapshot} battle={battle} big={big} />;
  }

  return (
    <div className="space-y-5">
      {votingJustOpened && <VotingOpenBadge />}
      {big && <VoteBars snapshot={snapshot} battle={battle} />}
      <BattleStage
        snapshot={snapshot} battle={battle} sessionId={sessionId}
        onVote={onVote} big={big} hideMeter={big}
      />
    </div>
  );
}

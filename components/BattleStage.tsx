// components/BattleStage.tsx
"use client";
import { useEffect, useState } from "react";
import { Crown, EyeOff } from "lucide-react";
import type { Battle, RoomSnapshot } from "@/types/audiobattle";
import { Pill } from "./Pill";
import { BattleCard } from "./BattleCard";
import { CountdownTimer } from "./CountdownTimer";
import { CrowdMeter } from "./CrowdMeter";
import { AudioPlayer } from "./AudioPlayer";
import { Artwork } from "./Artwork";

function tally(snapshot: RoomSnapshot, battle: Battle) {
  let leftWeight = 0, rightWeight = 0, leftCount = 0, rightCount = 0;
  for (const v of snapshot.votes) {
    if (v.battle_id !== battle.id) continue;
    if (v.selected_submission_id === battle.left_submission_id) { leftWeight += v.vote_weight; leftCount++; }
    else if (v.selected_submission_id === battle.right_submission_id) { rightWeight += v.vote_weight; rightCount++; }
  }
  return { leftWeight, rightWeight, leftCount, rightCount };
}

function useTick() {
  const [, f] = useState(0);
  useEffect(() => {
    const t = setInterval(() => f((x) => x + 1), 500);
    return () => clearInterval(t);
  }, []);
}

export function BattleStage({
  snapshot, battle, sessionId, onVote, big, hostActions, onPickWinner, onDisqualify, hideMeter,
}: {
  snapshot: RoomSnapshot;
  battle: Battle;
  sessionId: string;
  onVote?: ((id: string) => void) | null;
  big?: boolean;
  hostActions?: boolean;
  onPickWinner?: (id: string) => void;
  onDisqualify?: (id: string) => void;
  hideMeter?: boolean;
}) {
  useTick();
  const { room, submissions, votes } = snapshot;
  const left = submissions.find((s) => s.id === battle.left_submission_id) ?? null;
  const right = submissions.find((s) => s.id === battle.right_submission_id) ?? null;
  const { leftWeight, rightWeight, leftCount, rightCount } = tally(snapshot, battle);
  const myVote = votes.find((v) => v.battle_id === battle.id && v.voter_session_id === sessionId);
  const listening = battle.status === "listening";
  const revealed = battle.status === "winner_revealed";
  const votingOpen = battle.status === "active" && !room.paused;
  const msLeft = (battle.voting_ends_at ? Date.parse(battle.voting_ends_at) : 0) - Date.now();
  const winId = battle.winner_submission_id;
  const hide = room.blind_mode && !revealed;
  const urgent = votingOpen && msLeft > 0 && msLeft < 10000;

  return (
    <div className={`space-y-4 rounded-2xl ${urgent ? "urgent-stage" : ""}`}>
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-2">
          <Pill tone="gold">Round {battle.round_number}</Pill>
          <Pill tone="dim">Battle {battle.battle_number}</Pill>
          {room.blind_mode && <Pill tone="cyan"><EyeOff size={11} /> Blind</Pill>}
        </div>
        {listening ? (
          <Pill tone="cyan"><span className="w-1.5 h-1.5 rounded-full bg-cyan anim-pulse inline-block" /> Listening phase</Pill>
        ) : battle.status === "tie_pending" ? (
          <Pill tone="coral">Tie — host decides</Pill>
        ) : revealed ? (
          <Pill tone="gold"><Crown size={12} /> Voting closed</Pill>
        ) : (
          <CountdownTimer msLeft={msLeft} totalMs={room.voting_duration_seconds * 1000} paused={room.paused} big={big} />
        )}
      </div>
      <div className="grid sm:grid-cols-2 gap-4 sm:gap-7 items-stretch relative">
        <BattleCard
          battleKey={battle.id + "L"} submission={left} side="L" big={big} active={votingOpen || listening} hideName={hide}
          votingOpen={votingOpen} voted={!!myVote} myVoteId={myVote?.selected_submission_id} onVote={onVote ?? undefined}
          showTally={(hostActions && !listening) || revealed} weight={leftWeight} count={leftCount}
          isWinner={revealed && winId === battle.left_submission_id} isLoser={revealed && winId !== battle.left_submission_id}
          hostActions={hostActions && !revealed && !listening} onPickWinner={onPickWinner} onDisqualify={onDisqualify}
        />
        <div className="hidden sm:flex absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-10 pointer-events-none">
          <span key={battle.id} className={`ab-h font-black ${big ? "text-7xl" : "text-3xl"} vs-shimmer vs-in`}>VS</span>
        </div>
        <BattleCard
          battleKey={battle.id + "R"} submission={right} side="R" big={big} active={votingOpen || listening} hideName={hide}
          votingOpen={votingOpen} voted={!!myVote} myVoteId={myVote?.selected_submission_id} onVote={onVote ?? undefined}
          showTally={(hostActions && !listening) || revealed} weight={rightWeight} count={rightCount}
          isWinner={revealed && winId === battle.right_submission_id} isLoser={revealed && winId !== battle.right_submission_id}
          hostActions={hostActions && !revealed && !listening} onPickWinner={onPickWinner} onDisqualify={onDisqualify}
        />
      </div>
      {!hideMeter && <CrowdMeter leftWeight={leftWeight} rightWeight={rightWeight} big={big} />}
    </div>
  );
}

export function ChampionScreen({ snapshot, big }: { snapshot: RoomSnapshot; big?: boolean }) {
  const champ = snapshot.submissions.find((s) => s.id === snapshot.room.final_winner_id);
  if (!champ) return null;
  const wins = snapshot.battles.filter((b) => b.winner_submission_id === champ.id).length;
  const roundsSurvived = new Set(
    snapshot.battles
      .filter((b) => b.left_submission_id === champ.id || b.right_submission_id === champ.id)
      .map((b) => b.round_number)
  ).size;
  return (
    <div className={`relative text-center py-12 anim-pop overflow-hidden ${big ? "champ-zoom" : ""}`}>
      {big && <div className="light-rays" aria-hidden />}
      <div className="relative z-10">
        <div className="relative inline-flex items-center justify-center mb-4">
          <span className="absolute w-24 h-24 rounded-full gold-burst" style={{ background: "radial-gradient(circle, rgba(245,180,0,.5), transparent 70%)" }} />
          <Crown size={big ? 72 : 46} className="t-gold crown-float relative" />
        </div>
        <div className="ab-mono text-xs t-gold mb-3" style={{ letterSpacing: "0.3em" }}>🏆 CHAMPION</div>
        <div className="flex items-center justify-center gap-4 mb-2">
          <Artwork seed={champ.title} size={big ? 68 : 52} />
          <div className={`ab-h font-black ${big ? "text-5xl sm:text-6xl" : "text-4xl"} text-left leading-none`}>{champ.title}</div>
        </div>
        <div className="ab-dim mb-3">Champion of {snapshot.room.title}</div>
        <div className="flex items-center justify-center gap-3 mb-6">
          <span className="ab-panel2 rounded-lg px-3 py-1.5 ab-mono text-xs"><span className="t-gold font-bold text-sm">{wins}</span> <span className="ab-faint">win{wins === 1 ? "" : "s"}</span></span>
          <span className="ab-panel2 rounded-lg px-3 py-1.5 ab-mono text-xs"><span className="t-cyan font-bold text-sm">{roundsSurvived}</span> <span className="ab-faint">round{roundsSurvived === 1 ? "" : "s"} survived</span></span>
        </div>
        <div className="max-w-md mx-auto"><AudioPlayer url={champ.audio_url} large={big} /></div>
      </div>
    </div>
  );
}

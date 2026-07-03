// components/BattleCard.tsx
"use client";
import { Crown, Check, X } from "lucide-react";
import type { Submission } from "@/types/audiobattle";
import { Pill } from "./Pill";
import { Equalizer } from "./Equalizer";
import { Artwork } from "./Artwork";
import { Waveform } from "./Waveform";
import { TierBadge } from "./TierBadge";
import { AudioPlayer } from "./AudioPlayer";
import { VoteNumber } from "./VoteNumber";

export interface BattleCardProps {
  submission: Submission | null;
  side: "L" | "R";
  battleKey: string;
  big?: boolean;
  active?: boolean;
  hideName?: boolean;
  votingOpen?: boolean;
  voted?: boolean;
  myVoteId?: string | null;
  onVote?: (id: string) => void;
  showTally?: boolean;
  weight?: number;
  count?: number;
  isWinner?: boolean;
  isLoser?: boolean;
  hostActions?: boolean;
  onPickWinner?: (id: string) => void;
  onDisqualify?: (id: string) => void;
}

export function BattleCard(props: BattleCardProps) {
  const {
    submission, side, battleKey, big, active, hideName, votingOpen, voted, myVoteId,
    onVote, showTally, weight = 0, count = 0, isWinner, isLoser, hostActions, onPickWinner, onDisqualify,
  } = props;
  const accent = side === "L" ? "coral" : "cyan";

  if (!submission) {
    return (
      <div className="ab-panel rounded-2xl p-6 flex items-center justify-center opacity-50" style={{ borderWidth: 1 }}>
        <span className="ab-faint text-sm">Waiting…</span>
      </div>
    );
  }
  const name = hideName ? "Mystery Drop" : submission.submitter_name;
  const featured = submission.tier === "featured";
  return (
    <div
      key={battleKey}
      className={`relative rounded-2xl p-4 sm:p-5 flex flex-col gap-3 ${side === "L" ? "intro-l" : "intro-r"} ab-panel2 b-${accent} ${isWinner ? "anim-winner" : ""} ${featured ? "featured-glow spotlight" : ""} ${submission.tier === "super" ? "super-enter" : ""} ${myVoteId === submission.id ? "vote-flash" : ""}`}
      style={{
        borderWidth: 2,
        opacity: isLoser ? 0.5 : 1,
        transition: "opacity var(--dur-smooth) var(--ease), transform var(--dur-smooth) var(--ease), box-shadow var(--dur-smooth) var(--ease)",
        transform: isLoser ? "scale(.94) translateY(6px)" : isWinner ? "scale(1.03)" : "none",
        ...(isWinner ? { boxShadow: side === "L" ? "0 0 50px -6px rgba(255,90,44,.65)" : "0 0 50px -6px rgba(34,211,238,.65)" } : {}),
      }}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Pill tone={accent}>{side === "L" ? "Left" : "Right"}</Pill>
          {active && !isLoser && <Equalizer />}
          <TierBadge tier={submission.tier} />
        </div>
        {isWinner && <Pill tone="gold"><Crown size={12} /> Winner</Pill>}
        {isLoser && <Pill tone="dim">Out</Pill>}
      </div>
      <div className="flex items-center gap-3">
        <Artwork seed={submission.title} size={big ? 64 : 44} showIcon={!hideName} />
        <div className="min-w-0">
          <div className={`ab-h font-extrabold ${big ? "text-2xl sm:text-5xl" : "text-lg"} leading-tight truncate`}>{submission.title}</div>
          <div className="ab-dim text-sm mt-0.5">
            by {name}
            {!hideName && submission.social_handle ? <span className="ab-faint"> · {submission.social_handle}</span> : null}
          </div>
        </div>
      </div>
      <div className={big ? "h-8" : "h-5"}>
        <Waveform seed={submission.id} bars={big ? 48 : 30} playing={!!active && !isLoser} className={`t-${accent}`} height={big ? 32 : 20} />
      </div>
      <AudioPlayer url={submission.audio_url} />
      {votingOpen && onVote && (
        <button
          onClick={() => onVote(submission.id)}
          disabled={voted}
          className={`ab-btn motion-button mt-1 rounded-xl py-3 font-semibold text-sm flex items-center justify-center gap-2 ${
            myVoteId === submission.id ? `bg-${accent} text-black motion-vote-bump` : voted ? "ab-panel ab-faint" : `soft-${accent} t-${accent}`
          }`}
        >
          {myVoteId === submission.id ? <><Check size={16} className="anim-pop" /> Your vote</> : voted ? "Vote locked" : `Vote ${side === "L" ? "left" : "right"}`}
        </button>
      )}
      {showTally && (
        <div className={`ab-mono ${big ? "text-2xl" : "text-xs"} ab-dim`}>
          <VoteNumber value={weight} accent={accent} /> <span className={big ? "text-sm" : ""}>pts · {count} vote{count === 1 ? "" : "s"}</span>
        </div>
      )}
      {hostActions && (
        <div className="flex gap-2 mt-1">
          <button onClick={() => onPickWinner?.(submission.id)} className="ab-btn flex-1 soft-gold t-gold rounded-lg py-2 text-xs font-medium flex items-center justify-center gap-1">
            <Crown size={13} /> Winner
          </button>
          <button onClick={() => onDisqualify?.(submission.id)} className="ab-btn soft-danger t-danger rounded-lg py-2 px-3 text-xs font-medium flex items-center justify-center gap-1">
            <X size={13} /> DQ
          </button>
        </div>
      )}
    </div>
  );
}

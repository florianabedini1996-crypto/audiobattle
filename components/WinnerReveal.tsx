// components/WinnerReveal.tsx
"use client";
import { Crown } from "lucide-react";
import type { Battle, RoomSnapshot } from "@/types/audiobattle";
import { Artwork } from "./Artwork";
import { AudioPlayer } from "./AudioPlayer";
import { AnimatedCounter } from "./AnimatedCounter";

function tally(snapshot: RoomSnapshot, battle: Battle) {
  let l = 0, r = 0;
  for (const v of snapshot.votes) {
    if (v.battle_id !== battle.id) continue;
    if (v.selected_submission_id === battle.left_submission_id) l += v.vote_weight;
    else if (v.selected_submission_id === battle.right_submission_id) r += v.vote_weight;
  }
  return { l, r };
}

export function WinnerReveal({ snapshot, battle, big }: { snapshot: RoomSnapshot; battle: Battle; big?: boolean }) {
  const winId = battle.winner_submission_id;
  const winner = snapshot.submissions.find((s) => s.id === winId) ?? null;
  const loser = snapshot.submissions.find((s) => s.id === (winId === battle.left_submission_id ? battle.right_submission_id : battle.left_submission_id)) ?? null;
  if (!winner) return null;
  const { l, r } = tally(snapshot, battle);
  const total = l + r;
  const winWeight = winId === battle.left_submission_id ? l : r;
  const pct = total ? Math.round((winWeight / total) * 100) : 100;
  const isFinal = snapshot.room.status === "finished";

  return (
    <div className="relative text-center py-10 anim-pop overflow-hidden">
      <div className="stage-glow" />
      {big && <div className="light-rays" aria-hidden />}
      <div className="relative z-10">
        <div className="relative inline-flex items-center justify-center mb-3">
          <span className="absolute w-20 h-20 rounded-full gold-burst" style={{ background: "radial-gradient(circle, rgba(245,180,0,.5), transparent 70%)" }} />
          <Crown size={big ? 56 : 40} className="t-gold crown-float relative" />
        </div>
        <div className={`ab-h font-black winner-text glow-pulse t-gold ${big ? "text-6xl sm:text-8xl" : "text-5xl"}`}>WINNER</div>

        <div className="flex items-center justify-center gap-4 mt-4 mb-1">
          <Artwork seed={winner.title} size={big ? 72 : 54} />
          <div className="text-left">
            <div className={`ab-h font-extrabold leading-none ${big ? "text-4xl sm:text-5xl" : "text-2xl"}`}>{winner.submitter_name}</div>
            <div className="ab-dim mt-1">{winner.title}</div>
          </div>
        </div>

        <div className={`ab-h font-black t-cyan ${big ? "text-5xl" : "text-3xl"} mt-2`}>{pct}%</div>
        <div className="ab-mono text-xs ab-faint tracking-widest mt-1">
          {isFinal ? "TOURNAMENT CHAMPION" : `ADVANCES TO ROUND ${battle.round_number + 1}`}
        </div>

        {loser && <div className="ab-faint text-sm mt-3 loser-out">{loser.submitter_name} eliminated</div>}
        {big && <div className="max-w-md mx-auto mt-6"><AudioPlayer url={winner.audio_url} large /></div>}
      </div>
    </div>
  );
}

// Large broadcast-style vote bars for display mode.
export function VoteBars({ snapshot, battle }: { snapshot: RoomSnapshot; battle: Battle }) {
  let l = 0, r = 0;
  for (const v of snapshot.votes) {
    if (v.battle_id !== battle.id) continue;
    if (v.selected_submission_id === battle.left_submission_id) l += v.vote_weight;
    else if (v.selected_submission_id === battle.right_submission_id) r += v.vote_weight;
  }
  const total = l + r;
  const lp = total ? Math.round((l / total) * 100) : 50;
  const rp = 100 - (total ? lp : 50);
  const left = snapshot.submissions.find((s) => s.id === battle.left_submission_id);
  const right = snapshot.submissions.find((s) => s.id === battle.right_submission_id);
  return (
    <div className="w-full">
      <div className="flex items-end justify-between mb-2 ab-h font-black">
        <div className="t-coral"><span className="text-5xl sm:text-6xl">{total ? <AnimatedCounter value={lp} /> : "—"}</span><span className="text-2xl">%</span></div>
        <div className="ab-faint ab-mono text-sm self-center">{left?.submitter_name} vs {right?.submitter_name}</div>
        <div className="t-cyan text-right"><span className="text-5xl sm:text-6xl">{total ? <AnimatedCounter value={rp} /> : "—"}</span><span className="text-2xl">%</span></div>
      </div>
      <div className="h-6 rounded-full overflow-hidden ab-panel2 flex">
        <div className="vbar bg-coral" style={{ width: `${lp}%` }} />
        <div className="vbar bg-cyan" style={{ width: `${rp}%` }} />
      </div>
      <div className="flex justify-between ab-mono text-xs ab-faint mt-1.5">
        <span>{l} pts</span><span>crowd meter</span><span>{r} pts</span>
      </div>
    </div>
  );
}

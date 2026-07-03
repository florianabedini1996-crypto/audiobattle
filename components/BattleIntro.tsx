// components/BattleIntro.tsx
"use client";
import { useEffect, useState } from "react";
import type { Submission } from "@/types/audiobattle";
import { Artwork } from "./Artwork";
import { Pill } from "./Pill";
import { reduceMotion } from "@/lib/format";

type Phase = "intro" | "3" | "2" | "1" | "drop";
const TIMELINE: [Phase, number][] = [
  ["intro", 950], ["3", 720], ["2", 720], ["1", 720], ["drop", 620],
];

export function BattleIntro({
  left, right, round, battleNumber, big, onDone, onTick, onDrop,
}: {
  left: Submission | null;
  right: Submission | null;
  round: number;
  battleNumber: number;
  big?: boolean;
  onDone: () => void;
  onTick?: () => void;
  onDrop?: () => void;
}) {
  const [phase, setPhase] = useState<Phase>("intro");

  useEffect(() => {
    if (reduceMotion()) { onDone(); return; }
    let i = 0;
    const timers: ReturnType<typeof setTimeout>[] = [];
    let elapsed = 0;
    for (const [p, ms] of TIMELINE) {
      const at = elapsed;
      timers.push(setTimeout(() => {
        setPhase(p);
        if (p === "3" || p === "2" || p === "1") onTick?.();
        if (p === "drop") onDrop?.();
      }, at));
      elapsed += ms;
    }
    timers.push(setTimeout(onDone, elapsed));
    return () => timers.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const nameL = left?.submitter_name ?? "—";
  const nameR = right?.submitter_name ?? "—";

  return (
    <div className={`relative w-full overflow-hidden rounded-2xl ${phase === "drop" ? "drop-shake" : ""}`} style={{ minHeight: big ? 420 : 300 }}>
      <div className="stage-glow" />
      <div className="streaks"><i /><i /><i /></div>

      <div className="relative z-10 h-full flex flex-col items-center justify-center gap-6 py-8">
        <div className="flex items-center gap-2">
          <Pill tone="coral"><span className="w-1.5 h-1.5 rounded-full bg-coral anim-pulse inline-block" /> Battle intro</Pill>
          <Pill tone="gold">Round {round}</Pill>
          <Pill tone="dim">Battle {battleNumber}</Pill>
        </div>

        <div className="w-full grid grid-cols-[1fr_auto_1fr] items-center gap-4 sm:gap-8 px-4 sm:px-10">
          <div className="intro-l flex flex-col items-center gap-2 text-center min-w-0">
            <Artwork seed={left?.title ?? "L"} size={big ? 96 : 64} />
            <div className={`ab-h font-extrabold truncate max-w-full ${big ? "text-2xl" : "text-lg"}`}>{nameL}</div>
            <div className="ab-dim text-xs truncate max-w-full">{left?.title}</div>
          </div>

          <div className="flex items-center justify-center">
            {phase === "intro" ? (
              <span className={`ab-h font-black vs-shimmer vs-in ${big ? "text-7xl" : "text-4xl"}`}>VS</span>
            ) : phase === "drop" ? (
              <span key="drop" className={`ab-h font-black t-gold drop-in glow-pulse ${big ? "text-7xl" : "text-5xl"}`}>DROP</span>
            ) : (
              <span key={phase} className={`ab-h font-black count-num ${big ? "text-8xl" : "text-6xl"} ${phase === "1" ? "t-coral" : "t-cyan"}`}>{phase}</span>
            )}
          </div>

          <div className="intro-r flex flex-col items-center gap-2 text-center min-w-0">
            <Artwork seed={right?.title ?? "R"} size={big ? 96 : 64} />
            <div className={`ab-h font-extrabold truncate max-w-full ${big ? "text-2xl" : "text-lg"}`}>{nameR}</div>
            <div className="ab-dim text-xs truncate max-w-full">{right?.title}</div>
          </div>
        </div>

        {phase === "drop" && <div className="flash absolute inset-0 bg-white z-20 pointer-events-none" />}
      </div>
    </div>
  );
}

// components/CountdownTimer.tsx
"use client";
import { Clock } from "lucide-react";
import { clamp, formatClock } from "@/lib/format";

export function CountdownTimer({ msLeft, totalMs, paused, big }: { msLeft: number; totalMs: number; paused: boolean; big?: boolean; }) {
  const pct = clamp(msLeft / totalMs, 0, 1);
  const urgent = !paused && msLeft < 10000 && msLeft > 0;
  const col = paused ? "ab-faint" : urgent ? "t-danger" : "t-gold";
  return (
    <div className={`flex items-center gap-2 ab-mono ${urgent ? "anim-pulseFast" : ""}`}>
      <Clock size={big ? 22 : 16} className={col} />
      <span className={`${big ? "text-4xl" : "text-lg"} font-semibold ${col}`}>{paused ? "Paused" : formatClock(msLeft)}</span>
      <div className={`${big ? "w-44 h-2.5" : "w-24 h-1.5"} rounded-full ab-panel2 overflow-hidden hidden sm:block`}>
        <div className="h-full transition-all duration-300" style={{ width: `${pct * 100}%`, background: urgent ? "var(--danger)" : "var(--gold)" }} />
      </div>
    </div>
  );
}

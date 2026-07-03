// components/Confetti.tsx
"use client";
import { useEffect, useState } from "react";
import { reduceMotion } from "@/lib/format";

interface Part { id: number; left: number; delay: number; dur: number; color: string; size: number; rot: number; }

export function Confetti({ fire }: { fire: string | null }) {
  const [parts, setParts] = useState<Part[]>([]);
  useEffect(() => {
    if (!fire || reduceMotion()) return;
    const colors = ["#FF5A2C", "#22D3EE", "#F5B400", "#39D98A", "#FFFFFF"];
    setParts(
      Array.from({ length: 70 }, (_, i) => ({
        id: i, left: Math.random() * 100, delay: Math.random() * 0.4,
        dur: 1.4 + Math.random() * 1.4, color: colors[i % colors.length],
        size: 6 + Math.random() * 7, rot: Math.random() * 360,
      }))
    );
    const t = setTimeout(() => setParts([]), 3200);
    return () => clearTimeout(t);
  }, [fire]);
  if (!parts.length) return null;
  return (
    <div className="pointer-events-none fixed inset-0 z-40 overflow-hidden">
      {parts.map((p) => (
        <span key={p.id} style={{
          position: "absolute", left: `${p.left}%`, top: "-12px", width: p.size, height: p.size * 0.55,
          background: p.color, borderRadius: 1, transform: `rotate(${p.rot}deg)`,
          animation: `confFall ${p.dur}s ${p.delay}s cubic-bezier(.3,.6,.5,1) forwards`,
        }} />
      ))}
    </div>
  );
}

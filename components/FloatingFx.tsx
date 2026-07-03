// components/FloatingFx.tsx
"use client";
import type { ActiveHype, FloatReaction } from "@/lib/reactions";
import { Confetti } from "./Confetti";

export function FloatingFx({ reactions, hype }: { reactions: FloatReaction[]; hype: ActiveHype | null }) {
  return (
    <>
      {/* floating reactions */}
      <div className="pointer-events-none fixed inset-0 z-40 overflow-hidden">
        {reactions.map((r) => (
          <span key={r.id} className="fx-react" style={{ left: `${r.left}%` }}>{r.emoji}</span>
        ))}
      </div>

      {/* hype bomb effects */}
      {hype && (
        <div className="hype-overlay">
          {hype.kind === "confetti" && <Confetti fire={hype.id} />}
          {hype.kind === "lightning" && <div className="hype-lightning" />}
          {hype.kind === "fire" && (
            <div className="hype-fire absolute inset-0">
              {Array.from({ length: 24 }, (_, i) => (
                <i key={i} style={{ left: `${(i * 4.1) % 100}%`, animationDuration: `${1.1 + (i % 5) * 0.25}s`, animationDelay: `${(i % 7) * 0.12}s` }} />
              ))}
            </div>
          )}
          {hype.kind === "snow" && (
            <div className="hype-snow absolute inset-0">
              {Array.from({ length: 40 }, (_, i) => (
                <i key={i} style={{ left: `${(i * 2.6) % 100}%`, animationDuration: `${3 + (i % 6) * 0.5}s`, animationDelay: `${(i % 9) * 0.2}s` }} />
              ))}
            </div>
          )}
        </div>
      )}
    </>
  );
}

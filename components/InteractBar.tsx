// components/InteractBar.tsx
"use client";
import { useState } from "react";
import { Zap, Loader2 } from "lucide-react";
import type { HypeKind } from "@/lib/reactions";
import { mockPurchase } from "@/lib/actions";
import { getSessionId } from "@/lib/session";
import { HYPE_PRICE_CENTS, fmtUsd } from "@/lib/pricing";
import { MONETIZATION_ENABLED } from "@/lib/flags";

const EMOJIS = ["❤️", "🔥", "🤯", "😂", "👏", "🎵"];
const HYPES: { kind: HypeKind; label: string; emoji: string }[] = [
  { kind: "confetti", label: "Confetti", emoji: "🎉" },
  { kind: "fire", label: "Fire", emoji: "🔥" },
  { kind: "lightning", label: "Lightning", emoji: "⚡" },
  { kind: "snow", label: "Snow", emoji: "❄️" },
];

export function InteractBar({
  code, onReaction, onHype,
}: {
  code: string;
  onReaction: (emoji: string) => void;
  onHype: (kind: HypeKind) => void;
}) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const buyHype = async (kind: HypeKind) => {
    setBusy(true);
    const res = await mockPurchase(code, getSessionId(), "hype", HYPE_PRICE_CENTS);
    setBusy(false);
    setOpen(false);
    if (res.ok) onHype(kind);
  };

  return (
    <div className="ab-panel rounded-2xl p-3 mt-4">
      <div className="flex items-center gap-2 flex-wrap">
        {EMOJIS.map((e) => (
          <button key={e} onClick={() => onReaction(e)} className="ab-btn press text-xl w-10 h-10 rounded-xl ab-panel2 flex items-center justify-center">{e}</button>
        ))}
        {MONETIZATION_ENABLED && (
          <button onClick={() => setOpen((o) => !o)} className="ab-btn press ml-auto soft-gold t-gold rounded-xl px-3 h-10 text-sm font-semibold flex items-center gap-1.5">
            <Zap size={15} /> Hype Bomb
          </button>
        )}
      </div>
      {MONETIZATION_ENABLED && open && (
        <div className="mt-3 anim-fadeup">
          <div className="ab-faint text-xs mb-2">Trigger a full-screen effect for the whole room · {fmtUsd(HYPE_PRICE_CENTS)} <span className="ab-faint">(mock payment, no charge)</span></div>
          <div className="grid grid-cols-4 gap-2">
            {HYPES.map((h) => (
              <button key={h.kind} disabled={busy} onClick={() => buyHype(h.kind)} className="ab-btn press ab-panel2 rounded-xl py-2 flex flex-col items-center gap-1 text-xs">
                {busy ? <Loader2 size={16} className="animate-spin" /> : <span className="text-lg">{h.emoji}</span>}
                {h.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

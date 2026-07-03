// components/CopyButton.tsx
"use client";
import { useState } from "react";
import { Check, type LucideIcon } from "lucide-react";

export function CopyButton({ value, label, icon: Icon }: { value: string; label: string; icon: LucideIcon }) {
  const [done, setDone] = useState(false);
  const copy = async () => {
    try { await navigator.clipboard.writeText(value); setDone(true); setTimeout(() => setDone(false), 1600); } catch {}
  };
  return (
    <button onClick={copy} className="ab-btn ab-panel2 rounded-lg px-3 py-2 text-sm flex items-center gap-1.5">
      {done ? <Check size={14} className="t-green anim-pop" /> : <Icon size={14} className="ab-dim" />} {label}
    </button>
  );
}

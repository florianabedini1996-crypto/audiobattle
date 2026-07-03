// components/SfxToggle.tsx
"use client";
import { Volume2, VolumeX } from "lucide-react";
import { useSfx } from "@/lib/sfx";

export function SfxToggle({ compact }: { compact?: boolean }) {
  const { enabled, setEnabled } = useSfx();
  return (
    <button
      onClick={() => setEnabled(!enabled)}
      title={enabled ? "Sound effects on" : "Sound effects off"}
      className={`ab-btn rounded-lg flex items-center gap-1.5 ${compact ? "p-2" : "px-3 py-2 text-sm"} ${enabled ? "soft-cyan t-cyan" : "ab-panel2 ab-dim"}`}
    >
      {enabled ? <Volume2 size={15} /> : <VolumeX size={15} />}
      {!compact && <span>{enabled ? "Sound on" : "Sound off"}</span>}
    </button>
  );
}

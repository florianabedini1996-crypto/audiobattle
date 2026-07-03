// components/StatCard.tsx
import type { LucideIcon } from "lucide-react";
import { AnimatedCounter } from "./AnimatedCounter";

type Tone = "cyan" | "gold" | "green" | "coral" | "dim" | undefined;

const TONE: Record<string, { text: string; icon: string; soft: string }> = {
  cyan: { text: "t-cyan", icon: "t-cyan", soft: "soft-cyan" },
  gold: { text: "t-gold", icon: "t-gold", soft: "soft-gold" },
  green: { text: "t-green", icon: "t-green", soft: "soft-cyan" },
  coral: { text: "t-coral", icon: "t-coral", soft: "soft-coral" },
  dim: { text: "", icon: "ab-dim", soft: "ab-panel3" },
};

export function StatCard({ label, value, tone, icon: Icon }: {
  label: string; value: string | number; tone?: Tone; icon?: LucideIcon;
}) {
  const t = TONE[tone || "dim"] || TONE.dim;
  return (
    <div className="grad-border card-hover rounded-xl p-3.5 flex items-center gap-3">
      {Icon && (
        <div className={`w-9 h-9 rounded-lg ${t.soft} flex items-center justify-center shrink-0`}>
          <Icon size={17} className={t.icon} />
        </div>
      )}
      <div className="min-w-0">
        <div className="ab-faint ab-mono text-[11px] uppercase tracking-wider truncate">{label}</div>
        <div className={`text-2xl font-bold ab-h leading-none mt-1 ${t.text}`}>
          {typeof value === "number" ? <AnimatedCounter value={value} /> : value}
        </div>
      </div>
    </div>
  );
}

// components/TierBadge.tsx
import { Star, Zap, Sparkles } from "lucide-react";
import type { SubmissionTier } from "@/types/audiobattle";

export function TierBadge({ tier, size = "xs" }: { tier: SubmissionTier; size?: "xs" | "sm" }) {
  if (tier === "standard") return null;
  const map = {
    priority: { icon: Zap, label: "Priority", cls: "t-cyan", bg: "soft-cyan" },
    featured: { icon: Star, label: "Featured", cls: "t-gold", bg: "soft-gold" },
    super: { icon: Sparkles, label: "Super", cls: "t-coral", bg: "soft-coral" },
  }[tier];
  const Icon = map.icon;
  const pad = size === "sm" ? "px-2 py-0.5 text-[11px]" : "px-1.5 py-0.5 text-[10px]";
  return (
    <span className={`ab-mono uppercase tracking-wider rounded-full inline-flex items-center gap-1 ${pad} ${map.bg} ${map.cls}`}>
      <Icon size={size === "sm" ? 12 : 10} /> {map.label}
    </span>
  );
}

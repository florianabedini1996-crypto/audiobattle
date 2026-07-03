// lib/pricing.ts
// Monetization config. Single source of truth for tiers, prices and the
// creator/platform revenue split. Prices are in integer cents so there is no
// floating-point money. Stripe can be added later without touching callers:
// swap the mock provider for a Stripe Checkout session that records the same
// payment row on webhook completion.
import type { PaymentKind, SubmissionTier } from "@/types/audiobattle";

export const REVENUE_SPLIT = { creatorPercent: 85, platformPercent: 15 } as const;

export function splitCents(amountCents: number): { creator: number; platform: number } {
  const creator = Math.round((amountCents * REVENUE_SPLIT.creatorPercent) / 100);
  return { creator, platform: amountCents - creator };
}

export interface TierInfo {
  tier: SubmissionTier;
  label: string;
  emoji: string;
  priceCents: number;
  blurb: string;
  perks: string[];
  paid: boolean;
}

export const TIERS: Record<SubmissionTier, TierInfo> = {
  standard: { tier: "standard", label: "Standard", emoji: "🎵", priceCents: 0, paid: false,
    blurb: "Free entry into the Sound Pool.", perks: ["Enters the normal queue"] },
  priority: { tier: "priority", label: "Priority Queue", emoji: "🚀", priceCents: 299, paid: true,
    blurb: "Played before normal submissions.", perks: ["Priority Pool placement", "Picked sooner"] },
  featured: { tier: "featured", label: "Featured Spotlight", emoji: "🌟", priceCents: 699, paid: true,
    blurb: "Gold frame, pinned visibility and OBS spotlight.", perks: ["Priority placement", "Gold styling", "OBS spotlight", "Live-feed shoutout"] },
  super: { tier: "super", label: "Super Entrance", emoji: "✨", priceCents: 499, paid: true,
    blurb: "Animated reveal on stream. No gameplay advantage.", perks: ["Premium entrance animation", "Cosmetic only"] },
};

export const HYPE_PRICE_CENTS = 199;
export const DONATION_PRESETS_CENTS = [199, 499, 999, 1999];

// Paid features affect visibility/cosmetics only — never voting power.
export const PRIORITY_TIERS: SubmissionTier[] = ["featured", "priority"];
export const isPriorityTier = (t: SubmissionTier) => PRIORITY_TIERS.includes(t);

export const fmtUsd = (cents: number) =>
  `$${(cents / 100).toFixed(2)}`;

export const KIND_LABEL: Record<PaymentKind, string> = {
  priority: "Priority Drop", featured: "Featured Drop", super: "Super Drop",
  support: "Support", hype: "Hype Bomb", battle_pass: "Battle Pass",
};

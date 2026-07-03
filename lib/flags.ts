// lib/flags.ts
// Feature flags. For the Free Soft Launch, monetization ships OFF: no paid
// tiers, no mock payments, no revenue UI, no Hype Bomb. Flip to "true" later
// (Phase 2) once Stripe is wired. NEXT_PUBLIC_ so it's readable on client+server.
export const MONETIZATION_ENABLED =
  process.env.NEXT_PUBLIC_MONETIZATION_ENABLED === "true";

// Public lobbies / discovery stay off for launch (no public event list).
export const PUBLIC_LOBBIES_ENABLED =
  process.env.NEXT_PUBLIC_PUBLIC_LOBBIES_ENABLED === "true";

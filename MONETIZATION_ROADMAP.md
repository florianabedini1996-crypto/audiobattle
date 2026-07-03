# AudioBattle — Monetization Roadmap

This iteration added the **creator-monetization core** and the viewer-facing
delight features that don't require user accounts. The remaining catalogue
features are deferred because they need infrastructure that doesn't exist yet
(real auth / persistent identities, cross-event storage, or Stripe) — shipping
them half-built would risk the existing app. Everything below is additive and
none of it changed the battle engine's fairness: **paid features affect
visibility and cosmetics only, never voting power.**

## Shipped now
- **Priority / Featured / Super Drop** — `submissions.tier`, tier picker in the
  guest form, mock checkout. Priority + Featured jump the Priority Pool in
  pairing (visibility only). Featured gets gold styling, an OBS spotlight and a
  live-feed shoutout. Super gets a cosmetic entrance animation.
- **Mock payment ledger** — `payments` table records every purchase with the
  **85/15 split** (`lib/pricing.ts` → `splitCents`). `provider: "mock"`.
- **Support Creator / Hype Bomb** — mock purchases; Hype triggers a room-wide
  full-screen effect over Realtime broadcast; support posts an OBS alert.
- **Song Reactions** — floating emoji over Realtime broadcast (ephemeral, no DB).
- **Battle Predictions + Battle Coins** — predict during the listening phase,
  earn cosmetic coins (client-side).
- **Revenue dashboard** — host-only `getRevenue`, collapsible panel with totals,
  the split, per-kind breakdown and recent payments.
- **Dev tooling** — Seed 4 demo drops (with tiers + mock revenue), simulate
  votes, `/preview`. Hidden in production and server-gated.

## Stripe seam (when you're ready to charge for real)
`mockPurchase()` in `lib/actions.ts` is the only place to change: instead of
inserting a `provider:"mock"` row immediately, create a Stripe Checkout session
and insert the `payments` row from the webhook on `checkout.session.completed`.
The row shape, the 85/15 split, the revenue dashboard and every caller stay
identical. Wire creator payouts with Stripe Connect (destination charges) so the
85% routes to the creator's connected account automatically.

## Deferred (needs accounts / storage first)
These require a real identity system (the app is intentionally anonymous today):
- **Battle Pass** — needs recurring billing (Stripe) + a user record to attach
  entitlements to.
- **Creator League, Hall of Fame, Song Profiles, Artist Profiles, Creator
  Follow** — need durable cross-event identities and aggregate tables
  (`artists`, `songs`, `follows`, `stats`) plus a jobs/rollup step. The current
  `payments`/`submissions` data is a good starting point for song/artist stats.
- **Public Live Events** homepage list — needs a `rooms.is_public` flag + a
  lightweight discovery query; cheap to add, but out of scope for this pass to
  avoid exposing private rooms by default.
- **Battle Royale mode** — the engine is already mode-aware (`room.mode`); a
  100-entry elimination variant slots into `lib/battle-engine.ts` without
  touching persistence, but deserves its own focused pass + UI.

Recommended next step: add anonymous→account linking (Supabase Auth) so the
social/economy features have a stable identity to hang off, then Stripe.

# AudioBattle — Next.js 14 + Supabase

Live audio-submission battle platform. Hosts create a **Battle Event**, guests
submit **Drops**, and the host runs live 1‑vs‑1 battles with weighted crowd
voting until one **Champion** remains. Includes a desktop‑first host control
room, a mobile‑first guest flow, a live activity feed, and an OBS‑friendly
**Stream Mode**.

This is the production conversion of the single‑file React prototype: same UI,
transitions, and battle engine — now backed by real Supabase infrastructure.

## Stack
- **Next.js 14** App Router + TypeScript
- **Tailwind CSS** (design tokens live in `app/globals.css`)
- **Supabase** Postgres + Storage + Realtime
- **lucide-react** icons

## Setup

1. **Install**
   ```bash
   npm install
   ```

2. **Create a Supabase project**, then in the SQL editor run, in order:
   - `supabase/schema.sql` — tables, indexes, constraints, realtime publication
   - `supabase/policies.sql` — row‑level security (read‑only for clients)
   - `supabase/storage.sql` — the `audio` bucket + public‑read policy
   - **Upgrading an existing DB?** run **`supabase/migration_all.sql`** once — it
     brings any older database fully current (listening phase, submission tiers,
     payments ledger, 20 MB uploads) and is safe to re-run. This fixes the
     "payments table / tier column not found" submit errors. New installs already
     include everything via schema.sql.

3. **Environment** — copy `.env.local.example` to `.env.local` and fill in:
   ```
   NEXT_PUBLIC_SUPABASE_URL=...
   NEXT_PUBLIC_SUPABASE_ANON_KEY=...
   SUPABASE_SERVICE_ROLE_KEY=...     # server-only, never exposed to the client
   ```

4. **Run**
   ```bash
   npm run dev
   ```

## Routes
| Path | Who | Purpose |
|------|-----|---------|
| `/` | everyone | Landing — create or join by code/link |
| `/create` | host | Create a Battle Event |
| `/r/[code]` | guest | Mobile flow: join → drop → battle → vote → champion |
| `/r/[code]/host` | host | Desktop control room |
| `/r/[code]/display` | OBS | Stream Mode source (no admin UI) |

## Architecture & security

**Anonymous sessions.** Each browser gets one persistent uuid in `localStorage`
(`lib/session.ts`). It is the host identity when you create a room, the guest
identity when you join, and the voter identity on every vote. A host can close
the tab and return to `/r/[code]/host` and still be recognized.

**All writes go through server actions** (`lib/actions.ts`) using the Supabase
**service role**. Clients only ever read. This is what makes the rules real:
- **Host actions** verify `room.host_session_id === caller` before mutating.
- **One submission per guest** is checked server‑side and backed by a unique
  index (`submissions_one_per_guest`).
- **Votes** are weighted server‑side (host vs guest) and deduped by a unique
  constraint `(battle_id, voter_session_id)`.
- **Uploads** use server‑issued **signed upload URLs**, so the audio bucket is
  closed to anonymous writes. External links are validated.

**RLS** (`supabase/policies.sql`) grants anon `SELECT` only — needed for reads
and Realtime — and denies all client writes. The service role bypasses RLS
inside server actions.

**Battle engine** (`lib/battle-engine.ts`) is pure and mode‑agnostic
(`room.mode`), ported from the prototype's simulation‑validated logic. Server
actions load an `EngineState` from the tables, run the engine, and persist only
what changed (with an optimistic `version` guard on the room).

**Realtime + fallback** (`lib/useRoom.ts`) subscribes to `postgres_changes` on
the room's tables and refetches on change. If the channel fails to subscribe or
drops, it transparently falls back to 2‑second polling and flips the sync badge
to "Reconnecting". Live‑viewer count uses Realtime **Presence**; a `presence`
table + `heartbeat` action exist as a fallback.

**Timer.** The host page is the clock: it calls the verified `resolve` action
when `voting_ends_at` passes. For host‑independent timing, move that into a
Supabase scheduled Edge Function calling the same engine.

## Battle lifecycle (listening → voting)

A battle does **not** start voting immediately. When the host starts a pair it
enters a **listening phase**: both players are on screen, no timer runs, and no
votes are accepted. The host clicks **Open voting**, which is the only point
where `voting_started_at` / `voting_ends_at` are set and guests can vote. On the
display this shows as `LISTENING PHASE` → a `3·2·1·DROP` countdown → live vote
bars + timer. Server-side, `castVote` only accepts votes while a battle is
`active`, and `openVoting` verifies `host_session_id`.

Battle statuses: `listening → active → (tie_pending) → winner_revealed`, plus
`skipped`. The engine is pure (`lib/battle-engine.ts`) and validated across
1,400+ simulated tournaments through the full listening→voting→resolve flow.

## Local testing (dev only)

Testing alone is hard without multiple guests, so in development (`NODE_ENV !==
"production"`) the host dashboard shows a **Dev** bar:
- **Seed 4 demo drops** — inserts 4 normal submissions (SoundHelix demo audio)
  with distinct fake sessions, so you can run a real bracket solo.
- **Simulate votes** — adds fake votes to the open battle to exercise the bars.
- **Preview display states** — opens `/preview`, which renders every
  display/battle state (waiting, intro, listening, voting, winner, champion)
  with fake in‑memory data and writes nothing to Supabase.

All three are hidden in production, and the underlying server actions are
independently gated to non‑production.

## Sound effects

Optional, **muted by default**, and only start after the user toggles the
speaker icon (host + display). Tones are synthesized with WebAudio — no audio
assets, no dependencies.

## Free Soft Launch checklist (Phase 0)

AudioBattle can go live **free** — no real payments, no accounts, no public
lobbies. Monetization is hidden behind a flag and the mock-payment paths are
disabled server-side.

**Config**
- [ ] `NEXT_PUBLIC_MONETIZATION_ENABLED=false` (paid tiers, mock payments, Hype
      Bomb and revenue panel are all hidden/blocked)
- [ ] Run `supabase/migration_all.sql` once (adds tier, payments, listening
      phase, moderation tables, `rooms.killed`, 20 MB uploads)
- [ ] (Optional) Set `NEXT_PUBLIC_TURNSTILE_SITE_KEY` + `TURNSTILE_SECRET_KEY`
      to switch on bot protection. Empty = disabled (no-op, nothing breaks).
- [ ] (Optional) Set `NEXT_PUBLIC_SENTRY_DSN` for error monitoring.

**Safety (built in this phase)**
- Rate limiting on `createRoom`, `submitDrop`, `castVote` (in-memory; swap for
  Upstash Redis later — seam in `lib/ratelimit.ts`).
- Turnstile verification on create + submit (skips cleanly when unconfigured).
- Profanity filter on event names, titles and display names (`lib/moderation.ts`).
- Guest **Report** button on each battle → `reports` table.
- Host **Block** on any Sound Pool entry (blocks submit + vote, DQs their drops).
- Host **Kill switch** in Controls → closes the event (guests + OBS show a
  closed screen; submit/vote/join rejected server-side).
- Copyright **Notice-and-Takedown** form at `/takedown` → `takedown_requests`.

**Legal pages** (templates — replace bracketed placeholders + get legal review)
- `/impressum`, `/datenschutz`, `/terms`, `/copyright`, `/takedown`, linked in
  the landing footer.

**Before deploy**
- [ ] `npm run build` green (fix any type errors surfaced by your local deps)
- [ ] `npx tsc --noEmit` and `npm run lint` green
- [ ] One real test stream: host + a handful of guests + OBS, full flow
      (submit → listening → open voting → vote → winner → next → champion)
- [ ] Verify dev tools (Seed / Simulate / Preview) do **not** appear in the
      production build

**Deliberately NOT in this phase:** Stripe, mandatory auth, creator payouts,
public lobbies, and the account-dependent social features (see
`MONETIZATION_ROADMAP.md`).

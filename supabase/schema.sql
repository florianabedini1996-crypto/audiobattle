-- supabase/schema.sql
-- AudioBattle schema. Run this in the Supabase SQL editor (or via the CLI).
-- Anonymous-session model: there is no Supabase Auth user. Session identity is
-- an opaque uuid kept in the browser (localStorage) and passed to server
-- actions, which run with the service role and enforce all rules. Clients only
-- ever SELECT (for reads + realtime); see policies.sql.

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- rooms
-- ---------------------------------------------------------------------------
create table if not exists public.rooms (
  id                       uuid primary key default gen_random_uuid(),
  code                     text not null unique,
  slug                     text not null unique,
  host_session_id          text not null,
  title                    text not null,
  theme                    text,
  description              text,
  mode                     text not null default 'tournament',
  min_submissions          int  not null default 4,
  max_submissions          int  not null default 32,
  submission_mode          text not null default 'limited'
                             check (submission_mode in ('limited','open_pool')),
  allow_uploads            boolean not null default true,
  allow_links              boolean not null default true,
  one_submission_per_guest boolean not null default true,
  voting_duration_seconds  int  not null default 60,
  host_vote_weight         int  not null default 2,
  guest_vote_weight        int  not null default 1,
  tie_behavior             text not null default 'host_decides'
                             check (tie_behavior in ('host_decides','sudden_death_vote','random_winner')),
  selection_mode           text not null default 'random'
                             check (selection_mode in ('random','oldest_first','manual')),
  blind_mode               boolean not null default false,
  submissions_open         boolean not null default true,
  status                   text not null default 'collecting'
                             check (status in ('collecting','closed','battling','paused','finished')),
  paused                   boolean not null default false,
  paused_remaining_ms      int,
  current_round            int  not null default 1,
  current_battle_id        uuid,
  battle_number            int  not null default 0,
  final_winner_id          uuid,
  version                  int  not null default 0,
  killed                   boolean not null default false,
  created_at               timestamptz not null default now(),
  updated_at               timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- guests
-- ---------------------------------------------------------------------------
create table if not exists public.guests (
  id           uuid primary key default gen_random_uuid(),
  room_id      uuid not null references public.rooms(id) on delete cascade,
  session_id   text not null,
  display_name text not null,
  created_at   timestamptz not null default now(),
  unique (room_id, session_id)
);

-- ---------------------------------------------------------------------------
-- submissions
-- ---------------------------------------------------------------------------
create table if not exists public.submissions (
  id                uuid primary key default gen_random_uuid(),
  room_id           uuid not null references public.rooms(id) on delete cascade,
  guest_session_id  text not null,
  title             text not null,
  submitter_name    text not null,
  social_handle     text,
  source_type       text not null check (source_type in ('upload','link')),
  audio_url         text not null,
  status            text not null default 'in_pool'
                      check (status in ('in_pool','active','eliminated','disqualified','winner')),
  pinned            boolean not null default false,
  tier              text not null default 'standard'
                      check (tier in ('standard','priority','featured','super')),
  round_number      int not null default 1,
  created_at        timestamptz not null default now()
);
create index if not exists submissions_room_idx on public.submissions(room_id);
-- Enforces "one submission per guest" at the DB level. Server action checks the
-- room flag before inserting; this unique index is the hard backstop. If you
-- ever allow multiple per guest you would drop this index.
create unique index if not exists submissions_one_per_guest
  on public.submissions(room_id, guest_session_id);

-- ---------------------------------------------------------------------------
-- battles
-- ---------------------------------------------------------------------------
create table if not exists public.battles (
  id                   uuid primary key default gen_random_uuid(),
  room_id              uuid not null references public.rooms(id) on delete cascade,
  round_number         int not null,
  battle_number        int not null,
  left_submission_id   uuid not null references public.submissions(id) on delete cascade,
  right_submission_id  uuid not null references public.submissions(id) on delete cascade,
  winner_submission_id uuid references public.submissions(id) on delete set null,
  status               text not null default 'listening'
                         check (status in ('listening','active','tie_pending','winner_revealed','skipped','finished')),
  tie_rounds           int not null default 0,
  started_at           timestamptz,
  voting_started_at    timestamptz,
  voting_ends_at       timestamptz,
  ended_at             timestamptz,
  created_at           timestamptz not null default now()
);
create index if not exists battles_room_idx on public.battles(room_id);

-- ---------------------------------------------------------------------------
-- votes  (uniqueness is the real guest-vote protection)
-- ---------------------------------------------------------------------------
create table if not exists public.votes (
  id                    uuid primary key default gen_random_uuid(),
  room_id               uuid not null references public.rooms(id) on delete cascade,
  battle_id             uuid not null references public.battles(id) on delete cascade,
  voter_session_id      text not null,
  voter_type            text not null check (voter_type in ('host','guest')),
  selected_submission_id uuid not null references public.submissions(id) on delete cascade,
  vote_weight           int not null default 1,
  created_at            timestamptz not null default now(),
  unique (battle_id, voter_session_id)
);
create index if not exists votes_battle_idx on public.votes(battle_id);

-- ---------------------------------------------------------------------------
-- feed_events (live activity log)
-- ---------------------------------------------------------------------------
create table if not exists public.feed_events (
  id         uuid primary key default gen_random_uuid(),
  room_id    uuid not null references public.rooms(id) on delete cascade,
  type       text not null,
  text       text not null,
  created_at timestamptz not null default now()
);
create index if not exists feed_room_idx on public.feed_events(room_id, created_at desc);

-- ---------------------------------------------------------------------------
-- ---------------------------------------------------------------------------
-- payments (monetization ledger; provider 'mock' until Stripe is wired up)
-- ---------------------------------------------------------------------------
create table if not exists public.payments (
  id             uuid primary key default gen_random_uuid(),
  room_id        uuid not null references public.rooms(id) on delete cascade,
  session_id     text not null,
  kind           text not null check (kind in ('priority','featured','super','support','hype','battle_pass')),
  amount_cents   int not null,
  creator_cents  int not null,
  platform_cents int not null,
  currency       text not null default 'usd',
  provider       text not null default 'mock',
  submission_id  uuid references public.submissions(id) on delete set null,
  supporter_name text,
  note           text,
  created_at     timestamptz not null default now()
);
create index if not exists payments_room_idx on public.payments(room_id, created_at desc);

-- presence (fallback live-viewer tracking; primary path uses Realtime Presence)
-- ---------------------------------------------------------------------------
create table if not exists public.presence (
  room_id    uuid not null references public.rooms(id) on delete cascade,
  session_id text not null,
  role       text not null default 'guest',
  name       text,
  last_seen  timestamptz not null default now(),
  primary key (room_id, session_id)
);

-- ---------------------------------------------------------------------------
-- moderation & safety
-- ---------------------------------------------------------------------------
create table if not exists public.reports (
  id            uuid primary key default gen_random_uuid(),
  room_id       uuid references public.rooms(id) on delete cascade,
  submission_id uuid references public.submissions(id) on delete set null,
  reporter_session_id text,
  reason        text,
  created_at    timestamptz not null default now()
);
create index if not exists reports_room_idx on public.reports(room_id, created_at desc);

create table if not exists public.takedown_requests (
  id            uuid primary key default gen_random_uuid(),
  room_code     text,
  submission_id uuid references public.submissions(id) on delete set null,
  claimant_name text not null,
  claimant_email text not null,
  work_description text not null,
  infringing_url text,
  statement     text,
  status        text not null default 'open' check (status in ('open','reviewing','actioned','rejected')),
  created_at    timestamptz not null default now()
);

create table if not exists public.blocked_sessions (
  room_id    uuid not null references public.rooms(id) on delete cascade,
  session_id text not null,
  created_at timestamptz not null default now(),
  primary key (room_id, session_id)
);

-- keep updated_at fresh on rooms
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end; $$;

drop trigger if exists rooms_touch on public.rooms;
create trigger rooms_touch before update on public.rooms
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- Realtime: publish the tables the client subscribes to.
-- ---------------------------------------------------------------------------
alter publication supabase_realtime add table public.rooms;
alter publication supabase_realtime add table public.submissions;
alter publication supabase_realtime add table public.battles;
alter publication supabase_realtime add table public.votes;
alter publication supabase_realtime add table public.feed_events;
alter publication supabase_realtime add table public.payments;

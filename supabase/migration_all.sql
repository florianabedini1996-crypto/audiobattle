-- supabase/migration_all.sql
-- ONE migration that brings any older AudioBattle database fully up to date.
-- Fixes the submit errors:
--   • "Could not find the table 'public.payments'"
--   • "Could not find the 'tier' column of 'submissions'"
-- Safe to run multiple times. Uses IF NOT EXISTS everywhere and never deletes
-- data. Run this once in the Supabase SQL editor, then submitting works again
-- (free Standard drops included).

begin;

-- ===========================================================================
-- 1) LISTENING PHASE (battles)
-- ===========================================================================
alter table public.battles
  add column if not exists voting_started_at timestamptz;

alter table public.battles drop constraint if exists battles_status_check;
alter table public.battles
  add constraint battles_status_check
  check (status in ('listening','active','tie_pending','winner_revealed','skipped','finished'));

alter table public.battles alter column status set default 'listening';

-- ===========================================================================
-- 2) SUBMISSION TIER  (the missing 'tier' column)
-- ===========================================================================
alter table public.submissions
  add column if not exists tier text not null default 'standard';

alter table public.submissions drop constraint if exists submissions_tier_check;
alter table public.submissions
  add constraint submissions_tier_check
  check (tier in ('standard','priority','featured','super'));

-- ===========================================================================
-- 3) PAYMENTS LEDGER  (the missing 'payments' table)
-- ===========================================================================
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

-- RLS: clients may read (for OBS alerts / dashboards); all writes are server-only.
alter table public.payments enable row level security;
drop policy if exists "read_payments" on public.payments;
create policy "read_payments" on public.payments for select to anon, authenticated using (true);

-- ===========================================================================
-- 4) REALTIME  (safe if already added)
-- ===========================================================================
do $$
begin
  begin
    alter publication supabase_realtime add table public.payments;
  exception when duplicate_object then null;
  end;
end $$;

-- ===========================================================================
-- 6) MODERATION & SAFETY (kill switch, reports, takedowns, blocks)
-- ===========================================================================
alter table public.rooms add column if not exists killed boolean not null default false;

create table if not exists public.reports (
  id           uuid primary key default gen_random_uuid(),
  room_id      uuid references public.rooms(id) on delete cascade,
  submission_id uuid references public.submissions(id) on delete set null,
  reporter_session_id text,
  reason       text,
  created_at   timestamptz not null default now()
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

-- These tables are written only by server actions (service role). Enable RLS
-- with NO client policies so anon can neither read nor write them.
alter table public.reports enable row level security;
alter table public.takedown_requests enable row level security;
alter table public.blocked_sessions enable row level security;

-- ===========================================================================
-- 5) STORAGE bucket size bump to 20 MB (safe if bucket exists)
-- ===========================================================================
update storage.buckets set file_size_limit = 20971520 where id = 'audio';

commit;

-- Sanity checks (optional):
--   select column_name from information_schema.columns
--     where table_name='submissions' and column_name='tier';
--   select to_regclass('public.payments');

-- supabase/migration_monetization.sql
-- Run ONCE on an existing AudioBattle DB to add creator monetization.
-- New installs already include these via schema.sql. Safe/idempotent.

-- submission tier
alter table public.submissions
  add column if not exists tier text not null default 'standard';
alter table public.submissions drop constraint if exists submissions_tier_check;
alter table public.submissions
  add constraint submissions_tier_check check (tier in ('standard','priority','featured','super'));

-- payments ledger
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

alter table public.payments enable row level security;
drop policy if exists "read_payments" on public.payments;
create policy "read_payments" on public.payments for select to anon, authenticated using (true);

alter publication supabase_realtime add table public.payments;

-- supabase/migration_listening_phase.sql
-- Run this ONCE against an existing AudioBattle database to add the Listening
-- Phase. New installs already include these via schema.sql. Safe/idempotent.

-- 1) add voting_started_at (separate from started_at / voting_ends_at)
alter table public.battles
  add column if not exists voting_started_at timestamptz;

-- 2) allow the new 'listening' status
alter table public.battles drop constraint if exists battles_status_check;
alter table public.battles
  add constraint battles_status_check
  check (status in ('listening','active','tie_pending','winner_revealed','skipped','finished'));

-- 3) new battles should default to 'listening'
alter table public.battles alter column status set default 'listening';

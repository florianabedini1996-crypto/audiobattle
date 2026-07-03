-- supabase/policies.sql
-- Row Level Security model.
--
-- Because there is no Supabase Auth user (anonymous-session model), RLS cannot
-- key off auth.uid(). The secure design instead is:
--
--   * Clients (browser, anon key) get READ-ONLY access so they can fetch state
--     and subscribe to Realtime. They can never write directly.
--   * ALL mutations run inside Next.js server actions using the SERVICE ROLE
--     key, which bypasses RLS. Those actions verify host_session_id, enforce
--     one-submission-per-guest, assign vote weights, and validate input.
--
-- This gives real "secure host actions" and "guest vote protection" without a
-- login: the rules live on the server, and the client physically cannot insert
-- or update rows even if it tried.

alter table public.rooms        enable row level security;
alter table public.guests       enable row level security;
alter table public.submissions  enable row level security;
alter table public.battles      enable row level security;
alter table public.votes        enable row level security;
alter table public.feed_events  enable row level security;
alter table public.presence     enable row level security;
alter table public.payments     enable row level security;
alter table public.reports      enable row level security;
alter table public.takedown_requests enable row level security;
alter table public.blocked_sessions  enable row level security;

-- Read-only SELECT for anon + authenticated. No INSERT/UPDATE/DELETE policies
-- exist, so those are denied for everyone except the service role.
do $$
declare t text;
begin
  foreach t in array array[
    'rooms','guests','submissions','battles','votes','feed_events','presence','payments'
  ] loop
    execute format('drop policy if exists "read_%1$s" on public.%1$s;', t);
    execute format(
      'create policy "read_%1$s" on public.%1$s for select to anon, authenticated using (true);',
      t
    );
  end loop;
end $$;

-- Presence is the one table we let clients write to directly (low-value
-- heartbeat data, used only as a fallback when Realtime Presence is down).
-- Comment these two policies out if you want presence writes server-only too.
drop policy if exists "presence_upsert" on public.presence;
create policy "presence_upsert" on public.presence
  for insert to anon, authenticated with check (true);

drop policy if exists "presence_update" on public.presence;
create policy "presence_update" on public.presence
  for update to anon, authenticated using (true) with check (true);

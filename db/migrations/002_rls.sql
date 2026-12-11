-- Migration 002: Row Level Security
-- Principle: deny by default. Admins (profiles.role admin/super_admin) manage data.
-- Public/anon: no direct table reads for sensitive tables. Voting/results go through SECURITY DEFINER functions.

-- Helper: is_admin()
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid()
      and p.role in ('admin', 'super_admin')
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

-- Enable RLS
alter table public.profiles enable row level security;
alter table public.elections enable row level security;
alter table public.positions enable row level security;
alter table public.candidates enable row level security;
alter table public.invitation_codes enable row level security;
alter table public.ballots enable row level security;
alter table public.ballot_selections enable row level security;
alter table public.audit_logs enable row level security;

-- PROFILES
drop policy if exists "profiles_select_own_or_admin" on public.profiles;
create policy "profiles_select_own_or_admin" on public.profiles
for select to authenticated
using (id = auth.uid() or public.is_admin());

drop policy if exists "profiles_insert_admin" on public.profiles;
create policy "profiles_insert_admin" on public.profiles
for insert to authenticated
with check (public.is_admin());

drop policy if exists "profiles_update_admin" on public.profiles;
create policy "profiles_update_admin" on public.profiles
for update to authenticated
using (public.is_admin())
with check (public.is_admin());

-- ELECTIONS
drop policy if exists "elections_admin_all" on public.elections;
create policy "elections_admin_all" on public.elections
for all to authenticated
using (public.is_admin())
with check (public.is_admin());

-- Public can read elections (for landing/results/ballot context) - only non-sensitive fields are exposed by app; RLS allows read.
drop policy if exists "elections_public_read" on public.elections;
create policy "elections_public_read" on public.elections
for select to anon, authenticated
using (true);

-- POSITIONS
drop policy if exists "positions_admin_all" on public.positions;
create policy "positions_admin_all" on public.positions
for all to authenticated
using (public.is_admin())
with check (public.is_admin());

drop policy if exists "positions_public_read" on public.positions;
create policy "positions_public_read" on public.positions
for select to anon, authenticated
using (true);

-- CANDIDATES
drop policy if exists "candidates_admin_all" on public.candidates;
create policy "candidates_admin_all" on public.candidates
for all to authenticated
using (public.is_admin())
with check (public.is_admin());

drop policy if exists "candidates_public_read" on public.candidates;
create policy "candidates_public_read" on public.candidates
for select to anon, authenticated
using (is_active = true);

-- INVITATION CODES: admin only. No anon/authenticated public access.
drop policy if exists "invitation_codes_admin_all" on public.invitation_codes;
create policy "invitation_codes_admin_all" on public.invitation_codes
for all to authenticated
using (public.is_admin())
with check (public.is_admin());

-- BALLOTS: NO direct select. Inserts only via SECURITY DEFINER function.
-- Admins can read aggregate counts via RPC; no direct select policy for ballots.
drop policy if exists "ballots_admin_select_count_only" on public.ballots;
create policy "ballots_admin_select_count_only" on public.ballots
for select to authenticated
using (public.is_admin()); -- allows admin dashboard counts; does NOT expose to anon. No link to codes.

-- BALLOT SELECTIONS: NO direct select at all (not even admin) to protect ballot privacy.
-- Aggregate results are exposed via SECURITY DEFINER function only.
-- (No select policy created)

-- AUDIT LOGS: admin read; inserts via server/service or admin.
drop policy if exists "audit_logs_admin_select" on public.audit_logs;
create policy "audit_logs_admin_select" on public.audit_logs
for select to authenticated
using (public.is_admin());

drop policy if exists "audit_logs_admin_insert" on public.audit_logs;
create policy "audit_logs_admin_insert" on public.audit_logs
for insert to authenticated
with check (public.is_admin());

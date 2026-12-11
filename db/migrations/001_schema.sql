-- BEMSA Electronic Voting Platform
-- Migration 001: Schema
-- Run in Supabase SQL Editor (or via supabase db push) in order.

create extension if not exists pgcrypto;

-- ---------- ENUM-LIKE CHECKS VIA DOMAINS/TEXT ----------
-- (Using text + CHECK constraints for flexibility)

-- ---------- PROFILES (admin authorization) ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('admin', 'super_admin')),
  full_name text,
  created_at timestamptz not null default now()
);

comment on table public.profiles is 'Admin users. Create an auth user in Supabase Auth, then insert a matching row here.';

-- ---------- ELECTIONS ----------
create table if not exists public.elections (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  status text not null default 'upcoming' check (status in ('upcoming', 'active', 'suspended', 'completed')),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  results_visibility text not null default 'live' check (results_visibility in ('hidden', 'live', 'published')),
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint elections_time_check check (ends_at > starts_at)
);

create index if not exists elections_status_idx on public.elections(status);
create index if not exists elections_starts_idx on public.elections(starts_at desc);

-- ---------- POSITIONS ----------
create table if not exists public.positions (
  id uuid primary key default gen_random_uuid(),
  election_id uuid not null references public.elections(id) on delete cascade,
  title text not null,
  sort_order int not null default 0,
  allow_abstention boolean not null default false,
  max_selections int not null default 1 check (max_selections = 1),
  created_at timestamptz not null default now(),
  constraint positions_unique_title unique (election_id, title)
);

create index if not exists positions_election_idx on public.positions(election_id, sort_order);

-- ---------- CANDIDATES ----------
create table if not exists public.candidates (
  id uuid primary key default gen_random_uuid(),
  election_id uuid not null references public.elections(id) on delete cascade,
  position_id uuid not null references public.positions(id) on delete cascade,
  full_name text not null,
  department text,
  level text,
  photo_url text,
  details text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists candidates_election_idx on public.candidates(election_id);
create index if not exists candidates_position_idx on public.candidates(position_id);

-- Ensure candidate.position belongs to same election (trigger)
create or replace function public.ensure_candidate_position_election()
returns trigger language plpgsql as $$
declare
  pos_election uuid;
begin
  select election_id into pos_election from public.positions where id = new.position_id;
  if pos_election is null then
    raise exception 'Position not found';
  end if;
  if pos_election <> new.election_id then
    raise exception 'Candidate election_id must match position election_id';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_candidate_position_election on public.candidates;
create trigger trg_candidate_position_election
before insert or update on public.candidates
for each row execute function public.ensure_candidate_position_election();

-- ---------- INVITATION CODES ----------
-- Stores ONLY hash + non-sensitive display bits. Plaintext is never stored.
create table if not exists public.invitation_codes (
  id uuid primary key default gen_random_uuid(),
  election_id uuid not null references public.elections(id) on delete cascade,
  code_hash text not null unique,
  code_prefix text not null,
  code_last4 text not null,
  status text not null default 'unused' check (status in ('unused', 'used', 'revoked', 'expired')),
  batch_id uuid,
  created_at timestamptz not null default now(),
  used_at timestamptz,
  revoked_at timestamptz
);

create index if not exists invitation_codes_election_status_idx on public.invitation_codes(election_id, status);
create index if not exists invitation_codes_hash_idx on public.invitation_codes(code_hash);

-- ---------- BALLOTS ----------
-- No invitation code reference. No voter identity. Receipt is for confirmation only.
create table if not exists public.ballots (
  id uuid primary key default gen_random_uuid(),
  election_id uuid not null references public.elections(id) on delete cascade,
  receipt_number text not null unique,
  submitted_at timestamptz not null default now()
);

create index if not exists ballots_election_idx on public.ballots(election_id);

-- ---------- BALLOT SELECTIONS ----------
-- No invitation code reference. No voter identity.
create table if not exists public.ballot_selections (
  id uuid primary key default gen_random_uuid(),
  ballot_id uuid not null references public.ballots(id) on delete cascade,
  election_id uuid not null references public.elections(id) on delete cascade,
  position_id uuid not null references public.positions(id) on delete cascade,
  candidate_id uuid references public.candidates(id) on delete restrict,
  created_at timestamptz not null default now(),
  constraint ballot_selections_one_per_position unique (ballot_id, position_id)
);

create index if not exists ballot_selections_election_idx on public.ballot_selections(election_id);
create index if not exists ballot_selections_position_idx on public.ballot_selections(position_id);
create index if not exists ballot_selections_candidate_idx on public.ballot_selections(candidate_id);

-- ---------- AUDIT LOGS ----------
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id uuid,
  metadata jsonb,
  created_at timestamptz not null default now()
);

create index if not exists audit_logs_created_idx on public.audit_logs(created_at desc);
create index if not exists audit_logs_actor_idx on public.audit_logs(actor_id);

-- ---------- updated_at trigger ----------
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_elections_updated on public.elections;
create trigger trg_elections_updated before update on public.elections
for each row execute function public.set_updated_at();

drop trigger if exists trg_candidates_updated on public.candidates;
create trigger trg_candidates_updated before update on public.candidates
for each row execute function public.set_updated_at();

-- Migration 003: Functions (voting, results, helpers)

-- ---------- VALIDATE INVITATION CODE (server-side via service role) ----------
-- Returns election + code status info for a valid unused code. Does NOT consume code.
create or replace function public.validate_invitation_code(p_code_hash text)
returns table (
  code_id uuid,
  election_id uuid,
  election_title text,
  election_status text,
  starts_at timestamptz,
  ends_at timestamptz
)
language plpgsql
security definer
set search_path = public
as $$
begin
  return query
  select c.id, c.election_id, e.title, e.status, e.starts_at, e.ends_at
  from public.invitation_codes c
  join public.elections e on e.id = c.election_id
  where c.code_hash = p_code_hash
    and c.status = 'unused'
  limit 1;
end;
$$;

revoke all on function public.validate_invitation_code(text) from public;
grant execute on function public.validate_invitation_code(text) to service_role;

-- ---------- SUBMIT BALLOT (atomic) ----------
-- p_selections: [{ "position_id": "...", "candidate_id": "..." | null }, ...]
create or replace function public.submit_ballot(
  p_election_id uuid,
  p_code_hash text,
  p_selections jsonb,
  p_receipt text
)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_code_id uuid;
  v_code_status text;
  v_election_status text;
  v_starts_at timestamptz;
  v_ends_at timestamptz;
  v_ballot_id uuid;
  v_position record;
  v_sel jsonb;
  v_candidate_id uuid;
  v_candidate_position uuid;
  v_candidate_election uuid;
  v_candidate_active boolean;
  v_seen_positions uuid[] := '{}';
  v_pos_id uuid;
begin
  if p_selections is null or jsonb_typeof(p_selections) <> 'array' then
    raise exception 'Invalid selections payload.';
  end if;

  -- Lock election row for consistency
  select status, starts_at, ends_at
    into v_election_status, v_starts_at, v_ends_at
  from public.elections
  where id = p_election_id
  for share;

  if not found then
    raise exception 'Election not found.';
  end if;
  if v_election_status <> 'active' then
    raise exception 'This election is not currently active.';
  end if;
  if now() < v_starts_at then
    raise exception 'This election has not started yet.';
  end if;
  if now() > v_ends_at then
    raise exception 'This election has already ended.';
  end if;

  -- Lock and validate code
  select id, status into v_code_id, v_code_status
  from public.invitation_codes
  where election_id = p_election_id and code_hash = p_code_hash
  for update;

  if not found then
    raise exception 'Invalid invitation code.';
  end if;
  if v_code_status <> 'unused' then
    raise exception 'This invitation code has already been used or is not valid.';
  end if;

  -- Ensure selections cover all positions for this election exactly once
  for v_position in
    select id, allow_abstention from public.positions where election_id = p_election_id order by sort_order, id
  loop
    -- find matching selection
    v_sel := null;
    for v_sel in select * from jsonb_array_elements(p_selections) loop
      if (v_sel->>'position_id')::uuid = v_position.id then
        exit;
      end if;
      v_sel := null;
    end loop;

    -- The loop above may leave v_sel as last element even if not matched; handle carefully
    if v_sel is null or (v_sel->>'position_id')::uuid <> v_position.id then
      -- try explicit lookup
      select elem into v_sel
      from jsonb_array_elements(p_selections) elem
      where (elem->>'position_id')::uuid = v_position.id
      limit 1;
    end if;

    if v_sel is null then
      raise exception 'Missing selection for a required position.';
    end if;

    if v_position.id = any(v_seen_positions) then
      raise exception 'Duplicate selection for a position.';
    end if;
    v_seen_positions := array_append(v_seen_positions, v_position.id);

    -- validate candidate
    if v_sel->'candidate_id' is null or v_sel->>'candidate_id' = '' or v_sel->>'candidate_id' = 'null' then
      if not v_position.allow_abstention then
        raise exception 'Abstention is not allowed for one or more positions.';
      end if;
      v_candidate_id := null;
    else
      v_candidate_id := (v_sel->>'candidate_id')::uuid;
      select position_id, election_id, is_active
        into v_candidate_position, v_candidate_election, v_candidate_active
      from public.candidates
      where id = v_candidate_id;

      if not found then
        raise exception 'Selected candidate was not found.';
      end if;
      if v_candidate_election <> p_election_id or v_candidate_position <> v_position.id then
        raise exception 'Selected candidate does not belong to the specified position.';
      end if;
      if not v_candidate_active then
        raise exception 'Selected candidate is not active.';
      end if;
    end if;
  end loop;

  -- Ensure no extra selections for positions outside this election
  for v_sel in select * from jsonb_array_elements(p_selections) loop
    v_pos_id := (v_sel->>'position_id')::uuid;
    if not (v_pos_id = any(v_seen_positions)) then
      -- could be a position from another election or duplicate; verify it belongs
      perform 1 from public.positions where id = v_pos_id and election_id = p_election_id;
      if not found then
        raise exception 'Selection contains an invalid position.';
      end if;
    end if;
  end loop;

  -- Ensure selection count matches position count
  if (select count(*) from public.positions where election_id = p_election_id) <> jsonb_array_length(p_selections) then
    raise exception 'Selections do not match the election positions.';
  end if;

  -- Create ballot
  insert into public.ballots (election_id, receipt_number)
  values (p_election_id, p_receipt)
  returning id into v_ballot_id;

  -- Insert selections
  insert into public.ballot_selections (ballot_id, election_id, position_id, candidate_id)
  select
    v_ballot_id,
    p_election_id,
    (elem->>'position_id')::uuid,
    case
      when elem->'candidate_id' is null or elem->>'candidate_id' = '' or elem->>'candidate_id' = 'null' then null
      else (elem->>'candidate_id')::uuid
    end
  from jsonb_array_elements(p_selections) elem;

  -- Consume code
  update public.invitation_codes
  set status = 'used', used_at = now()
  where id = v_code_id and status = 'unused';

  if not found then
    raise exception 'Failed to consume invitation code. Please try again.';
  end if;

  return p_receipt;
end;
$$;

revoke all on function public.submit_ballot(uuid, text, jsonb, text) from public;
grant execute on function public.submit_ballot(uuid, text, jsonb, text) to service_role;

-- ---------- AGGREGATE RESULTS (public/guest safe, aggregate only) ----------
create or replace function public.get_election_results(p_election_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_election record;
  v_is_admin boolean;
  v_total_ballots bigint;
  v_total_codes bigint;
  v_used_codes bigint;
  v_positions jsonb;
begin
  select * into v_election from public.elections where id = p_election_id;
  if not found then
    raise exception 'Election not found.';
  end if;

  v_is_admin := public.is_admin();
  if not v_is_admin then
    if v_election.results_visibility = 'hidden' then
      raise exception 'Results are not available for this election.';
    end if;
    if v_election.results_visibility = 'published' and v_election.status <> 'completed' then
      raise exception 'Results will be published after the election is completed.';
    end if;
  end if;

  select count(*) into v_total_ballots from public.ballots where election_id = p_election_id;
  select count(*) into v_total_codes from public.invitation_codes where election_id = p_election_id;
  select count(*) into v_used_codes from public.invitation_codes where election_id = p_election_id and status = 'used';

  select coalesce(jsonb_agg(pos_obj order by sort_order, position_title), '[]'::jsonb)
  into v_positions
  from (
    select
      p.id as position_id,
      p.title as position_title,
      p.sort_order,
      p.allow_abstention,
      (select count(*) from public.ballot_selections bs where bs.position_id = p.id) as total_votes,
      (
        select coalesce(jsonb_agg(cand_obj order by vote_count desc, candidate_name asc), '[]'::jsonb)
        from (
          select
            c.id as candidate_id,
            c.full_name as candidate_name,
            c.photo_url,
            c.department,
            c.level,
            (select count(*) from public.ballot_selections bs where bs.candidate_id = c.id) as vote_count
          from public.candidates c
          where c.position_id = p.id and c.is_active = true
        ) cand_obj
      ) as candidates,
      (select count(*) from public.ballot_selections bs where bs.position_id = p.id and bs.candidate_id is null) as abstain_count
    from public.positions p
    where p.election_id = p_election_id
  ) pos_obj;

  return jsonb_build_object(
    'election', jsonb_build_object(
      'id', v_election.id,
      'title', v_election.title,
      'description', v_election.description,
      'status', v_election.status,
      'starts_at', v_election.starts_at,
      'ends_at', v_election.ends_at,
      'results_visibility', v_election.results_visibility
    ),
    'total_ballots', v_total_ballots,
    'total_codes', v_total_codes,
    'used_codes', v_used_codes,
    'positions', v_positions
  );
end;
$$;

revoke all on function public.get_election_results(uuid) from public;
grant execute on function public.get_election_results(uuid) to anon, authenticated, service_role;

-- ---------- ADMIN: DASHBOARD STATS ----------
create or replace function public.get_admin_dashboard_stats(p_election_id uuid default null)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_eid uuid := p_election_id;
  v_result jsonb;
begin
  if not public.is_admin() then
    raise exception 'Unauthorized.';
  end if;

  if v_eid is null then
    select id into v_eid from public.elections order by created_at desc limit 1;
  end if;

  select jsonb_build_object(
    'election_id', v_eid,
    'total_candidates', (select count(*) from public.candidates where (v_eid is null or election_id = v_eid)),
    'total_codes', (select count(*) from public.invitation_codes where (v_eid is null or election_id = v_eid)),
    'used_codes', (select count(*) from public.invitation_codes where status = 'used' and (v_eid is null or election_id = v_eid)),
    'unused_codes', (select count(*) from public.invitation_codes where status = 'unused' and (v_eid is null or election_id = v_eid)),
    'revoked_codes', (select count(*) from public.invitation_codes where status = 'revoked' and (v_eid is null or election_id = v_eid)),
    'total_ballots', (select count(*) from public.ballots where (v_eid is null or election_id = v_eid))
  ) into v_result;

  return v_result;
end;
$$;

revoke all on function public.get_admin_dashboard_stats(uuid) from public;
grant execute on function public.get_admin_dashboard_stats(uuid) to authenticated;

-- ---------- STORAGE BUCKET (candidate photos) ----------
insert into storage.buckets (id, name, public)
values ('candidate-photos', 'candidate-photos', true)
on conflict (id) do nothing;

-- Storage policies (run as SQL; may need to be adjusted in dashboard if storage schema differs)
drop policy if exists "candidate_photos_public_read" on storage.objects;
create policy "candidate_photos_public_read" on storage.objects
for select to anon, authenticated
using (bucket_id = 'candidate-photos');

drop policy if exists "candidate_photos_admin_insert" on storage.objects;
create policy "candidate_photos_admin_insert" on storage.objects
for insert to authenticated
with check (bucket_id = 'candidate-photos' and public.is_admin());

drop policy if exists "candidate_photos_admin_update" on storage.objects;
create policy "candidate_photos_admin_update" on storage.objects
for update to authenticated
using (bucket_id = 'candidate-photos' and public.is_admin());

drop policy if exists "candidate_photos_admin_delete" on storage.objects;
create policy "candidate_photos_admin_delete" on storage.objects
for delete to authenticated
using (bucket_id = 'candidate-photos' and public.is_admin());


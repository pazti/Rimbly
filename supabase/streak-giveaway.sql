-- Streak giveaway campaigns for Rimbly.
-- Apply after learning-rewards.sql and admin-foundation.sql.
--
-- A campaign pays a fixed cash reward to a capped number of students who
-- complete reviewed quizzes on consecutive Africa/Lagos calendar days inside
-- the campaign window. Qualification is computed on the server from real
-- quiz attempt rows, never from a client supplied streak count. Streak
-- recovery tokens do not count because only actual attempt days are read.
-- One claim per account, phone, device and bank account per campaign.
-- Campaigns are created inactive by a super admin and only go live when
-- the super admin activates them, so no cash promise is public by accident.

begin;

create table if not exists public.giveaway_campaigns (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9][a-z0-9-]{2,63}$'),
  title text not null check (char_length(btrim(title)) between 3 and 120),
  reward_ngn integer not null check (reward_ngn > 0),
  required_days integer not null default 7 check (required_days between 2 and 30),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  max_winners integer not null check (max_winners > 0),
  university_filter text check (
    university_filter is null
    or char_length(btrim(university_filter)) between 2 and 120
  ),
  terms text not null check (char_length(btrim(terms)) between 10 and 2000),
  is_active boolean not null default false,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at > starts_at)
);

create table if not exists public.giveaway_claims (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.giveaway_campaigns(id) on delete restrict,
  user_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'pending_review'
    check (status in ('pending_review', 'approved', 'rejected', 'paid')),
  qualified_run_days integer not null check (qualified_run_days > 0),
  phone_number text not null check (phone_number ~ '^[0-9]{10,15}$'),
  device_fingerprint text check (
    device_fingerprint is null
    or char_length(device_fingerprint) between 8 and 200
  ),
  bank_name text not null check (char_length(btrim(bank_name)) between 2 and 100),
  account_name text not null check (char_length(btrim(account_name)) between 2 and 100),
  account_number text not null check (account_number ~ '^[0-9]{10}$'),
  rejection_reason text check (
    rejection_reason is null
    or char_length(btrim(rejection_reason)) between 3 and 500
  ),
  transfer_reference text unique check (
    transfer_reference is null
    or char_length(btrim(transfer_reference)) between 1 and 120
  ),
  reviewed_by uuid references auth.users(id) on delete set null,
  reviewed_at timestamptz,
  paid_by uuid references auth.users(id) on delete set null,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (campaign_id, user_id),
  unique (campaign_id, phone_number)
);

create unique index if not exists giveaway_claims_device_uidx
  on public.giveaway_claims (campaign_id, device_fingerprint)
  where device_fingerprint is not null;

create unique index if not exists giveaway_claims_bank_uidx
  on public.giveaway_claims (
    campaign_id, lower(btrim(bank_name)), account_number
  );

create index if not exists giveaway_claims_campaign_status_idx
  on public.giveaway_claims (campaign_id, status, created_at);

alter table public.giveaway_campaigns enable row level security;
alter table public.giveaway_claims enable row level security;
revoke all on public.giveaway_campaigns, public.giveaway_claims
  from public, anon, authenticated;
grant all on public.giveaway_campaigns, public.giveaway_claims to service_role;

-- Longest run of consecutive Lagos study days inside a window, plus the
-- current run ending today or yesterday. Internal helper only.
create or replace function public.giveaway_streak_runs(
  p_user_id uuid,
  p_starts_at timestamptz,
  p_ends_at timestamptz
)
returns table (best_run integer, current_run integer)
language sql
stable
security definer
set search_path = pg_catalog, public
as $$
  with days as (
    select distinct (attempt.created_at at time zone 'Africa/Lagos')::date as study_date
    from (
      select created_at from public.quiz_set_attempts where user_id = p_user_id
      union all
      select created_at from public.quiz_attempts where user_id = p_user_id
    ) attempt
    where attempt.created_at >= p_starts_at
      and attempt.created_at < p_ends_at
      and attempt.created_at <= now()
  ),
  grouped as (
    select
      study_date,
      study_date - (row_number() over (order by study_date))::integer as run_key
    from days
  ),
  runs as (
    select count(*)::integer as run_days, max(study_date) as run_end
    from grouped
    group by run_key
  )
  select
    coalesce(max(run_days), 0)::integer,
    coalesce(max(run_days) filter (
      where run_end >= (now() at time zone 'Africa/Lagos')::date - 1
    ), 0)::integer
  from runs;
$$;

revoke all on function public.giveaway_streak_runs(uuid, timestamptz, timestamptz)
  from public, anon, authenticated;

create or replace function public.giveaway_is_super_admin(p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, public
as $$
  select exists (
    select 1
    from public.admin_memberships membership
    where membership.user_id = p_user_id
      and membership.status = 'active'
      and membership.role_id = 'super_admin'
  );
$$;

revoke all on function public.giveaway_is_super_admin(uuid)
  from public, anon, authenticated;

-- Student view: the live campaign, honest progress, spots left, own claim.
create or replace function public.get_my_giveaway_status()
returns jsonb
language plpgsql
stable
security definer
set search_path = pg_catalog, public
as $$
declare
  current_user_id uuid := auth.uid();
  campaign public.giveaway_campaigns%rowtype;
  claim public.giveaway_claims%rowtype;
  runs record;
  taken integer;
begin
  if current_user_id is null then
    raise exception 'Sign in to view the giveaway.';
  end if;

  select * into campaign
  from public.giveaway_campaigns campaign_row
  where campaign_row.is_active
    and now() >= campaign_row.starts_at
    and now() < campaign_row.ends_at
  order by campaign_row.starts_at desc
  limit 1;

  if not found then
    return jsonb_build_object('campaign', null);
  end if;

  select * into runs
  from public.giveaway_streak_runs(
    current_user_id, campaign.starts_at, campaign.ends_at
  );

  select count(*)::integer into taken
  from public.giveaway_claims claim_row
  where claim_row.campaign_id = campaign.id
    and claim_row.status <> 'rejected';

  select * into claim
  from public.giveaway_claims claim_row
  where claim_row.campaign_id = campaign.id
    and claim_row.user_id = current_user_id;

  return jsonb_build_object(
    'campaign', jsonb_build_object(
      'id', campaign.id,
      'slug', campaign.slug,
      'title', campaign.title,
      'reward_ngn', campaign.reward_ngn,
      'required_days', campaign.required_days,
      'starts_at', campaign.starts_at,
      'ends_at', campaign.ends_at,
      'max_winners', campaign.max_winners,
      'spots_left', greatest(campaign.max_winners - taken, 0),
      'university_filter', campaign.university_filter,
      'terms', campaign.terms
    ),
    'best_run_days', runs.best_run,
    'current_run_days', runs.current_run,
    'qualified', runs.best_run >= campaign.required_days,
    'studied_today', exists (
      select 1 from (
        select created_at from public.quiz_set_attempts where user_id = current_user_id
        union all
        select created_at from public.quiz_attempts where user_id = current_user_id
      ) attempt
      where attempt.created_at >= campaign.starts_at
        and attempt.created_at < campaign.ends_at
        and (attempt.created_at at time zone 'Africa/Lagos')::date
          = (now() at time zone 'Africa/Lagos')::date
    ),
    'claim', case when claim.id is null then null else jsonb_build_object(
      'id', claim.id,
      'status', claim.status,
      'created_at', claim.created_at,
      'rejection_reason', claim.rejection_reason
    ) end
  );
end;
$$;

revoke all on function public.get_my_giveaway_status() from public, anon;
grant execute on function public.get_my_giveaway_status() to authenticated;

-- Student claim. Every rule is checked here; the client only sends payout
-- details. Returns a verdict object instead of raising for expected blocks.
create or replace function public.submit_giveaway_claim(
  p_phone_number text,
  p_device_fingerprint text,
  p_bank_name text,
  p_account_name text,
  p_account_number text
)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  current_user_id uuid := auth.uid();
  campaign public.giveaway_campaigns%rowtype;
  existing public.giveaway_claims%rowtype;
  profile_university text;
  runs record;
  taken integer;
  raw_digits text;
  normalized_phone text;
  device_value text;
  new_claim public.giveaway_claims%rowtype;
begin
  if current_user_id is null then
    raise exception 'Sign in to claim the giveaway.';
  end if;

  select * into campaign
  from public.giveaway_campaigns campaign_row
  where campaign_row.is_active
    and now() >= campaign_row.starts_at
    and now() < campaign_row.ends_at
  order by campaign_row.starts_at desc
  limit 1
  for update;

  if not found then
    return jsonb_build_object('submitted', false, 'reason', 'no_campaign');
  end if;

  select * into existing
  from public.giveaway_claims claim_row
  where claim_row.campaign_id = campaign.id
    and claim_row.user_id = current_user_id;
  if found then
    return jsonb_build_object(
      'submitted', true, 'already_claimed', true, 'status', existing.status
    );
  end if;

  if campaign.university_filter is not null then
    select profile.university into profile_university
    from public.profiles profile
    where profile.id = current_user_id;
    if profile_university is null
      or position(
        lower(btrim(campaign.university_filter))
        in lower(profile_university)
      ) = 0 then
      return jsonb_build_object('submitted', false, 'reason', 'wrong_university');
    end if;
  end if;

  select * into runs
  from public.giveaway_streak_runs(
    current_user_id, campaign.starts_at, campaign.ends_at
  );
  if runs.best_run < campaign.required_days then
    return jsonb_build_object(
      'submitted', false, 'reason', 'not_qualified',
      'best_run_days', runs.best_run
    );
  end if;

  select count(*)::integer into taken
  from public.giveaway_claims claim_row
  where claim_row.campaign_id = campaign.id
    and claim_row.status <> 'rejected';
  if taken >= campaign.max_winners then
    return jsonb_build_object('submitted', false, 'reason', 'spots_full');
  end if;

  raw_digits := regexp_replace(coalesce(p_phone_number, ''), '[^0-9]', '', 'g');
  normalized_phone := case
    when raw_digits like '234%' and length(raw_digits) = 13
      then '0' || substring(raw_digits from 4)
    else raw_digits
  end;
  if length(normalized_phone) < 10 or length(normalized_phone) > 15 then
    return jsonb_build_object('submitted', false, 'reason', 'phone_invalid');
  end if;
  if coalesce(p_account_number, '') !~ '^[0-9]{10}$'
    or char_length(btrim(coalesce(p_bank_name, ''))) < 2
    or char_length(btrim(coalesce(p_account_name, ''))) < 2 then
    return jsonb_build_object('submitted', false, 'reason', 'bank_invalid');
  end if;

  device_value := nullif(btrim(coalesce(p_device_fingerprint, '')), '');
  if device_value is not null and length(device_value) < 8 then
    device_value := null;
  end if;

  begin
    insert into public.giveaway_claims (
      campaign_id, user_id, qualified_run_days, phone_number,
      device_fingerprint, bank_name, account_name, account_number
    )
    values (
      campaign.id, current_user_id, runs.best_run, normalized_phone,
      device_value, btrim(p_bank_name), btrim(p_account_name),
      p_account_number
    )
    returning * into new_claim;
  exception when unique_violation then
    return jsonb_build_object('submitted', false, 'reason', 'duplicate_claim');
  end;

  insert into public.notifications (user_id, title, body, type)
  values (
    current_user_id,
    'Giveaway claim received',
    'Your ' || campaign.required_days
      || ' day streak claim is in review. We will notify you here once it is checked.',
    'giveaway'
  );

  return jsonb_build_object(
    'submitted', true, 'already_claimed', false, 'status', new_claim.status
  );
end;
$$;

revoke all on function public.submit_giveaway_claim(text, text, text, text, text)
  from public, anon;
grant execute on function public.submit_giveaway_claim(text, text, text, text, text)
  to authenticated;

-- Super admin controls.
create or replace function public.admin_create_giveaway_campaign(
  p_title text,
  p_reward_ngn integer,
  p_required_days integer,
  p_starts_at timestamptz,
  p_ends_at timestamptz,
  p_max_winners integer,
  p_university_filter text,
  p_terms text
)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  current_user_id uuid := auth.uid();
  new_slug text;
  campaign public.giveaway_campaigns%rowtype;
begin
  if not public.giveaway_is_super_admin(current_user_id) then
    raise exception 'Only a super admin can create a giveaway campaign.';
  end if;
  if p_reward_ngn is null or p_reward_ngn <= 0
    or p_required_days is null or p_required_days not between 2 and 30
    or p_max_winners is null or p_max_winners <= 0
    or p_starts_at is null or p_ends_at is null or p_ends_at <= p_starts_at
    or char_length(btrim(coalesce(p_title, ''))) < 3
    or char_length(btrim(coalesce(p_terms, ''))) < 10 then
    raise exception 'Campaign details are invalid. Check the reward, days, dates, winner cap and terms.';
  end if;

  new_slug := 'giveaway-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 12);

  insert into public.giveaway_campaigns (
    slug, title, reward_ngn, required_days, starts_at, ends_at,
    max_winners, university_filter, terms, is_active, created_by
  )
  values (
    new_slug, btrim(p_title), p_reward_ngn, p_required_days, p_starts_at,
    p_ends_at, p_max_winners,
    nullif(btrim(coalesce(p_university_filter, '')), ''),
    btrim(p_terms), false, current_user_id
  )
  returning * into campaign;

  return to_jsonb(campaign);
end;
$$;

revoke all on function public.admin_create_giveaway_campaign(
  text, integer, integer, timestamptz, timestamptz, integer, text, text
) from public, anon;
grant execute on function public.admin_create_giveaway_campaign(
  text, integer, integer, timestamptz, timestamptz, integer, text, text
) to authenticated;

create or replace function public.admin_set_giveaway_active(
  p_campaign_id uuid,
  p_is_active boolean
)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  campaign public.giveaway_campaigns%rowtype;
begin
  if not public.giveaway_is_super_admin(auth.uid()) then
    raise exception 'Only a super admin can change a giveaway campaign.';
  end if;
  update public.giveaway_campaigns
  set is_active = p_is_active, updated_at = now()
  where id = p_campaign_id
  returning * into campaign;
  if not found then
    raise exception 'Campaign not found.';
  end if;
  return to_jsonb(campaign);
end;
$$;

revoke all on function public.admin_set_giveaway_active(uuid, boolean)
  from public, anon;
grant execute on function public.admin_set_giveaway_active(uuid, boolean)
  to authenticated;

create or replace function public.admin_list_giveaways()
returns jsonb
language plpgsql
stable
security definer
set search_path = pg_catalog, public
as $$
begin
  if not public.giveaway_is_super_admin(auth.uid()) then
    raise exception 'Only a super admin can view giveaway claims.';
  end if;
  return jsonb_build_object(
    'campaigns', coalesce((
      select jsonb_agg(to_jsonb(campaign_row) order by campaign_row.created_at desc)
      from public.giveaway_campaigns campaign_row
    ), '[]'::jsonb),
    'claims', coalesce((
      select jsonb_agg(claim_json order by claim_json ->> 'created_at')
      from (
        select jsonb_build_object(
          'id', claim_row.id,
          'campaign_id', claim_row.campaign_id,
          'campaign_title', campaign_row.title,
          'reward_ngn', campaign_row.reward_ngn,
          'user_id', claim_row.user_id,
          'full_name', profile.full_name,
          'email', account.email,
          'university', profile.university,
          'department', profile.department,
          'level', profile.level,
          'status', claim_row.status,
          'qualified_run_days', claim_row.qualified_run_days,
          'phone_number', claim_row.phone_number,
          'bank_name', claim_row.bank_name,
          'account_name', claim_row.account_name,
          'account_number', claim_row.account_number,
          'rejection_reason', claim_row.rejection_reason,
          'transfer_reference', claim_row.transfer_reference,
          'created_at', claim_row.created_at,
          'paid_at', claim_row.paid_at
        ) as claim_json
        from public.giveaway_claims claim_row
        join public.giveaway_campaigns campaign_row
          on campaign_row.id = claim_row.campaign_id
        left join public.profiles profile on profile.id = claim_row.user_id
        left join auth.users account on account.id = claim_row.user_id
      ) claims
    ), '[]'::jsonb)
  );
end;
$$;

revoke all on function public.admin_list_giveaways() from public, anon;
grant execute on function public.admin_list_giveaways() to authenticated;

create or replace function public.admin_review_giveaway_claim(
  p_claim_id uuid,
  p_decision text,
  p_reason text
)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  claim public.giveaway_claims%rowtype;
begin
  if not public.giveaway_is_super_admin(auth.uid()) then
    raise exception 'Only a super admin can review giveaway claims.';
  end if;
  if p_decision not in ('approved', 'rejected') then
    raise exception 'Decision must be approved or rejected.';
  end if;
  if p_decision = 'rejected'
    and char_length(btrim(coalesce(p_reason, ''))) < 3 then
    raise exception 'Give a short reason for rejecting this claim.';
  end if;

  update public.giveaway_claims
  set status = p_decision,
      rejection_reason = case
        when p_decision = 'rejected' then btrim(p_reason) else null end,
      reviewed_by = auth.uid(),
      reviewed_at = now(),
      updated_at = now()
  where id = p_claim_id and status = 'pending_review'
  returning * into claim;
  if not found then
    raise exception 'Claim not found or already reviewed.';
  end if;

  insert into public.notifications (user_id, title, body, type)
  values (
    claim.user_id,
    case when p_decision = 'approved'
      then 'Giveaway claim approved' else 'Giveaway claim update' end,
    case when p_decision = 'approved'
      then 'Your streak giveaway claim passed review. Your payout is being prepared.'
      else 'Your streak giveaway claim was not approved. Reason: '
        || btrim(p_reason) end,
    'giveaway'
  );

  return to_jsonb(claim);
end;
$$;

revoke all on function public.admin_review_giveaway_claim(uuid, text, text)
  from public, anon;
grant execute on function public.admin_review_giveaway_claim(uuid, text, text)
  to authenticated;

create or replace function public.admin_mark_giveaway_paid(
  p_claim_id uuid,
  p_transfer_reference text
)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  claim public.giveaway_claims%rowtype;
  reward integer;
begin
  if not public.giveaway_is_super_admin(auth.uid()) then
    raise exception 'Only a super admin can record giveaway payouts.';
  end if;
  if char_length(btrim(coalesce(p_transfer_reference, ''))) < 1 then
    raise exception 'Enter the bank transfer reference.';
  end if;

  update public.giveaway_claims
  set status = 'paid',
      transfer_reference = btrim(p_transfer_reference),
      paid_by = auth.uid(),
      paid_at = now(),
      updated_at = now()
  where id = p_claim_id and status = 'approved'
  returning * into claim;
  if not found then
    raise exception 'Claim not found or not approved yet.';
  end if;

  select campaign_row.reward_ngn into reward
  from public.giveaway_campaigns campaign_row
  where campaign_row.id = claim.campaign_id;

  insert into public.notifications (user_id, title, body, type)
  values (
    claim.user_id,
    'Giveaway payout sent',
    'Your streak giveaway payout of NGN ' || reward
      || ' has been sent to your bank account.',
    'giveaway'
  );

  return to_jsonb(claim);
end;
$$;

revoke all on function public.admin_mark_giveaway_paid(uuid, text)
  from public, anon;
grant execute on function public.admin_mark_giveaway_paid(uuid, text)
  to authenticated;

commit;

create or replace function public.get_giveaway_board()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  campaign public.giveaway_campaigns%rowtype;
  board jsonb;
begin
  if auth.uid() is null then
    raise exception 'Sign in to view the giveaway board.';
  end if;
  select * into campaign
  from public.giveaway_campaigns
  where is_active and starts_at <= now() and ends_at >= now()
  order by starts_at desc
  limit 1;
  if not found then
    return jsonb_build_object('board', '[]'::jsonb);
  end if;
  select coalesce(jsonb_agg(entry order by (entry ->> 'run_days')::integer desc, entry ->> 'first_name'), '[]'::jsonb)
  into board
  from (
    select jsonb_build_object(
      'first_name', split_part(coalesce(nullif(trim(p.full_name), ''), 'Student'), ' ', 1),
      'run_days', runs.current_run,
      'best_run_days', runs.best_run,
      'qualified', runs.best_run >= campaign.required_days,
      'is_me', p.id = auth.uid()
    ) as entry
    from public.profiles p
    cross join lateral public.giveaway_streak_runs(p.id, campaign.starts_at, campaign.ends_at) runs
    where runs.current_run > 0
      and (
        campaign.university_filter is null
        or lower(coalesce(p.university, '')) like '%' || lower(campaign.university_filter) || '%'
      )
    order by runs.current_run desc, runs.best_run desc
    limit 20
  ) ranked;
  return jsonb_build_object('board', board);
end;
$$;

revoke all on function public.get_giveaway_board() from public, anon;
grant execute on function public.get_giveaway_board() to authenticated;

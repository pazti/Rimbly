-- Ambassador program v2 (founder decision, 2026-11-30).
-- Run AFTER ambassador-program.sql, monetization.sql and learning-rewards.sql.
--
-- New applicants only. Existing ambassadors on terms '2026-11-v1' keep their
-- instant invite code, their ₦250 first quiz activation rewards and their
-- current dashboard exactly as before. Nothing in this file changes a v1
-- ambassador's rows, rates or payouts.
--
-- New model, mirroring the Testwiz approach:
--   * Nobody becomes an ambassador instantly. A new applicant submits an
--     application (why, promotion plan, audience), waits in a pending state,
--     and is approved by a Super Admin. The invite code is issued only on
--     approval.
--   * Pay is ₦300 per Pro conversion: a referred student who actually pays
--     for Rimbly Pro. Signups and first quiz activations pay nothing.
--   * Milestone ladder: 5 conversions ₦500 bonus plus 1 month free Pro,
--     10 ₦1,000, 25 ₦2,500, 50 ₦7,500, 100 ₦15,000, 250 ₦50,000.
--   * Terms version for the new model: '2026-11-v2'.
begin;

-- ---------------------------------------------------------------------------
-- 1. Schema: allow pending profiles with no invite code yet.
--    v1 rows already hold codes and active/paused/removed statuses, so these
--    widened checks keep every existing row valid.
-- ---------------------------------------------------------------------------
do $$
declare
  constraint_name text;
begin
  for constraint_name in
    select con.conname
    from pg_constraint con
    join pg_class rel on rel.oid = con.conrelid
    join pg_namespace nsp on nsp.oid = rel.relnamespace
    where nsp.nspname = 'public'
      and rel.relname = 'ambassador_profiles'
      and con.contype = 'c'
      and (
        pg_get_constraintdef(con.oid) ilike '%status%'
        or pg_get_constraintdef(con.oid) ilike '%invite_code%'
      )
  loop
    execute format('alter table public.ambassador_profiles drop constraint %I', constraint_name);
  end loop;
end;
$$;

alter table public.ambassador_profiles
  alter column invite_code drop not null;

alter table public.ambassador_profiles
  add constraint ambassador_profiles_status_check_v2
  check (status in ('pending', 'active', 'paused', 'removed'));

alter table public.ambassador_profiles
  add constraint ambassador_profiles_invite_code_check_v2
  check (invite_code is null or invite_code ~ '^[A-F0-9]{10}$');

create table if not exists public.ambassador_applications (
  user_id uuid primary key
    references public.ambassador_profiles(user_id) on delete cascade,
  why_promote text not null,
  promotion_plan text not null,
  audience_channels text not null,
  submitted_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.ambassador_conversions (
  id uuid primary key default gen_random_uuid(),
  ambassador_user_id uuid not null
    references public.ambassador_profiles(user_id) on delete cascade,
  referred_user_id uuid not null unique references auth.users(id) on delete cascade,
  payment_id uuid not null unique
    references public.rimbly_billing_payments(id) on delete cascade,
  plan_id text not null,
  amount_ngn integer not null default 300 check (amount_ngn = 300),
  converted_at timestamptz not null default now(),
  check (referred_user_id <> ambassador_user_id)
);

create index if not exists ambassador_conversions_ambassador_idx
  on public.ambassador_conversions (ambassador_user_id, converted_at desc);

create table if not exists public.ambassador_milestone_awards (
  ambassador_user_id uuid not null
    references public.ambassador_profiles(user_id) on delete cascade,
  threshold integer not null check (threshold in (5, 10, 25, 50, 100, 250)),
  bonus_ngn integer not null check (bonus_ngn > 0),
  free_pro_granted boolean not null default false,
  awarded_at timestamptz not null default now(),
  primary key (ambassador_user_id, threshold)
);

alter table public.ambassador_applications enable row level security;
alter table public.ambassador_conversions enable row level security;
alter table public.ambassador_milestone_awards enable row level security;
revoke all on public.ambassador_applications,
  public.ambassador_conversions, public.ambassador_milestone_awards
  from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 2. Apply: creates a pending profile with no invite code, or refreshes the
--    answers on an existing pending application. Refuses v1 ambassadors so
--    their program is never disturbed.
-- ---------------------------------------------------------------------------
create or replace function public.apply_for_ambassador(
  p_why_promote text,
  p_promotion_plan text,
  p_audience_channels text
)
returns table (
  status text,
  terms_version text,
  submitted_at timestamptz
)
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  existing_terms text;
  existing_status text;
  applied_at timestamptz;
begin
  if auth.uid() is null or public.current_user_is_suspended() then
    raise exception 'An active signed-in account is required' using errcode = '42501';
  end if;
  if nullif(btrim(coalesce(p_why_promote, '')), '') is null
    or char_length(p_why_promote) > 2000
    or nullif(btrim(coalesce(p_promotion_plan, '')), '') is null
    or char_length(p_promotion_plan) > 2000
    or nullif(btrim(coalesce(p_audience_channels, '')), '') is null
    or char_length(p_audience_channels) > 2000 then
    raise exception 'Answer all three application questions (up to 2000 characters each).';
  end if;

  select ambassador.terms_version, ambassador.status
    into existing_terms, existing_status
  from public.ambassador_profiles ambassador
  where ambassador.user_id = auth.uid();

  if found then
    if existing_terms is distinct from '2026-11-v2' then
      raise exception 'You are already an ambassador under the existing program. Your current terms stay exactly as they are.';
    end if;
    if existing_status = 'pending' then
      insert into public.ambassador_applications (
        user_id, why_promote, promotion_plan, audience_channels, submitted_at, updated_at
      )
      values (
        auth.uid(), btrim(p_why_promote), btrim(p_promotion_plan),
        btrim(p_audience_channels), now(), now()
      )
      on conflict (user_id) do update
      set why_promote = excluded.why_promote,
          promotion_plan = excluded.promotion_plan,
          audience_channels = excluded.audience_channels,
          submitted_at = now(),
          updated_at = now()
      returning ambassador_applications.submitted_at into applied_at;
      return query select existing_status, existing_terms, applied_at;
      return;
    end if;
    -- Approved, paused or removed v2 ambassadors keep their current state.
    select application.submitted_at into applied_at
    from public.ambassador_applications application
    where application.user_id = auth.uid();
    return query select existing_status, existing_terms, applied_at;
    return;
  end if;

  insert into public.ambassador_profiles (user_id, invite_code, terms_version, status)
  values (auth.uid(), null, '2026-11-v2', 'pending');

  insert into public.ambassador_applications (
    user_id, why_promote, promotion_plan, audience_channels
  )
  values (
    auth.uid(), btrim(p_why_promote), btrim(p_promotion_plan), btrim(p_audience_channels)
  )
  returning ambassador_applications.submitted_at into applied_at;

  return query select 'pending'::text, '2026-11-v2'::text, applied_at;
end;
$$;

-- ---------------------------------------------------------------------------
-- 3. Dashboard for the v2 model. Returns one row for any ambassador profile;
--    the app branches on terms_version, so v1 ambassadors keep using
--    get_ambassador_dashboard() and never see this surface.
-- ---------------------------------------------------------------------------
drop function if exists public.get_ambassador_dashboard_v2();
create function public.get_ambassador_dashboard_v2()
returns table (
  status text,
  terms_version text,
  invite_code text,
  agreed_at timestamptz,
  total_signups bigint,
  total_conversions bigint,
  conversion_earnings bigint,
  milestone_earnings bigint,
  total_earned bigint,
  next_milestone integer,
  next_milestone_bonus integer,
  free_pro_unlocked boolean
)
language plpgsql
stable
security definer
set search_path = pg_catalog, public
as $$
declare
  conversions bigint;
begin
  if auth.uid() is null or public.current_user_is_suspended() then
    raise exception 'An active signed-in account is required' using errcode = '42501';
  end if;

  select count(*)::bigint into conversions
  from public.ambassador_conversions conversion
  where conversion.ambassador_user_id = auth.uid();

  return query
    select ambassador.status,
      ambassador.terms_version,
      ambassador.invite_code,
      ambassador.agreed_at,
      (
        select count(*)::bigint
        from public.ambassador_referrals referral
        where referral.ambassador_user_id = ambassador.user_id
          and referral.status <> 'void'
      ),
      conversions,
      (conversions * 300)::bigint,
      coalesce((
        select sum(award.bonus_ngn)::bigint
        from public.ambassador_milestone_awards award
        where award.ambassador_user_id = ambassador.user_id
      ), 0),
      (conversions * 300)::bigint + coalesce((
        select sum(award.bonus_ngn)::bigint
        from public.ambassador_milestone_awards award
        where award.ambassador_user_id = ambassador.user_id
      ), 0),
      (
        select min(ladder.threshold)::integer
        from (values (5), (10), (25), (50), (100), (250)) as ladder(threshold)
        where ladder.threshold > conversions
      ),
      (
        select ladder.bonus::integer
        from (values (5, 500), (10, 1000), (25, 2500), (50, 7500), (100, 15000), (250, 50000))
          as ladder(threshold, bonus)
        where ladder.threshold > conversions
        order by ladder.threshold
        limit 1
      ),
      exists (
        select 1
        from public.ambassador_milestone_awards award
        where award.ambassador_user_id = ambassador.user_id
          and award.threshold = 5
          and award.free_pro_granted
      )
    from public.ambassador_profiles ambassador
    where ambassador.user_id = auth.uid();
end;
$$;

-- ---------------------------------------------------------------------------
-- 4. Admin: read applications, and approve through the existing status RPC.
--    admin_set_ambassador_status keeps its exact v1 signature and behaviour;
--    the one extension is that approving (setting 'active') a profile that
--    has no invite code yet generates one, which is how v2 applicants get
--    their code. v1 ambassadors always have a code, so nothing changes
--    for them.
-- ---------------------------------------------------------------------------
drop function if exists public.admin_list_ambassador_applications();
create function public.admin_list_ambassador_applications()
returns table (
  user_id uuid,
  full_name text,
  email text,
  status text,
  submitted_at timestamptz,
  why_promote text,
  promotion_plan text,
  audience_channels text
)
language plpgsql
stable
security definer
set search_path = pg_catalog, public
as $$
begin
  if public.current_user_is_suspended() or not exists (
    select 1 from public.admin_memberships membership
    where membership.user_id = auth.uid()
      and membership.role_id = 'super_admin'
      and membership.status = 'active'
  ) then
    raise exception 'Super Admin access is required' using errcode = '42501';
  end if;

  return query
    select ambassador.user_id,
      coalesce(profile.full_name, 'Student'),
      coalesce(account.email, ''),
      ambassador.status,
      application.submitted_at,
      application.why_promote,
      application.promotion_plan,
      application.audience_channels
    from public.ambassador_profiles ambassador
    join public.ambassador_applications application
      on application.user_id = ambassador.user_id
    left join public.profiles profile on profile.id = ambassador.user_id
    left join auth.users account on account.id = ambassador.user_id
    where ambassador.terms_version = '2026-11-v2'
    order by (ambassador.status = 'pending') desc, application.submitted_at desc;
end;
$$;

create or replace function public.admin_set_ambassador_status(
  p_user_id uuid,
  p_status text
)
returns void
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  previous_status text;
  existing_code text;
  generated_code text;
begin
  if public.current_user_is_suspended() or not exists (
    select 1 from public.admin_memberships membership
    where membership.user_id = auth.uid()
      and membership.role_id = 'super_admin'
      and membership.status = 'active'
  ) then
    raise exception 'Super Admin access is required' using errcode = '42501';
  end if;
  if p_status is null or p_status not in ('active', 'paused', 'removed') then
    raise exception 'Choose a valid ambassador status';
  end if;

  select ambassador.status, ambassador.invite_code
    into previous_status, existing_code
  from public.ambassador_profiles ambassador
  where ambassador.user_id = p_user_id
  for update;
  if not found then
    raise exception 'Ambassador account not found';
  end if;

  if p_status = 'active' and existing_code is null then
    -- v2 approval: issue the invite code now, and only now.
    loop
      generated_code := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10));
      begin
        update public.ambassador_profiles
        set invite_code = generated_code, status = p_status, updated_at = now()
        where user_id = p_user_id;
        exit;
      exception when unique_violation then
        -- Another ambassador already holds this code; draw a new one.
      end;
    end loop;
  else
    update public.ambassador_profiles
    set status = p_status, updated_at = now()
    where user_id = p_user_id;
  end if;

  if p_status = 'removed' then
    update public.ambassador_referrals
    set status = 'void'
    where ambassador_user_id = p_user_id
      and status = 'pending';
  end if;

  insert into public.admin_audit_logs (actor_id, action, resource_type, resource_id, details)
  values (
    auth.uid(),
    'ambassador.status_changed',
    'ambassador',
    p_user_id::text,
    jsonb_build_object('previous_status', previous_status, 'status', p_status)
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- 5. Close the instant signup bypass for NEW ambassadors only.
--    become_ambassador is redefined with its v1 body intact for anyone who
--    already holds a profile (it simply returns their dashboard, exactly as
--    today). A signed in user with no profile is directed to the v2
--    application instead of receiving an instant code.
-- ---------------------------------------------------------------------------
create or replace function public.become_ambassador(p_terms_version text)
returns table (
  invite_code text,
  status text,
  agreed_at timestamptz,
  total_signups bigint,
  total_activated bigint,
  total_earned bigint
)
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  generated_code text;
  agreement_time timestamptz;
  current_status text;
  signups bigint;
  activations bigint;
  earnings bigint;
begin
  if auth.uid() is null or public.current_user_is_suspended() then
    raise exception 'An active signed-in account is required' using errcode = '42501';
  end if;
  if p_terms_version is distinct from '2026-11-v1' then
    raise exception 'The ambassador terms have changed. Review and agree to the latest terms.';
  end if;

  select ambassador_profiles.invite_code, ambassador_profiles.agreed_at,
         ambassador_profiles.status
    into generated_code, agreement_time, current_status
  from public.ambassador_profiles
  where ambassador_profiles.user_id = auth.uid();

  if not found then
    raise exception 'New ambassador signups now use the application process. Apply from the Ambassador page and wait for approval.';
  end if;

  select count(*)::bigint,
         count(*) filter (where referral.status = 'earned')::bigint,
         coalesce(sum(referral.reward_amount) filter (where referral.status = 'earned'), 0)::bigint
    into signups, activations, earnings
  from public.ambassador_referrals referral
  where referral.ambassador_user_id = auth.uid();

  return query select generated_code, current_status, agreement_time,
                      signups, activations, earnings;
end;
$$;

-- ---------------------------------------------------------------------------
-- 6. Guard the v1 activation reward so it only ever pays v1 ambassadors.
--    The trigger body is identical to v1 except for the terms check: a
--    referral owned by a v2 ambassador stays pending on activation, because
--    v2 pays on Pro conversion only. v1 referrals are untouched.
-- ---------------------------------------------------------------------------
create or replace function public.reward_ambassador_on_activation()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
begin
  update public.ambassador_referrals referral
  set status = 'earned',
      activated_at = coalesce(referral.activated_at, new.activated_at)
  from public.ambassador_profiles ambassador
  where ambassador.user_id = referral.ambassador_user_id
    and ambassador.terms_version = '2026-11-v1'
    and referral.referred_user_id = new.user_id
    and referral.status = 'pending';
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- 7. Conversion hook. The only place a payment becomes 'paid' is
--    activate_rimbly_pro_payment (called by the Flutterwave webhook), which
--    updates rimbly_billing_payments.status and activates the subscription
--    in the same call. This trigger listens for that exact transition, so
--    no monetization function needs to change.
--    A conversion is counted once per referred student, on their first
--    paid payment, and only while the ambassador is an active v2 member.
-- ---------------------------------------------------------------------------
create or replace function public.record_ambassador_pro_conversion()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  ambassador_id uuid;
  conversion_count bigint;
  ladder_threshold integer;
  ladder_bonus integer;
  grant_free_pro boolean;
begin
  select referral.ambassador_user_id into ambassador_id
  from public.ambassador_referrals referral
  join public.ambassador_profiles ambassador
    on ambassador.user_id = referral.ambassador_user_id
  where referral.referred_user_id = new.user_id
    and referral.status <> 'void'
    and ambassador.terms_version = '2026-11-v2'
    and ambassador.status = 'active';

  if ambassador_id is null then
    return new;
  end if;

  perform pg_advisory_xact_lock(
    hashtextextended('ambassador-conversion:' || ambassador_id::text, 0)
  );

  insert into public.ambassador_conversions (
    ambassador_user_id, referred_user_id, payment_id, plan_id
  )
  values (ambassador_id, new.user_id, new.id, new.plan_id)
  on conflict (referred_user_id) do nothing;

  if not found then
    -- This student already converted once; renewals pay nothing extra.
    return new;
  end if;

  select count(*)::bigint into conversion_count
  from public.ambassador_conversions conversion
  where conversion.ambassador_user_id = ambassador_id;

  for ladder_threshold, ladder_bonus in
    select * from (values (5, 500), (10, 1000), (25, 2500),
                          (50, 7500), (100, 15000), (250, 50000)) as ladder(t, b)
  loop
    if conversion_count >= ladder_threshold then
      grant_free_pro := ladder_threshold = 5;
      insert into public.ambassador_milestone_awards (
        ambassador_user_id, threshold, bonus_ngn, free_pro_granted
      )
      values (ambassador_id, ladder_threshold, ladder_bonus, grant_free_pro)
      on conflict (ambassador_user_id, threshold) do nothing;

      if grant_free_pro and found then
        -- 5th conversion unlock: one free month of Pro for the ambassador,
        -- extending any active term the same way a paid activation does.
        insert into public.rimbly_subscriptions (
          user_id, plan_id, status, starts_at, expires_at, provider_reference, updated_at
        )
        values (
          ambassador_id, 'monthly', 'active', now(),
          now() + interval '1 month', 'ambassador-milestone-5', now()
        )
        on conflict (user_id) do update
        set plan_id = excluded.plan_id,
            status = 'active',
            starts_at = case
              when public.rimbly_subscriptions.status = 'active'
                and public.rimbly_subscriptions.expires_at > now()
              then public.rimbly_subscriptions.expires_at
              else now()
            end,
            expires_at = case
              when public.rimbly_subscriptions.status = 'active'
                and public.rimbly_subscriptions.expires_at > now()
              then public.rimbly_subscriptions.expires_at
              else now()
            end + interval '1 month',
            provider_reference = excluded.provider_reference,
            updated_at = now();
      end if;
    end if;
  end loop;

  return new;
end;
$$;

drop trigger if exists record_ambassador_pro_conversion on public.rimbly_billing_payments;
create trigger record_ambassador_pro_conversion
after update of status on public.rimbly_billing_payments
for each row
when (new.status = 'paid' and old.status is distinct from 'paid')
execute function public.record_ambassador_pro_conversion();

revoke all on function public.apply_for_ambassador(text, text, text) from public, anon;
revoke all on function public.get_ambassador_dashboard_v2() from public, anon;
revoke all on function public.admin_list_ambassador_applications() from public, anon;
revoke all on function public.record_ambassador_pro_conversion() from public, anon, authenticated;

grant execute on function public.apply_for_ambassador(text, text, text) to authenticated;
grant execute on function public.get_ambassador_dashboard_v2() to authenticated;
grant execute on function public.admin_list_ambassador_applications() to authenticated;

notify pgrst, 'reload schema';
commit;

-- Free Pro trial (founder growth plan, 2026-12-01).
-- Run AFTER monetization.sql, past-paper-library-access.sql,
-- free-tier-limits-v2.sql and promo-codes.sql. In the 2026-11-30 SQL sitting
-- order, run this file LAST: it replaces get_my_rimbly_billing_status() with
-- a version based on the free-tier-limits-v2.sql body (free limits stay 5
-- and 5; the free tier is not touched by this file) and replaces
-- is_rimbly_pro_active() so every existing Pro gate (free quiz limit,
-- library access, past paper access, battles) honours an active trial with
-- no further changes.
--
-- Rules implemented here, per the founder spec:
-- * One trial per account, per phone number and per device fingerprint.
--   Trial claims are stored in rimbly_pro_trials, so a fresh account on the
--   same phone number or device cannot farm another trial.
-- * Accounts created within the last 7 days are new users and get 3 days.
--   Older accounts that never trialled get a one time 2 day trial.
-- * No card. The trial starts when the student taps start, never at signup.
-- * Rimbly collects no phone number today, so the student enters one at
--   trial start. It is normalised to international digits (234...) before
--   storage and comparison.
-- * A paid activation (a rimbly_billing_payments row reaching status
--   'paid' with a real amount) marks the trial converted, which feeds the
--   admin funnel stats: target 50+ starts in 2 weeks, 15%+ converting.
begin;

create table if not exists public.rimbly_pro_trials (
  user_id uuid primary key references auth.users(id) on delete cascade,
  phone_number text not null,
  device_fingerprint text,
  kind text not null check (kind in ('new', 'existing')),
  days integer not null check (days in (2, 3)),
  started_at timestamptz not null default now(),
  ends_at timestamptz not null,
  converted_at timestamptz,
  created_at timestamptz not null default now()
);

create unique index if not exists rimbly_pro_trials_phone_uidx
  on public.rimbly_pro_trials (phone_number);
create unique index if not exists rimbly_pro_trials_device_uidx
  on public.rimbly_pro_trials (device_fingerprint)
  where device_fingerprint is not null;

alter table public.rimbly_pro_trials enable row level security;

revoke all on public.rimbly_pro_trials from public, anon, authenticated;
grant all on public.rimbly_pro_trials to service_role;

-- Every Pro gate in the app calls this one function, so teaching it about
-- trials switches on full Pro for trial users everywhere at once.
create or replace function public.is_rimbly_pro_active(p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, public
as $$
  select exists (
    select 1
    from public.rimbly_subscriptions subscription
    where subscription.user_id = p_user_id
      and subscription.status = 'active'
      and subscription.expires_at > now()
  ) or exists (
    select 1
    from public.rimbly_pro_trials trial
    where trial.user_id = p_user_id
      and trial.ends_at > now()
  );
$$;

revoke all on function public.is_rimbly_pro_active(uuid) from public, anon, authenticated;

create or replace function public.get_my_rimbly_billing_status()
returns jsonb
language plpgsql
stable
security definer
set search_path = pg_catalog, public
as $$
declare
  current_user_id uuid := auth.uid();
  utc_day_start timestamptz := date_trunc('day', now() at time zone 'UTC') at time zone 'UTC';
  utc_week_start timestamptz := date_trunc('week', now() at time zone 'UTC') at time zone 'UTC';
  subscription public.rimbly_subscriptions%rowtype;
  trial public.rimbly_pro_trials%rowtype;
  latest_payment public.rimbly_billing_payments%rowtype;
  profile_created_at timestamptz;
  quiz_count integer;
  quiz_week_count integer;
  battle_count integer;
  completed_battles_today integer;
  paid_active boolean;
  trial_active boolean;
  active_pro boolean;
  trial_eligible boolean;
begin
  if current_user_id is null or public.current_user_is_suspended() then
    raise exception 'An active signed-in account is required' using errcode = '42501';
  end if;

  select * into subscription
  from public.rimbly_subscriptions
  where user_id = current_user_id;

  select * into trial
  from public.rimbly_pro_trials
  where user_id = current_user_id;

  select profile.created_at into profile_created_at
  from public.profiles profile
  where profile.id = current_user_id;

  paid_active := coalesce(
    subscription.status = 'active' and subscription.expires_at > now(),
    false
  );
  trial_active := coalesce(trial.user_id is not null and trial.ends_at > now(), false);
  active_pro := paid_active or trial_active;
  trial_eligible := trial.user_id is null and not paid_active;

  select count(*)::integer into quiz_count
  from (
    select attempt.id
    from public.quiz_set_attempts attempt
    where attempt.user_id = current_user_id and attempt.created_at >= utc_day_start
    union all
    select attempt.id
    from public.quiz_attempts attempt
    where attempt.user_id = current_user_id and attempt.created_at >= utc_day_start
  ) attempts;

  select count(*)::integer into quiz_week_count
  from (
    select attempt.id
    from public.quiz_set_attempts attempt
    where attempt.user_id = current_user_id and attempt.created_at >= utc_week_start
    union all
    select attempt.id
    from public.quiz_attempts attempt
    where attempt.user_id = current_user_id and attempt.created_at >= utc_week_start
  ) attempts;

  select count(*)::integer into battle_count
  from public.battle_challenges challenge
  where challenge.challenger_id = current_user_id
    and challenge.created_at >= utc_day_start;

  select count(*)::integer into completed_battles_today
  from public.battle_submissions submission
  where submission.user_id = current_user_id
    and submission.submitted_at >= utc_day_start;

  select * into latest_payment
  from public.rimbly_billing_payments payment
  where payment.user_id = current_user_id
  order by payment.created_at desc
  limit 1;

  return jsonb_build_object(
    'is_pro', active_pro,
    'plan_id', case
      when paid_active then subscription.plan_id
      when trial_active then 'trial'
      else 'free'
    end,
    'expires_at', case
      when paid_active then subscription.expires_at
      when trial_active then trial.ends_at
      else null
    end,
    'quizzes_used_today', coalesce(quiz_count, 0),
    'free_quiz_limit', 5,
    'quizzes_used_this_week', coalesce(quiz_week_count, 0),
    'free_quiz_weekly_limit', 5,
    'quiz_week_resets_at', utc_week_start + interval '1 week',
    'battle_invites_used_today', coalesce(battle_count, 0),
    'free_battle_limit', 3,
    'completed_battles_today', coalesce(completed_battles_today, 0),
    'did_practice_today', coalesce(quiz_count, 0) > 0
      or coalesce(completed_battles_today, 0) > 0,
    'latest_payment_ref', latest_payment.transaction_ref,
    'latest_payment_status', latest_payment.status,
    'on_trial', trial_active,
    'trial_ends_at', case when trial_active then trial.ends_at else null end,
    'trial_ended_at', case
      when trial.user_id is not null and not trial_active and trial.converted_at is null
        then trial.ends_at
      else null
    end,
    'trial_used', trial.user_id is not null,
    'trial_kind', trial.kind,
    'trial_converted', trial.converted_at is not null,
    'trial_eligible', trial_eligible,
    'trial_offer_days', case
      when not trial_eligible then null
      when profile_created_at is not null
        and profile_created_at >= now() - interval '7 days' then 3
      else 2
    end
  );
end;
$$;

revoke all on function public.get_my_rimbly_billing_status() from public, anon;
grant execute on function public.get_my_rimbly_billing_status() to authenticated;

create or replace function public.start_my_pro_trial(
  p_phone_number text,
  p_device_fingerprint text
)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  current_user_id uuid := auth.uid();
  subscription public.rimbly_subscriptions%rowtype;
  existing_trial public.rimbly_pro_trials%rowtype;
  profile_created_at timestamptz;
  raw_digits text;
  normalized_phone text;
  device_value text;
  trial_kind text;
  trial_days integer;
  started timestamptz := now();
  ends timestamptz;
begin
  if current_user_id is null or public.current_user_is_suspended() then
    raise exception 'An active signed-in account is required' using errcode = '42501';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(current_user_id::text, 7));

  select * into subscription
  from public.rimbly_subscriptions
  where user_id = current_user_id;

  if coalesce(subscription.status = 'active' and subscription.expires_at > now(), false) then
    return jsonb_build_object('started', false, 'reason', 'already_pro');
  end if;

  select * into existing_trial
  from public.rimbly_pro_trials
  where user_id = current_user_id;

  if existing_trial.user_id is not null then
    return jsonb_build_object(
      'started', false,
      'reason', 'already_used',
      'ends_at', existing_trial.ends_at
    );
  end if;

  raw_digits := regexp_replace(coalesce(p_phone_number, ''), '[^0-9]', '', 'g');
  if raw_digits = '' then
    return jsonb_build_object('started', false, 'reason', 'phone_required');
  end if;
  normalized_phone := case
    when length(raw_digits) = 13 and raw_digits like '234%' then raw_digits
    when length(raw_digits) = 11 and raw_digits like '0%' then '234' || substr(raw_digits, 2)
    when length(raw_digits) = 10 then '234' || raw_digits
    else raw_digits
  end;
  if length(normalized_phone) < 10 or length(normalized_phone) > 15 then
    return jsonb_build_object('started', false, 'reason', 'phone_invalid');
  end if;

  if exists (
    select 1
    from public.rimbly_pro_trials trial
    where trial.phone_number = normalized_phone
  ) then
    return jsonb_build_object('started', false, 'reason', 'phone_used');
  end if;

  device_value := nullif(trim(coalesce(p_device_fingerprint, '')), '');
  if device_value is not null and length(device_value) >= 8 and exists (
    select 1
    from public.rimbly_pro_trials trial
    where trial.device_fingerprint = device_value
  ) then
    return jsonb_build_object('started', false, 'reason', 'device_used');
  end if;

  select profile.created_at into profile_created_at
  from public.profiles profile
  where profile.id = current_user_id;

  if profile_created_at is not null and profile_created_at >= now() - interval '7 days' then
    trial_kind := 'new';
    trial_days := 3;
  else
    trial_kind := 'existing';
    trial_days := 2;
  end if;
  ends := started + make_interval(days => trial_days);

  begin
    insert into public.rimbly_pro_trials (
      user_id, phone_number, device_fingerprint, kind, days, started_at, ends_at
    ) values (
      current_user_id, normalized_phone, device_value, trial_kind, trial_days, started, ends
    );
  exception
    when unique_violation then
      return jsonb_build_object('started', false, 'reason', 'already_used');
  end;

  return jsonb_build_object(
    'started', true,
    'reason', null,
    'kind', trial_kind,
    'days', trial_days,
    'started_at', started,
    'ends_at', ends
  );
end;
$$;

revoke all on function public.start_my_pro_trial(text, text) from public, anon;
grant execute on function public.start_my_pro_trial(text, text) to authenticated;

-- Conversion tracking: the first real paid activation after a trial start
-- marks the trial converted. Zero amount rows (promo redemptions) do not
-- count as paid conversions.
create or replace function public.mark_pro_trial_converted()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
begin
  if new.status = 'paid' and new.amount_kobo > 0 then
    update public.rimbly_pro_trials trial
    set converted_at = coalesce(new.paid_at, now())
    where trial.user_id = new.user_id
      and trial.converted_at is null;
  end if;
  return new;
end;
$$;

revoke all on function public.mark_pro_trial_converted() from public, anon, authenticated;

drop trigger if exists rimbly_billing_payments_trial_conversion
  on public.rimbly_billing_payments;
create trigger rimbly_billing_payments_trial_conversion
  after insert or update of status on public.rimbly_billing_payments
  for each row
  execute function public.mark_pro_trial_converted();

create or replace function public.admin_get_pro_trial_stats()
returns jsonb
language plpgsql
stable
security definer
set search_path = pg_catalog, public
as $$
declare
  total_starts integer;
  converted_count integer;
begin
  if public.current_user_is_suspended() or not exists (
    select 1
    from public.admin_memberships membership
    where membership.user_id = auth.uid()
      and membership.role_id in ('super_admin', 'admin')
      and membership.status = 'active'
  ) then
    raise exception 'Admin access is required' using errcode = '42501';
  end if;

  select count(*)::integer into total_starts from public.rimbly_pro_trials;
  select count(*)::integer into converted_count
  from public.rimbly_pro_trials
  where converted_at is not null;

  return jsonb_build_object(
    'total_starts', total_starts,
    'new_starts', (
      select count(*)::integer from public.rimbly_pro_trials where kind = 'new'
    ),
    'existing_starts', (
      select count(*)::integer from public.rimbly_pro_trials where kind = 'existing'
    ),
    'active_now', (
      select count(*)::integer from public.rimbly_pro_trials where ends_at > now()
    ),
    'converted', converted_count,
    'conversion_rate', case
      when total_starts > 0
        then round(converted_count * 100.0 / total_starts, 1)
      else null
    end,
    'starts_last_14_days', (
      select count(*)::integer
      from public.rimbly_pro_trials
      where started_at >= now() - interval '14 days'
    )
  );
end;
$$;

revoke all on function public.admin_get_pro_trial_stats() from public, anon;
grant execute on function public.admin_get_pro_trial_stats() to authenticated;

notify pgrst, 'reload schema';
commit;

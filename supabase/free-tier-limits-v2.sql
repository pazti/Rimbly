-- Free tier opening (founder decision, 2026-11-30).
-- Run AFTER free-weekly-quiz-limit.sql and past-paper-library-access.sql.
-- Raises the free weekly quiz submission cap from 3 to 5 and the free past
-- paper unlock limit from 3 to 5 documents. Every function below keeps its
-- existing name, arguments and return shape, so plain CREATE OR REPLACE is
-- used and no DROP guards are needed.
-- NOT changed here: the free battle invite cap stays at 3 per UTC day
-- (enforce_rimbly_free_battle_limit in monetization.sql). There is no daily
-- quiz cap in the schema; quizzes_used_today is reporting only.
begin;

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
  latest_payment public.rimbly_billing_payments%rowtype;
  quiz_count integer;
  quiz_week_count integer;
  battle_count integer;
  completed_battles_today integer;
  active_pro boolean;
begin
  if current_user_id is null or public.current_user_is_suspended() then
    raise exception 'An active signed-in account is required' using errcode = '42501';
  end if;

  select * into subscription
  from public.rimbly_subscriptions
  where user_id = current_user_id;

  active_pro := coalesce(
    subscription.status = 'active' and subscription.expires_at > now(),
    false
  );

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
    'plan_id', case when active_pro then subscription.plan_id else 'free' end,
    'expires_at', case when active_pro then subscription.expires_at else null end,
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
    'latest_payment_status', latest_payment.status
  );
end;
$$;

create or replace function public.enforce_rimbly_free_quiz_limit()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  utc_week_start timestamptz := date_trunc('week', now() at time zone 'UTC') at time zone 'UTC';
  quiz_count integer;
begin
  if auth.role() is distinct from 'service_role'
    and auth.uid() is distinct from new.user_id then
    raise exception 'Quiz attempts must belong to the signed-in account'
      using errcode = '42501';
  end if;
  if public.is_rimbly_pro_active(new.user_id) then
    return new;
  end if;

  perform pg_advisory_xact_lock(hashtextextended(new.user_id::text, 0));
  select count(*)::integer into quiz_count
  from (
    select attempt.id
    from public.quiz_set_attempts attempt
    where attempt.user_id = new.user_id and attempt.created_at >= utc_week_start
    union all
    select attempt.id
    from public.quiz_attempts attempt
    where attempt.user_id = new.user_id and attempt.created_at >= utc_week_start
  ) attempts;

  if quiz_count >= 5 then
    raise exception 'FREE_QUIZ_WEEKLY_LIMIT: Free accounts can submit five quizzes per UTC week. The limit resets Monday at 00:00 UTC. Upgrade to Rimbly Pro for unlimited quiz submissions.';
  end if;
  return new;
end;
$$;

create or replace function public.get_my_library_access_status()
returns jsonb
language plpgsql
stable
security definer
set search_path = pg_catalog, public
as $$
declare
  current_user_id uuid := auth.uid();
  active_pro boolean;
  active_admin boolean;
  papers_used integer;
begin
  if current_user_id is null or public.current_user_is_suspended() then
    raise exception 'An active signed-in account is required' using errcode = '42501';
  end if;

  active_pro := public.is_rimbly_pro_active(current_user_id);
  active_admin := public.has_admin_permission('papers.manage')
    or public.has_admin_permission('contributions.review');
  select count(*)::integer into papers_used
  from public.past_paper_access
  where user_id = current_user_id;

  return jsonb_build_object(
    'is_pro', active_pro,
    'is_admin', active_admin,
    'documents_used', coalesce(papers_used, 0),
    'free_document_limit', 5,
    'documents_remaining', case
      when active_pro or active_admin then null
      else greatest(0, 5 - coalesce(papers_used, 0))
    end
  );
end;
$$;

create or replace function public.request_past_paper_access(p_paper_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  current_user_id uuid := auth.uid();
  active_pro boolean;
  active_admin boolean;
  papers_used integer;
begin
  if current_user_id is null or public.current_user_is_suspended() then
    raise exception 'An active signed-in account is required' using errcode = '42501';
  end if;
  if not exists (
    select 1
    from public.papers paper
    where paper.id = p_paper_id and paper.status = 'approved'
  ) then
    raise exception 'This past paper is unavailable';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(current_user_id::text, 3));
  active_pro := public.is_rimbly_pro_active(current_user_id);
  active_admin := public.has_admin_permission('papers.manage')
    or public.has_admin_permission('contributions.review');

  if active_admin then
    select count(*)::integer into papers_used
    from public.past_paper_access
    where user_id = current_user_id;
    return jsonb_build_object(
      'allowed', true,
      'reason', 'admin',
      'is_pro', active_pro,
      'is_admin', true,
      'documents_used', coalesce(papers_used, 0),
      'free_document_limit', 5
    );
  end if;

  if exists (
    select 1
    from public.past_paper_access access
    where access.user_id = current_user_id and access.paper_id = p_paper_id
  ) then
    select count(*)::integer into papers_used
    from public.past_paper_access
    where user_id = current_user_id;
    return jsonb_build_object(
      'allowed', true,
      'reason', 'previously_unlocked',
      'is_pro', active_pro,
      'is_admin', false,
      'documents_used', papers_used,
      'free_document_limit', 5
    );
  end if;

  if active_pro then
    select count(*)::integer into papers_used
    from public.past_paper_access
    where user_id = current_user_id;
    return jsonb_build_object(
      'allowed', true,
      'reason', 'pro',
      'is_pro', true,
      'is_admin', false,
      'documents_used', coalesce(papers_used, 0),
      'free_document_limit', 5
    );
  end if;

  select count(*)::integer into papers_used
  from public.past_paper_access
  where user_id = current_user_id;

  if papers_used >= 5 then
    return jsonb_build_object(
      'allowed', false,
      'reason', 'free_limit_reached',
      'is_pro', false,
      'is_admin', false,
      'documents_used', papers_used,
      'free_document_limit', 5
    );
  end if;

  insert into public.past_paper_access (user_id, paper_id)
  values (current_user_id, p_paper_id);
  papers_used := papers_used + 1;

  return jsonb_build_object(
    'allowed', true,
    'reason', 'free_allowance',
    'is_pro', false,
    'is_admin', false,
    'documents_used', papers_used,
    'free_document_limit', 5
  );
end;
$$;

revoke all on function public.get_my_rimbly_billing_status() from public, anon;
grant execute on function public.get_my_rimbly_billing_status() to authenticated;
revoke all on function public.enforce_rimbly_free_quiz_limit() from public, anon, authenticated;
revoke all on function public.get_my_library_access_status() from public, anon;
revoke all on function public.request_past_paper_access(uuid) from public, anon;
grant execute on function public.get_my_library_access_status() to authenticated;
grant execute on function public.request_past_paper_access(uuid) to authenticated;

notify pgrst, 'reload schema';
commit;

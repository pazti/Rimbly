-- Run after quiz-battles.sql (and open-battle-invites.sql).
-- Challenge picker: presence first, not a directory of every user.
--
-- PRESENCE, not history. public.profiles gains one column, last_seen_at.
-- A column on profiles is the right home: the picker already reads the
-- profile row, so there is no new table, no new join and no new RLS
-- surface; the column is only ever exposed through the security definer
-- RPC below. The signed in app calls touch_my_presence on load and then
-- every 5 minutes while the tab is visible. The touch is throttled
-- server side to one write per minute per user, so it stays cheap.
-- No realtime channels, no websockets.
--
-- WINDOWS
--   "Active now"   last_seen_at within the last 15 minutes.
--   "Active today" last_seen_at or last activity within the last 24 hours.
-- Last activity (for the fallback and for search ordering) is the most
-- recent timestamp across the tables that record one:
--   quiz_set_attempts.created_at, quiz_attempts.created_at,
--   battle_submissions.submitted_at, battle_starts.started_at,
--   battle_challenges created/accepted/completed (challenger or challenged).
--
-- PICKER BEHAVIOUR (search_battle_opponents)
--   blank search  -> "Active now" students, freshest first. If nobody is
--                    active now, the "Active today" list instead, so the
--                    section is never a dead end. Never every user.
--   with a search -> every matching classmate, active first
--                    (now, then today, then everyone else).
-- Exclusions are unchanged: never yourself, never suspended students,
-- and only students at your own university.
--
-- search_battle_opponents changes return shape, so the old function is
-- dropped first with its exact signature, following the guard pattern
-- used in the other fixed scripts.
begin;

alter table public.profiles
  add column if not exists last_seen_at timestamptz;

create or replace function public.touch_my_presence()
returns timestamptz
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  seen_at timestamptz;
begin
  if auth.uid() is null or public.current_user_is_suspended() then
    raise exception 'An active signed-in account is required' using errcode = '42501';
  end if;
  update public.profiles profile
  set last_seen_at = now()
  where profile.id = auth.uid()
    and (profile.last_seen_at is null or profile.last_seen_at < now() - interval '1 minute')
  returning profile.last_seen_at into seen_at;
  if seen_at is null then
    select profile.last_seen_at into seen_at
    from public.profiles profile
    where profile.id = auth.uid();
  end if;
  return seen_at;
end;
$$;

revoke all on function public.touch_my_presence() from public, anon;
grant execute on function public.touch_my_presence() to authenticated;

drop function if exists public.search_battle_opponents(text);
create or replace function public.search_battle_opponents(p_search text default '')
returns table (
  user_id uuid,
  full_name text,
  university text,
  last_seen_at timestamptz,
  last_active_at timestamptz,
  presence_state text
)
language plpgsql
stable
security definer
set search_path = pg_catalog, public
as $$
declare
  player_university text;
  search_term text := left(coalesce(trim(p_search), ''), 80);
  now_cutoff timestamptz := now() - interval '15 minutes';
  today_cutoff timestamptz := now() - interval '24 hours';
  has_active_now boolean;
begin
  if auth.uid() is null or public.current_user_is_suspended() then
    raise exception 'An active signed-in account is required' using errcode = '42501';
  end if;
  select profile.university into player_university
  from public.profiles profile where profile.id = auth.uid();
  if nullif(trim(player_university), '') is null then
    raise exception 'Complete your university profile before challenging a player';
  end if;
  select exists (
    select 1
    from public.profiles profile
    where profile.id <> auth.uid()
      and lower(profile.university) = lower(player_university)
      and profile.last_seen_at >= now_cutoff
      and not public.current_user_is_suspended_for(profile.id)
  ) into has_active_now;
  return query
    with candidates as (
      select profile.id, profile.full_name, profile.university, profile.last_seen_at
      from public.profiles profile
      where profile.id <> auth.uid()
        and lower(profile.university) = lower(player_university)
        and profile.full_name ilike '%' || search_term || '%'
        and not public.current_user_is_suspended_for(profile.id)
    ),
    activity as (
      select event.user_id, max(event.happened_at) as last_active_at
      from (
        select attempt.user_id, attempt.created_at as happened_at
        from public.quiz_set_attempts attempt
        union all
        select attempt.user_id, attempt.created_at as happened_at
        from public.quiz_attempts attempt
        union all
        select submission.user_id, submission.submitted_at as happened_at
        from public.battle_submissions submission
        union all
        select battle_start.user_id, battle_start.started_at as happened_at
        from public.battle_starts battle_start
        union all
        select battle.challenger_id,
          coalesce(battle.completed_at, battle.accepted_at, battle.created_at) as happened_at
        from public.battle_challenges battle
        union all
        select battle.challenged_id,
          coalesce(battle.completed_at, battle.accepted_at, battle.created_at) as happened_at
        from public.battle_challenges battle
        where battle.challenged_id is not null
      ) event
      join candidates candidate on candidate.id = event.user_id
      group by event.user_id
    ),
    enriched as (
      select candidate.id, candidate.full_name, candidate.university,
        candidate.last_seen_at,
        activity.last_active_at,
        greatest(candidate.last_seen_at, activity.last_active_at) as last_seen_or_active_at
      from candidates candidate
      left join activity on activity.user_id = candidate.id
    )
    select enriched.id, enriched.full_name, enriched.university,
      enriched.last_seen_at,
      enriched.last_active_at,
      case
        when enriched.last_seen_at >= now_cutoff then 'now'
        when enriched.last_seen_or_active_at >= today_cutoff then 'today'
        else 'none'
      end
    from enriched
    where search_term <> ''
      or enriched.last_seen_at >= now_cutoff
      or (not has_active_now and enriched.last_seen_or_active_at >= today_cutoff)
    order by
      case
        when enriched.last_seen_at >= now_cutoff then 0
        when enriched.last_seen_or_active_at >= today_cutoff then 1
        else 2
      end,
      enriched.last_seen_at desc nulls last,
      enriched.last_active_at desc nulls last,
      enriched.full_name
    limit 25;
end;
$$;

revoke all on function public.search_battle_opponents(text) from public, anon;
grant execute on function public.search_battle_opponents(text) to authenticated;

commit;

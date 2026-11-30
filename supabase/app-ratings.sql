-- App ratings and rating prompt snoozes.
-- Run after admin-foundation.sql and admin-management.sql. This file depends
-- on public.profiles plus the admin_memberships role pattern and the
-- current_user_is_suspended guard created by those admin migrations.

begin;

create table if not exists public.app_ratings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles(id) on delete cascade,
  stars integer not null check (stars between 1 and 5),
  comment text check (comment is null or char_length(comment) <= 240),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists app_ratings_created_at_idx
  on public.app_ratings (created_at desc);

-- Snooze state lives apart from app_ratings because a student can postpone
-- the prompt before they have a rating. Keeping it separate also preserves
-- the rule that app_ratings has exactly one rating row per student.
create table if not exists public.app_rating_prompt_state (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  snoozed_until timestamptz,
  updated_at timestamptz not null default now()
);

alter table public.app_ratings enable row level security;
alter table public.app_rating_prompt_state enable row level security;

revoke all on public.app_ratings, public.app_rating_prompt_state
  from public, anon, authenticated;

create or replace function public.submit_my_rating(
  p_stars integer,
  p_comment text default null
)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  current_user_id uuid := auth.uid();
  normalized_comment text := nullif(trim(coalesce(p_comment, '')), '');
  saved public.app_ratings%rowtype;
begin
  if current_user_id is null or public.current_user_is_suspended() then
    raise exception 'Sign in with an active account to rate Rimbly' using errcode = '42501';
  end if;
  if p_stars is null or p_stars < 1 or p_stars > 5 then
    raise exception 'Choose a rating from 1 to 5 stars';
  end if;
  if normalized_comment is not null and char_length(normalized_comment) > 240 then
    raise exception 'Keep your comment to 240 characters or fewer';
  end if;

  insert into public.app_ratings (user_id, stars, comment)
  values (current_user_id, p_stars, normalized_comment)
  on conflict (user_id) do update set
    stars = excluded.stars,
    comment = excluded.comment,
    updated_at = now()
  returning * into saved;

  insert into public.app_rating_prompt_state (user_id, snoozed_until, updated_at)
  values (current_user_id, null, now())
  on conflict (user_id) do update set
    snoozed_until = null,
    updated_at = now();

  return jsonb_build_object(
    'id', saved.id,
    'user_id', saved.user_id,
    'stars', saved.stars,
    'comment', saved.comment,
    'created_at', saved.created_at,
    'updated_at', saved.updated_at
  );
end;
$$;

revoke all on function public.submit_my_rating(integer, text) from public, anon;
grant execute on function public.submit_my_rating(integer, text) to authenticated;

create or replace function public.get_my_rating_state()
returns jsonb
language plpgsql
stable
security definer
set search_path = pg_catalog, public
as $$
declare
  current_user_id uuid := auth.uid();
  rating public.app_ratings%rowtype;
  prompt public.app_rating_prompt_state%rowtype;
begin
  if current_user_id is null or public.current_user_is_suspended() then
    raise exception 'Sign in with an active account to check your rating' using errcode = '42501';
  end if;

  select * into rating
  from public.app_ratings
  where user_id = current_user_id;

  select * into prompt
  from public.app_rating_prompt_state
  where user_id = current_user_id;

  return jsonb_build_object(
    'has_rated', rating.id is not null,
    'stars', rating.stars,
    'snoozed_until', prompt.snoozed_until,
    'is_snoozed', prompt.snoozed_until is not null and prompt.snoozed_until > now()
  );
end;
$$;

revoke all on function public.get_my_rating_state() from public, anon;
grant execute on function public.get_my_rating_state() to authenticated;

create or replace function public.snooze_my_rating_prompt()
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  current_user_id uuid := auth.uid();
  saved public.app_rating_prompt_state%rowtype;
begin
  if current_user_id is null or public.current_user_is_suspended() then
    raise exception 'Sign in with an active account to postpone this prompt' using errcode = '42501';
  end if;
  if exists (select 1 from public.app_ratings where user_id = current_user_id) then
    raise exception 'You have already rated Rimbly';
  end if;

  insert into public.app_rating_prompt_state (user_id, snoozed_until, updated_at)
  values (current_user_id, now() + interval '7 days', now())
  on conflict (user_id) do update set
    snoozed_until = excluded.snoozed_until,
    updated_at = now()
  returning * into saved;

  return jsonb_build_object(
    'snoozed_until', saved.snoozed_until,
    'is_snoozed', saved.snoozed_until > now()
  );
end;
$$;

revoke all on function public.snooze_my_rating_prompt() from public, anon;
grant execute on function public.snooze_my_rating_prompt() to authenticated;

create or replace function public.admin_get_ratings_summary()
returns jsonb
language plpgsql
stable
security definer
set search_path = pg_catalog, public
as $$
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

  return (
    select jsonb_build_object(
      'average_rating', (
        select round(avg(stars)::numeric, 2)
        from public.app_ratings
      ),
      'total_count', (select count(*)::integer from public.app_ratings),
      'distribution', jsonb_build_object(
        '1', (select count(*)::integer from public.app_ratings where stars = 1),
        '2', (select count(*)::integer from public.app_ratings where stars = 2),
        '3', (select count(*)::integer from public.app_ratings where stars = 3),
        '4', (select count(*)::integer from public.app_ratings where stars = 4),
        '5', (select count(*)::integer from public.app_ratings where stars = 5)
      )
    )
  );
end;
$$;

revoke all on function public.admin_get_ratings_summary() from public, anon;
grant execute on function public.admin_get_ratings_summary() to authenticated;

create or replace function public.admin_list_ratings(
  p_limit integer default 50,
  p_offset integer default 0
)
returns jsonb
language plpgsql
stable
security definer
set search_path = pg_catalog, public
as $$
declare
  safe_limit integer := least(greatest(coalesce(p_limit, 50), 1), 100);
  safe_offset integer := greatest(coalesce(p_offset, 0), 0);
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

  return (
    select coalesce(
      jsonb_agg(
        jsonb_build_object(
          'id', rating.id,
          'user_id', rating.user_id,
          'full_name', profile.full_name,
          'university', profile.university,
          'stars', rating.stars,
          'comment', rating.comment,
          'created_at', rating.created_at,
          'updated_at', rating.updated_at
        )
        order by rating.updated_at desc, rating.created_at desc
      ),
      '[]'::jsonb
    )
    from (
      select *
      from public.app_ratings
      order by updated_at desc, created_at desc
      limit safe_limit
      offset safe_offset
    ) rating
    join public.profiles profile on profile.id = rating.user_id
  );
end;
$$;

revoke all on function public.admin_list_ratings(integer, integer) from public, anon;
grant execute on function public.admin_list_ratings(integer, integer) to authenticated;

commit;

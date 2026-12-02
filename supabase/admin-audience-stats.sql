-- Admin audience stats for the admin workspace: how many registered users
-- Rimbly has, how many new accounts arrived, and how many students were
-- active today and across the last 7 days. Activity is measured from
-- profiles.last_seen_at, which the app touches on load and every 5 minutes
-- while a signed in student has the app open (see touch_my_presence), so
-- "active" means a signed in student actually visited. Guests who browse
-- without an account are not in these numbers; Vercel Analytics counts them.
-- Day boundaries use Africa/Lagos, the audience's timezone.
begin;

create or replace function public.admin_get_audience_stats()
returns jsonb
language plpgsql
stable
security definer
set search_path = pg_catalog, public
as $$
declare
  lagos_today_start timestamptz;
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

  lagos_today_start :=
    (((now() at time zone 'Africa/Lagos')::date)::timestamp at time zone 'Africa/Lagos');

  return jsonb_build_object(
    'total_users', (
      select count(*)::integer from public.profiles
    ),
    'new_today', (
      select count(*)::integer from public.profiles
      where created_at >= lagos_today_start
    ),
    'new_7d', (
      select count(*)::integer from public.profiles
      where created_at >= lagos_today_start - interval '6 days'
    ),
    'active_today', (
      select count(*)::integer from public.profiles
      where last_seen_at >= lagos_today_start
    ),
    'active_7d', (
      select count(*)::integer from public.profiles
      where last_seen_at >= lagos_today_start - interval '6 days'
    ),
    'active_now', (
      select count(*)::integer from public.profiles
      where last_seen_at >= now() - interval '15 minutes'
    )
  );
end;
$$;

revoke all on function public.admin_get_audience_stats() from public, anon;
grant execute on function public.admin_get_audience_stats() to authenticated;

notify pgrst, 'reload schema';
commit;

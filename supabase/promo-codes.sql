-- Promo codes for Rimbly Pro. Apply after monetization.sql.
--
-- Model: a promo code carries a discount percent (1 to 100, where 100
-- means free), the plans it applies to, an optional maximum total uses,
-- an optional expiry, and an active flag. Each student can redeem a code
-- once. All discount maths happens here on the server: the client only
-- ever sends a code string and a plan id.
--
-- Paid flow: validate_promo_code shows the price, then
-- reserve_promo_redemption holds the student's redemption for 30 minutes
-- while create_rimbly_pro_checkout_with_promo (service role, called by
-- the checkout API) writes the payment row at the discounted amount and
-- links it to the reservation. activate_rimbly_pro_payment is replaced
-- below so a payment with a promo attached is checked against the
-- discounted amount recomputed from the promo row, never against a
-- client supplied figure, and the redemption is consumed on activation.
--
-- Free flow (final price zero): redeem_promo_code records the redemption
-- and activates the subscription directly, with no Flutterwave payment.
begin;

create table if not exists public.promo_codes (
  id uuid primary key default gen_random_uuid(),
  code text not null,
  discount_percent integer not null check (discount_percent between 1 and 100),
  plan_ids text[] not null,
  max_uses integer check (max_uses is null or max_uses > 0),
  expires_at timestamptz,
  is_active boolean not null default true,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint promo_codes_code_format check (code ~ '^[A-Z0-9_]{3,32}$'),
  constraint promo_codes_plan_ids_valid check (
    cardinality(plan_ids) between 1 and 3
    and plan_ids <@ array['weekly', 'monthly', 'semester']::text[]
  )
);

create unique index if not exists promo_codes_code_unique_idx
  on public.promo_codes (code);

create table if not exists public.promo_redemptions (
  id uuid primary key default gen_random_uuid(),
  promo_code_id uuid not null references public.promo_codes(id) on delete restrict,
  user_id uuid not null references auth.users(id) on delete cascade,
  plan_id text not null check (plan_id in ('weekly', 'monthly', 'semester')),
  status text not null default 'reserved'
    check (status in ('reserved', 'redeemed', 'released')),
  reserved_at timestamptz not null default now(),
  redeemed_at timestamptz,
  payment_id uuid,
  created_at timestamptz not null default now(),
  unique (promo_code_id, user_id)
);

alter table public.rimbly_billing_payments
  add column if not exists promo_code_id uuid
    references public.promo_codes(id) on delete set null,
  add column if not exists promo_redemption_id uuid
    references public.promo_redemptions(id) on delete set null,
  add column if not exists discount_kobo integer not null default 0
    check (discount_kobo >= 0);

alter table public.promo_redemptions
  drop constraint if exists promo_redemptions_payment_id_fkey;
alter table public.promo_redemptions
  add constraint promo_redemptions_payment_id_fkey
  foreign key (payment_id) references public.rimbly_billing_payments(id)
  on delete set null;

create index if not exists promo_redemptions_code_status_idx
  on public.promo_redemptions (promo_code_id, status);

alter table public.promo_codes enable row level security;
alter table public.promo_redemptions enable row level security;

revoke all on public.promo_codes from public, anon, authenticated;
revoke all on public.promo_redemptions from public, anon, authenticated;
grant all on public.promo_codes to service_role;
grant all on public.promo_redemptions to service_role;

-- Internal helpers. Only the security definer functions below call them.
create or replace function public.promo_plan_price_kobo(p_plan_id text)
returns integer
language sql
immutable
set search_path = pg_catalog, public
as $$
  select case p_plan_id
    when 'weekly' then 50000
    when 'monthly' then 250000
    when 'semester' then 800000
    else null
  end;
$$;

create or replace function public.promo_discounted_kobo(
  p_original_kobo integer,
  p_discount_percent integer
)
returns integer
language sql
immutable
set search_path = pg_catalog, public
as $$
  select p_original_kobo - (p_original_kobo * p_discount_percent) / 100;
$$;

create or replace function public.promo_plan_name(p_plan_id text)
returns text
language sql
immutable
set search_path = pg_catalog, public
as $$
  select case p_plan_id
    when 'weekly' then 'Weekly'
    when 'monthly' then 'Monthly'
    when 'semester' then 'Semester'
    else p_plan_id
  end;
$$;

revoke all on function public.promo_plan_price_kobo(text) from public, anon, authenticated;
revoke all on function public.promo_discounted_kobo(integer, integer) from public, anon, authenticated;
revoke all on function public.promo_plan_name(text) from public, anon, authenticated;

-- The single place every promo decision is made. Returns a jsonb verdict:
-- either { valid: false, reason } or { valid: true, ...amounts }.
create or replace function public.promo_code_check(
  p_code text,
  p_plan_id text,
  p_user_id uuid
)
returns jsonb
language plpgsql
stable
security definer
set search_path = pg_catalog, public
as $$
declare
  promo public.promo_codes%rowtype;
  own_redemption public.promo_redemptions%rowtype;
  normalized text := upper(trim(coalesce(p_code, '')));
  original_kobo integer := public.promo_plan_price_kobo(p_plan_id);
  final_kobo integer;
  uses_count integer;
begin
  if original_kobo is null then
    return jsonb_build_object('valid', false, 'reason', 'Choose a valid plan first.');
  end if;
  if normalized = '' then
    return jsonb_build_object('valid', false, 'reason', 'Enter a promo code.');
  end if;

  select * into promo from public.promo_codes promo_row where promo_row.code = normalized;
  if not found then
    return jsonb_build_object(
      'valid', false,
      'reason', 'This code is not recognised. Check the spelling and try again.'
    );
  end if;
  if not promo.is_active then
    return jsonb_build_object('valid', false, 'reason', 'This code is no longer active.');
  end if;
  if promo.expires_at is not null and promo.expires_at <= now() then
    return jsonb_build_object('valid', false, 'reason', 'This code has expired.');
  end if;
  if not (promo.plan_ids @> array[p_plan_id]) then
    return jsonb_build_object(
      'valid', false,
      'reason', 'This code does not apply to the '
        || public.promo_plan_name(p_plan_id) || ' plan.'
    );
  end if;

  select * into own_redemption
  from public.promo_redemptions redemption
  where redemption.promo_code_id = promo.id and redemption.user_id = p_user_id;
  if found and own_redemption.status = 'redeemed' then
    return jsonb_build_object('valid', false, 'reason', 'You have already used this code.');
  end if;

  if promo.max_uses is not null then
    select count(*)::integer into uses_count
    from public.promo_redemptions redemption
    where redemption.promo_code_id = promo.id
      and redemption.user_id <> p_user_id
      and (
        redemption.status = 'redeemed'
        or (redemption.status = 'reserved'
          and redemption.reserved_at > now() - interval '30 minutes')
      );
    if uses_count >= promo.max_uses then
      return jsonb_build_object(
        'valid', false,
        'reason', 'This code has reached its use limit.'
      );
    end if;
  end if;

  final_kobo := public.promo_discounted_kobo(original_kobo, promo.discount_percent);
  return jsonb_build_object(
    'valid', true,
    'promo_id', promo.id,
    'code', promo.code,
    'discount_percent', promo.discount_percent,
    'original_amount_kobo', original_kobo,
    'discount_kobo', original_kobo - final_kobo,
    'final_amount_kobo', final_kobo
  );
end;
$$;

revoke all on function public.promo_code_check(text, text, uuid) from public, anon, authenticated;

create or replace function public.validate_promo_code(p_code text, p_plan_id text)
returns jsonb
language plpgsql
stable
security definer
set search_path = pg_catalog, public
as $$
declare
  verdict jsonb;
begin
  if auth.uid() is null or public.current_user_is_suspended() then
    raise exception 'An active signed-in account is required' using errcode = '42501';
  end if;
  verdict := public.promo_code_check(p_code, p_plan_id, auth.uid());
  if (verdict ->> 'valid')::boolean then
    verdict := verdict - 'promo_id';
  end if;
  return verdict;
end;
$$;

revoke all on function public.validate_promo_code(text, text) from public, anon;
grant execute on function public.validate_promo_code(text, text) to authenticated;

create or replace function public.reserve_promo_redemption(p_code text, p_plan_id text)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  verdict jsonb;
  redemption_id uuid;
  normalized text := upper(trim(coalesce(p_code, '')));
begin
  if auth.uid() is null or public.current_user_is_suspended() then
    raise exception 'An active signed-in account is required' using errcode = '42501';
  end if;

  perform pg_advisory_xact_lock(hashtextextended('promo:' || normalized, 0));
  verdict := public.promo_code_check(p_code, p_plan_id, auth.uid());
  if not (verdict ->> 'valid')::boolean then
    raise exception '%', verdict ->> 'reason';
  end if;
  if (verdict ->> 'final_amount_kobo')::integer <= 0 then
    raise exception 'This code covers the full price. Activate Pro with the code instead of going to payment.';
  end if;

  insert into public.promo_redemptions (
    promo_code_id, user_id, plan_id, status, reserved_at, redeemed_at, payment_id
  )
  values (
    (verdict ->> 'promo_id')::uuid, auth.uid(), p_plan_id, 'reserved', now(), null, null
  )
  on conflict (promo_code_id, user_id) do update
    set plan_id = excluded.plan_id,
        status = 'reserved',
        reserved_at = now(),
        redeemed_at = null,
        payment_id = null
  returning id into redemption_id;

  return jsonb_build_object(
    'redemption_id', redemption_id,
    'code', verdict ->> 'code',
    'discount_percent', (verdict ->> 'discount_percent')::integer,
    'original_amount_kobo', (verdict ->> 'original_amount_kobo')::integer,
    'discount_kobo', (verdict ->> 'discount_kobo')::integer,
    'final_amount_kobo', (verdict ->> 'final_amount_kobo')::integer
  );
end;
$$;

revoke all on function public.reserve_promo_redemption(text, text) from public, anon;
grant execute on function public.reserve_promo_redemption(text, text) to authenticated;

create or replace function public.redeem_promo_code(p_code text, p_plan_id text)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  verdict jsonb;
  normalized text := upper(trim(coalesce(p_code, '')));
  period interval;
  new_expiry timestamptz;
begin
  if auth.uid() is null or public.current_user_is_suspended() then
    raise exception 'An active signed-in account is required' using errcode = '42501';
  end if;

  perform pg_advisory_xact_lock(hashtextextended('promo:' || normalized, 0));
  verdict := public.promo_code_check(p_code, p_plan_id, auth.uid());
  if not (verdict ->> 'valid')::boolean then
    raise exception '%', verdict ->> 'reason';
  end if;
  if (verdict ->> 'final_amount_kobo')::integer > 0 then
    raise exception 'This code leaves an amount to pay. Continue to payment to use it.';
  end if;

  insert into public.promo_redemptions (
    promo_code_id, user_id, plan_id, status, reserved_at, redeemed_at, payment_id
  )
  values (
    (verdict ->> 'promo_id')::uuid, auth.uid(), p_plan_id, 'redeemed', now(), now(), null
  )
  on conflict (promo_code_id, user_id) do update
    set plan_id = excluded.plan_id,
        status = 'redeemed',
        redeemed_at = now();

  period := case p_plan_id
    when 'weekly' then interval '7 days'
    when 'monthly' then interval '1 month'
    when 'semester' then interval '4 months'
  end;

  insert into public.rimbly_subscriptions (
    user_id, plan_id, status, starts_at, expires_at, provider_reference, updated_at
  )
  values (
    auth.uid(), p_plan_id, 'active', now(), now() + period,
    'promo:' || (verdict ->> 'code'), now()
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
        end + period,
        provider_reference = excluded.provider_reference,
        updated_at = now()
  returning expires_at into new_expiry;

  return jsonb_build_object(
    'activated', true,
    'plan_id', p_plan_id,
    'code', verdict ->> 'code',
    'expires_at', new_expiry
  );
end;
$$;

revoke all on function public.redeem_promo_code(text, text) from public, anon;
grant execute on function public.redeem_promo_code(text, text) to authenticated;

-- Checkout creation for a payment that carries a promo reservation.
-- Mirrors create_rimbly_pro_checkout, but the amount written to the
-- payment row is recomputed here from the promo row, and the payment is
-- linked to the reservation so activation can consume it.
create or replace function public.create_rimbly_pro_checkout_with_promo(
  p_user_id uuid,
  p_plan_id text,
  p_transaction_ref text,
  p_redemption_id uuid
)
returns integer
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  redemption public.promo_redemptions%rowtype;
  promo public.promo_codes%rowtype;
  original_kobo integer := public.promo_plan_price_kobo(p_plan_id);
  final_kobo integer;
  new_payment_id uuid;
begin
  if auth.role() is distinct from 'service_role' then
    raise exception 'Only the checkout service can create payment records'
      using errcode = '42501';
  end if;
  if p_user_id is null
    or p_transaction_ref is null
    or original_kobo is null
    or p_redemption_id is null
    or p_transaction_ref !~ '^rimbly_[a-f0-9]{32}$' then
    raise exception 'Invalid Rimbly Pro promo checkout request';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(p_user_id::text, 1));

  select * into redemption
  from public.promo_redemptions redemption_row
  where redemption_row.id = p_redemption_id
  for update;
  if not found
    or redemption.user_id <> p_user_id
    or redemption.plan_id <> p_plan_id
    or redemption.status <> 'reserved'
    or redemption.reserved_at <= now() - interval '30 minutes' then
    raise exception 'PROMO_RESERVATION_INVALID: The promo reservation is missing or has expired. Apply the code again.';
  end if;

  select * into promo
  from public.promo_codes promo_row
  where promo_row.id = redemption.promo_code_id;
  if not found or not promo.is_active
    or (promo.expires_at is not null and promo.expires_at <= now())
    or not (promo.plan_ids @> array[p_plan_id]) then
    raise exception 'PROMO_NO_LONGER_VALID: This promo code can no longer be used.';
  end if;

  final_kobo := public.promo_discounted_kobo(original_kobo, promo.discount_percent);
  if final_kobo <= 0 then
    raise exception 'PROMO_FREE_CODE: This code covers the full price and must be redeemed without payment.';
  end if;

  if exists (
    select 1
    from public.rimbly_billing_payments payment
    where payment.user_id = p_user_id
      and payment.status = 'pending'
      and payment.created_at > now() - interval '30 minutes'
  ) then
    raise exception 'RIMBLY_CHECKOUT_PENDING';
  end if;

  insert into public.rimbly_billing_payments (
    user_id, plan_id, transaction_ref, amount_kobo, status,
    promo_code_id, promo_redemption_id, discount_kobo
  )
  values (
    p_user_id, p_plan_id, p_transaction_ref, final_kobo, 'pending',
    promo.id, redemption.id, original_kobo - final_kobo
  )
  returning id into new_payment_id;

  update public.promo_redemptions
  set payment_id = new_payment_id
  where id = redemption.id;

  return final_kobo;
end;
$$;

revoke all on function public.create_rimbly_pro_checkout_with_promo(uuid, text, text, uuid)
  from public, anon, authenticated;
grant execute on function public.create_rimbly_pro_checkout_with_promo(uuid, text, text, uuid)
  to service_role;

-- Activation, replaced so promo payments are verified against the
-- discounted amount recomputed from the promo row. Behaviour for
-- payments without a promo is identical to monetization.sql.
create or replace function public.activate_rimbly_pro_payment(
  p_transaction_ref text,
  p_amount_kobo integer,
  p_currency text
)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  payment public.rimbly_billing_payments%rowtype;
  period interval;
  expected_amount integer;
  full_amount integer;
  promo_percent integer;
begin
  if auth.role() is distinct from 'service_role' then
    raise exception 'Only the verified payment service can activate subscriptions'
      using errcode = '42501';
  end if;
  if p_transaction_ref is null or p_amount_kobo is null or p_currency is distinct from 'NGN' then
    raise exception 'Rimbly Pro payments must be settled in NGN';
  end if;

  select * into payment
  from public.rimbly_billing_payments
  where transaction_ref = p_transaction_ref
  for update;
  if not found then
    raise exception 'Payment reference was not found';
  end if;
  if payment.status = 'paid' then
    return jsonb_build_object('activated', true, 'already_processed', true);
  end if;
  if payment.status <> 'pending' then
    raise exception 'This payment is no longer pending';
  end if;

  full_amount := public.promo_plan_price_kobo(payment.plan_id);
  if payment.promo_redemption_id is not null then
    select promo.discount_percent into promo_percent
    from public.promo_redemptions redemption
    join public.promo_codes promo on promo.id = redemption.promo_code_id
    where redemption.id = payment.promo_redemption_id;
    if promo_percent is null then
      raise exception 'The promo redemption for this payment was not found';
    end if;
    expected_amount := public.promo_discounted_kobo(full_amount, promo_percent);
  else
    expected_amount := full_amount;
  end if;
  if payment.amount_kobo <> expected_amount then
    raise exception 'Stored checkout amount does not match the selected plan';
  end if;
  if payment.amount_kobo <> p_amount_kobo then
    raise exception 'Verified payment amount does not match the checkout';
  end if;

  period := case payment.plan_id
    when 'weekly' then interval '7 days'
    when 'monthly' then interval '1 month'
    when 'semester' then interval '4 months'
  end;

  update public.rimbly_billing_payments
  set status = 'paid', paid_at = now()
  where id = payment.id;

  if payment.promo_redemption_id is not null then
    update public.promo_redemptions
    set status = 'redeemed', redeemed_at = now()
    where id = payment.promo_redemption_id and status = 'reserved';
  end if;

  insert into public.rimbly_subscriptions (
    user_id, plan_id, status, starts_at, expires_at, provider_reference, updated_at
  )
  values (
    payment.user_id, payment.plan_id, 'active', now(), now() + period,
    payment.transaction_ref, now()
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
      end + period,
      provider_reference = excluded.provider_reference,
      updated_at = now();

  return jsonb_build_object('activated', true, 'already_processed', false);
end;
$$;

revoke all on function public.activate_rimbly_pro_payment(text, integer, text)
  from public, anon, authenticated;
grant execute on function public.activate_rimbly_pro_payment(text, integer, text)
  to service_role;

-- Super Admin management. Every function checks the caller's role on the
-- server, following the admin_memberships pattern used by the ambassador
-- program.
create or replace function public.admin_create_promo_code(
  p_code text,
  p_discount_percent integer,
  p_plan_ids text[],
  p_max_uses integer,
  p_expires_at timestamptz
)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  normalized text := upper(trim(coalesce(p_code, '')));
  created public.promo_codes%rowtype;
begin
  if public.current_user_is_suspended() or not exists (
    select 1 from public.admin_memberships membership
    where membership.user_id = auth.uid()
      and membership.role_id = 'super_admin'
      and membership.status = 'active'
  ) then
    raise exception 'Super Admin access is required' using errcode = '42501';
  end if;
  if normalized !~ '^[A-Z0-9_]{3,32}$' then
    raise exception 'Use 3 to 32 characters: capital letters, numbers and underscores only.';
  end if;
  if p_discount_percent is null or p_discount_percent < 1 or p_discount_percent > 100 then
    raise exception 'Discount percent must be between 1 and 100.';
  end if;
  if p_plan_ids is null or cardinality(p_plan_ids) < 1
    or not (p_plan_ids <@ array['weekly', 'monthly', 'semester']::text[]) then
    raise exception 'Choose at least one valid plan for this code.';
  end if;
  if p_max_uses is not null and p_max_uses <= 0 then
    raise exception 'Maximum uses must be a positive number, or left empty for no limit.';
  end if;
  if exists (select 1 from public.promo_codes promo where promo.code = normalized) then
    raise exception 'A promo code with this code already exists.';
  end if;

  insert into public.promo_codes (
    code, discount_percent, plan_ids, max_uses, expires_at, is_active, created_by
  )
  values (
    normalized, p_discount_percent, p_plan_ids, p_max_uses, p_expires_at, true, auth.uid()
  )
  returning * into created;

  return jsonb_build_object(
    'id', created.id,
    'code', created.code,
    'discount_percent', created.discount_percent,
    'plan_ids', created.plan_ids,
    'max_uses', created.max_uses,
    'expires_at', created.expires_at,
    'is_active', created.is_active,
    'created_at', created.created_at,
    'redeemed_count', 0,
    'reserved_count', 0
  );
end;
$$;

revoke all on function public.admin_create_promo_code(text, integer, text[], integer, timestamptz)
  from public, anon;
grant execute on function public.admin_create_promo_code(text, integer, text[], integer, timestamptz)
  to authenticated;

create or replace function public.admin_list_promo_codes()
returns jsonb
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

  return (
    select coalesce(
      jsonb_agg(
        jsonb_build_object(
          'id', promo.id,
          'code', promo.code,
          'discount_percent', promo.discount_percent,
          'plan_ids', promo.plan_ids,
          'max_uses', promo.max_uses,
          'expires_at', promo.expires_at,
          'is_active', promo.is_active,
          'created_at', promo.created_at,
          'redeemed_count', (
            select count(*)::integer from public.promo_redemptions redemption
            where redemption.promo_code_id = promo.id and redemption.status = 'redeemed'
          ),
          'reserved_count', (
            select count(*)::integer from public.promo_redemptions redemption
            where redemption.promo_code_id = promo.id and redemption.status = 'reserved'
              and redemption.reserved_at > now() - interval '30 minutes'
          )
        )
        order by promo.created_at desc
      ),
      '[]'::jsonb
    )
    from public.promo_codes promo
  );
end;
$$;

revoke all on function public.admin_list_promo_codes() from public, anon;
grant execute on function public.admin_list_promo_codes() to authenticated;

create or replace function public.admin_set_promo_code_active(
  p_promo_id uuid,
  p_is_active boolean
)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  updated public.promo_codes%rowtype;
begin
  if public.current_user_is_suspended() or not exists (
    select 1 from public.admin_memberships membership
    where membership.user_id = auth.uid()
      and membership.role_id = 'super_admin'
      and membership.status = 'active'
  ) then
    raise exception 'Super Admin access is required' using errcode = '42501';
  end if;

  update public.promo_codes
  set is_active = p_is_active, updated_at = now()
  where id = p_promo_id
  returning * into updated;
  if not found then
    raise exception 'Promo code was not found';
  end if;

  return jsonb_build_object(
    'id', updated.id,
    'code', updated.code,
    'is_active', updated.is_active
  );
end;
$$;

revoke all on function public.admin_set_promo_code_active(uuid, boolean) from public, anon;
grant execute on function public.admin_set_promo_code_active(uuid, boolean) to authenticated;

notify pgrst, 'reload schema';
commit;

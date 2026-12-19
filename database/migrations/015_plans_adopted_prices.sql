-- 015_plans_adopted_prices.sql
-- PROPOSAL (written 12 Dec 2026 by John). NOT RUN. Needs Dr. Abeer's
-- approval before anyone runs it in the Supabase SQL editor.
--
-- Aligns the plans catalog with the prices Dr. Abeer adopted on
-- 5 Dec 2026 (handoff doc, "adopted prices"):
--   1. Retire greentrust_professional ($1,500 one-time "professional
--      assessment"). It is not in the adopted price list. The $1,500
--      price now belongs to the Aegis 30-day pilot, which is a different
--      offer (sold through /checkout/aegis-pilot, priced in
--      lib/payments/offers.ts).
--   2. Add labs_team_annual: Labs Team, $60 per user per year, minimum
--      10 users, under the existing labs_membership product.
--   3. Add two optional columns so a per-user price cannot be mistaken
--      for a flat price: pricing_unit ('flat' | 'per_user') and
--      min_quantity. Every existing row keeps 'flat' / null, so nothing
--      that reads plans today changes meaning.
--
-- State of production when this was written (read-only check, 12 Dec):
--   6 plans, all active: labs_free 0, labs_premium_monthly 9,
--   labs_premium_annual 79, greentrust_free_assessment 0,
--   greentrust_professional 1500 (one_time), greentrust_sme_annual 6000.
--   0 subscriptions, 0 order_items and 0 plan_entitlements point at any
--   plan. No app code reads the plans table (checkout writes order_items
--   without a plan_id), so this change has no effect on the live site.
--
-- Why retire instead of delete: subscriptions.plan_id is ON DELETE
-- RESTRICT and order_items.plan_id is ON DELETE SET NULL; keeping the
-- row (is_active = false) preserves history if it is ever referenced.
--
-- Idempotent: safe to run twice. Runs in one transaction.

begin;

-- 1. Per-user pricing columns (additive, backward compatible).
alter table plans
  add column if not exists pricing_unit text not null default 'flat';

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.plans'::regclass
      and conname = 'plans_pricing_unit_check'
  ) then
    alter table plans
      add constraint plans_pricing_unit_check
      check (pricing_unit in ('flat', 'per_user'));
  end if;
end;
$$;

alter table plans
  add column if not exists min_quantity int;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.plans'::regclass
      and conname = 'plans_min_quantity_check'
  ) then
    alter table plans
      add constraint plans_min_quantity_check
      check (min_quantity is null or min_quantity >= 1);
  end if;
end;
$$;

comment on column plans.pricing_unit is
  'flat = price_amount is the whole price; per_user = price_amount is per user (seat) per billing_interval.';
comment on column plans.min_quantity is
  'Minimum number of users (seats) for a per_user plan; null = no minimum.';

-- 2. Retire the old professional assessment plan.
update plans
set is_active = false
where key = 'greentrust_professional'
  and is_active = true;

-- 3. Labs Team: $60 per user per year, minimum 10 users.
insert into plans (product_id, key, billing_interval, price_amount, currency,
                   is_active, pricing_unit, min_quantity)
select p.id, 'labs_team_annual', 'annual', 60, 'USD', true, 'per_user', 10
from products p
where p.key = 'labs_membership'
on conflict (key) do nothing;

-- 4. Labs Team unlocks the same premium content as Labs Premium.
insert into plan_entitlements (plan_id, entitlement_id, limit_value)
select pl.id, e.id, null
from plans pl
join entitlements e on e.key = 'labs_premium_content'
where pl.key = 'labs_team_annual'
on conflict (plan_id, entitlement_id) do nothing;

commit;

-- ---------------------------------------------------------------------
-- Check after running (expected: 7 rows; greentrust_professional
-- inactive; labs_team_annual active, 60, per_user, min 10, with the
-- labs_premium_content entitlement):
--
-- select pl.key, pl.billing_interval, pl.price_amount, pl.is_active,
--        pl.pricing_unit, pl.min_quantity,
--        string_agg(e.key, ', ') as entitlements
-- from plans pl
-- left join plan_entitlements pe on pe.plan_id = pl.id
-- left join entitlements e on e.id = pe.entitlement_id
-- group by pl.id order by pl.key;
--
-- Undo (only if needed, before any subscription uses labs_team_annual):
--
-- begin;
-- delete from plan_entitlements where plan_id = (select id from plans where key = 'labs_team_annual');
-- delete from plans where key = 'labs_team_annual';
-- update plans set is_active = true where key = 'greentrust_professional';
-- alter table plans drop constraint if exists plans_min_quantity_check;
-- alter table plans drop constraint if exists plans_pricing_unit_check;
-- alter table plans drop column if exists min_quantity;
-- alter table plans drop column if exists pricing_unit;
-- commit;

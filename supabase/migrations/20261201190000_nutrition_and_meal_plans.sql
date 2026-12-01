-- Nutrition tracking and reusable meal plans (Dec 1, 2026).
-- Already applied to the live database by hand on Dec 1; recorded here so the
-- repo matches live. Idempotent: safe to re-run.

-- ---------- Nutrition tracking ----------
-- Additive, nullable macro/provenance/portion columns on both logged meals
-- and reusable templates. Nullable because a provider or a manual entry may
-- not supply every nutrient — an unknown value stays null, it is never
-- invented. Historical calorie-only rows keep their values and simply have
-- null macros/source (legacy, unknown provenance), per the nutrition-data
-- model in ARCHITECTURE-AND-REMEDIATION-PLAN.md section 4.
alter table public.meals add column if not exists protein_g numeric;
alter table public.meals add column if not exists carbs_g numeric;
alter table public.meals add column if not exists fat_g numeric;
alter table public.meals add column if not exists fiber_g numeric;
alter table public.meals add column if not exists sugar_g numeric;
alter table public.meals add column if not exists sodium_mg numeric;
alter table public.meals add column if not exists source text;
alter table public.meals add column if not exists source_id text;
alter table public.meals add column if not exists serving_qty numeric;
alter table public.meals add column if not exists serving_unit text;

alter table public.meal_templates add column if not exists protein_g numeric;
alter table public.meal_templates add column if not exists carbs_g numeric;
alter table public.meal_templates add column if not exists fat_g numeric;
alter table public.meal_templates add column if not exists fiber_g numeric;
alter table public.meal_templates add column if not exists sugar_g numeric;
alter table public.meal_templates add column if not exists sodium_mg numeric;
alter table public.meal_templates add column if not exists source text;
alter table public.meal_templates add column if not exists source_id text;
alter table public.meal_templates add column if not exists serving_qty numeric;
alter table public.meal_templates add column if not exists serving_unit text;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'meals_protein_check') then
    alter table public.meals add constraint meals_protein_check check (protein_g is null or protein_g >= 0);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'meals_carbs_check') then
    alter table public.meals add constraint meals_carbs_check check (carbs_g is null or carbs_g >= 0);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'meals_fat_check') then
    alter table public.meals add constraint meals_fat_check check (fat_g is null or fat_g >= 0);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'meals_fiber_check') then
    alter table public.meals add constraint meals_fiber_check check (fiber_g is null or fiber_g >= 0);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'meals_sugar_check') then
    alter table public.meals add constraint meals_sugar_check check (sugar_g is null or sugar_g >= 0);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'meals_sodium_check') then
    alter table public.meals add constraint meals_sodium_check check (sodium_mg is null or sodium_mg >= 0);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'meals_source_check') then
    alter table public.meals add constraint meals_source_check check (source is null or source in ('usda', 'off', 'local', 'manual'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'meals_serving_qty_check') then
    alter table public.meals add constraint meals_serving_qty_check check (serving_qty is null or serving_qty > 0);
  end if;

  if not exists (select 1 from pg_constraint where conname = 'meal_templates_protein_check') then
    alter table public.meal_templates add constraint meal_templates_protein_check check (protein_g is null or protein_g >= 0);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'meal_templates_carbs_check') then
    alter table public.meal_templates add constraint meal_templates_carbs_check check (carbs_g is null or carbs_g >= 0);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'meal_templates_fat_check') then
    alter table public.meal_templates add constraint meal_templates_fat_check check (fat_g is null or fat_g >= 0);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'meal_templates_fiber_check') then
    alter table public.meal_templates add constraint meal_templates_fiber_check check (fiber_g is null or fiber_g >= 0);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'meal_templates_sugar_check') then
    alter table public.meal_templates add constraint meal_templates_sugar_check check (sugar_g is null or sugar_g >= 0);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'meal_templates_sodium_check') then
    alter table public.meal_templates add constraint meal_templates_sodium_check check (sodium_mg is null or sodium_mg >= 0);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'meal_templates_source_check') then
    alter table public.meal_templates add constraint meal_templates_source_check check (source is null or source in ('usda', 'off', 'local', 'manual'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'meal_templates_serving_qty_check') then
    alter table public.meal_templates add constraint meal_templates_serving_qty_check check (serving_qty is null or serving_qty > 0);
  end if;
end $$;

-- ---------- Reusable meal plans ----------
-- Ordering for items within a saved plan, same pattern as meal_schedule.position.
alter table public.meal_plan_items add column if not exists position integer not null default 0;

-- Atomic, user-scoped "apply a saved plan to a date": copies each
-- template's current values into a new dated meals row (a snapshot — later
-- edits to the template do not change meals already applied). This is a
-- SECURITY INVOKER function (the default — note there is no "security
-- definer" below), so it runs as the calling authenticated user and every
-- statement inside it is still subject to RLS exactly as if the client ran
-- it directly. The explicit ownership check just turns "plan not found or
-- not yours" into a clear error instead of a silent zero-row no-op.
-- Ordinary user actions must call this RPC rather than using a service-role
-- client, per ARCHITECTURE-AND-REMEDIATION-PLAN.md section 5.
create or replace function public.apply_meal_plan(p_plan_id uuid, p_target_date date)
returns integer
language plpgsql
as $$
declare
  v_inserted integer;
begin
  if p_target_date is null then
    raise exception 'A target date is required.';
  end if;

  if not exists (
    select 1 from public.meal_plans where id = p_plan_id and user_id = auth.uid()
  ) then
    raise exception 'Plan not found.';
  end if;

  insert into public.meals (
    user_id, date, type, name, calories,
    protein_g, carbs_g, fat_g, fiber_g, sugar_g, sodium_mg,
    source, source_id, serving_qty, serving_unit
  )
  select
    auth.uid(), p_target_date, t.type, t.name, t.calories,
    t.protein_g, t.carbs_g, t.fat_g, t.fiber_g, t.sugar_g, t.sodium_mg,
    t.source, t.source_id, t.serving_qty, t.serving_unit
  from public.meal_plan_items i
  join public.meal_templates t on t.id = i.template_id and t.user_id = auth.uid()
  where i.plan_id = p_plan_id
  order by i.position;

  get diagnostics v_inserted = row_count;
  return v_inserted;
end;
$$;

revoke all on function public.apply_meal_plan(uuid, date) from public;
grant execute on function public.apply_meal_plan(uuid, date) to authenticated;


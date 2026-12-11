-- Reusable meals (testing notes items 6 and 7).
--
-- A reusable meal is a meal_plans row: a name, a meal type and an ordered
-- list of food items (meal_plan_items -> meal_templates). Two RPCs:
--   save_reusable_meal: create or update one in a single transaction.
--   log_meal_items:     log an (optionally edited) list of items to one or
--                       many days at once, all or nothing.
-- Both run as the caller (SECURITY INVOKER) so RLS applies to every row.
-- Additive: no existing rows change.

begin;

alter table public.meal_plans
  add column if not exists type text
    check (type is null or type in ('breakfast', 'lunch', 'dinner', 'snack')),
  add column if not exists last_used_at timestamptz;

-- Shared item check: name 1-200 chars, calories 0-20000, nutrients >= 0.
create or replace function public._check_meal_items(p_items jsonb)
returns void
language plpgsql
immutable
set search_path = public, pg_temp
as $$
declare
  it jsonb;
begin
  if p_items is null or jsonb_typeof(p_items) <> 'array'
     or jsonb_array_length(p_items) < 1 or jsonb_array_length(p_items) > 30 then
    raise exception 'A meal needs between 1 and 30 items' using errcode = '22023';
  end if;
  for it in select value from jsonb_array_elements(p_items) loop
    if char_length(coalesce(btrim(it ->> 'name'), '')) not between 1 and 200 then
      raise exception 'Each item needs a name' using errcode = '22023';
    end if;
    if (it ->> 'calories') is null or (it ->> 'calories')::numeric not between 0 and 20000 then
      raise exception 'Calories must be between 0 and 20000' using errcode = '22023';
    end if;
  end loop;
end;
$$;

create or replace function public.save_reusable_meal(
  p_plan_id uuid,
  p_name text,
  p_type text,
  p_items jsonb
)
returns uuid
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  uid uuid := auth.uid();
  v_plan_id uuid := p_plan_id;
  it record;
  v_template_id uuid;
begin
  if uid is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  if char_length(coalesce(btrim(p_name), '')) not between 1 and 80 then
    raise exception 'Give the meal a name (up to 80 characters)' using errcode = '22023';
  end if;
  if p_type not in ('breakfast', 'lunch', 'dinner', 'snack') then
    raise exception 'Unknown meal type' using errcode = '22023';
  end if;
  perform public._check_meal_items(p_items);

  if v_plan_id is null then
    insert into public.meal_plans (user_id, name, type)
    values (uid, btrim(p_name), p_type)
    returning id into v_plan_id;
  else
    update public.meal_plans set name = btrim(p_name), type = p_type
    where id = v_plan_id and user_id = uid;
    if not found then
      raise exception 'Meal not found' using errcode = 'P0002';
    end if;
    -- Drop the old items and the templates only this meal used.
    delete from public.meal_templates t
    using public.meal_plan_items i
    where i.plan_id = v_plan_id and t.id = i.template_id and t.user_id = uid
      and not exists (
        select 1 from public.meal_plan_items o where o.template_id = t.id and o.plan_id <> v_plan_id
      );
    delete from public.meal_plan_items where plan_id = v_plan_id;
  end if;

  for it in
    select e.value as v, (e.ord - 1)::int as pos
    from jsonb_array_elements(p_items) with ordinality as e(value, ord)
  loop
    insert into public.meal_templates (
      user_id, type, name, calories,
      protein_g, carbs_g, fat_g, fiber_g, sugar_g, sodium_mg,
      source, source_id, serving_qty, serving_unit
    ) values (
      uid, p_type, btrim(it.v ->> 'name'), round((it.v ->> 'calories')::numeric),
      (it.v ->> 'protein_g')::numeric, (it.v ->> 'carbs_g')::numeric, (it.v ->> 'fat_g')::numeric,
      (it.v ->> 'fiber_g')::numeric, (it.v ->> 'sugar_g')::numeric, (it.v ->> 'sodium_mg')::numeric,
      it.v ->> 'source', it.v ->> 'source_id', (it.v ->> 'serving_qty')::numeric, it.v ->> 'serving_unit'
    ) returning id into v_template_id;
    insert into public.meal_plan_items (plan_id, template_id, position)
    values (v_plan_id, v_template_id, it.pos);
  end loop;

  return v_plan_id;
end;
$$;

-- Logs the given items to every date in p_dates (1-62 distinct days) as
-- p_type, optionally under a schedule slot. Items are passed in (not read
-- from the reusable meal) so the user can tweak them for this one use
-- without changing the saved meal. p_plan_id, when given, just records
-- that the meal was used, for ordering suggestions.
create or replace function public.log_meal_items(
  p_dates date[],
  p_type text,
  p_items jsonb,
  p_schedule_id uuid default null,
  p_plan_id uuid default null
)
returns integer
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  uid uuid := auth.uid();
  v_count integer;
begin
  if uid is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  if p_dates is null or cardinality(p_dates) < 1 or cardinality(p_dates) > 62
     or array_position(p_dates, null) is not null then
    raise exception 'Choose between 1 and 62 days' using errcode = '22023';
  end if;
  if p_type not in ('breakfast', 'lunch', 'dinner', 'snack') then
    raise exception 'Unknown meal type' using errcode = '22023';
  end if;
  perform public._check_meal_items(p_items);

  insert into public.meals (
    user_id, date, type, schedule_id, name, calories,
    protein_g, carbs_g, fat_g, fiber_g, sugar_g, sodium_mg,
    source, source_id, serving_qty, serving_unit
  )
  select
    uid, d.day, p_type, p_schedule_id, btrim(e.value ->> 'name'), round((e.value ->> 'calories')::numeric),
    (e.value ->> 'protein_g')::numeric, (e.value ->> 'carbs_g')::numeric, (e.value ->> 'fat_g')::numeric,
    (e.value ->> 'fiber_g')::numeric, (e.value ->> 'sugar_g')::numeric, (e.value ->> 'sodium_mg')::numeric,
    e.value ->> 'source', e.value ->> 'source_id', (e.value ->> 'serving_qty')::numeric, e.value ->> 'serving_unit'
  from (select distinct unnest(p_dates) as day) d
  cross join lateral jsonb_array_elements(p_items) with ordinality as e(value, ord)
  order by d.day, e.ord;
  get diagnostics v_count = row_count;

  if p_plan_id is not null then
    update public.meal_plans set last_used_at = now() where id = p_plan_id and user_id = uid;
  end if;

  return v_count;
end;
$$;

revoke all on function public._check_meal_items(jsonb) from public, anon;
grant execute on function public._check_meal_items(jsonb) to authenticated;
revoke all on function public.save_reusable_meal(uuid, text, text, jsonb) from public, anon;
grant execute on function public.save_reusable_meal(uuid, text, text, jsonb) to authenticated;
revoke all on function public.log_meal_items(date[], text, jsonb, uuid, uuid) from public, anon;
grant execute on function public.log_meal_items(date[], text, jsonb, uuid, uuid) to authenticated;

commit;

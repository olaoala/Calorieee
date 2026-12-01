-- Saving the meal schedule used to delete every slot and then insert the new
-- list in a separate request. If the insert failed, the schedule was lost.
-- This function does both in one transaction. SECURITY INVOKER: row-level
-- security still applies, and it only ever touches the caller's own rows.

create or replace function public.replace_meal_schedule(items jsonb)
returns setof public.meal_schedule
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  if items is null or jsonb_typeof(items) <> 'array' or jsonb_array_length(items) > 20 then
    raise exception 'A schedule must be a list of at most 20 slots' using errcode = '22023';
  end if;

  delete from public.meal_schedule where user_id = uid;

  return query
    insert into public.meal_schedule (user_id, position, type, label)
    select uid, (e.ord - 1)::int, e.value ->> 'type', e.value ->> 'label'
    from jsonb_array_elements(items) with ordinality as e(value, ord)
    returning *;
end;
$$;

revoke all on function public.replace_meal_schedule(jsonb) from public, anon;
grant execute on function public.replace_meal_schedule(jsonb) to authenticated;

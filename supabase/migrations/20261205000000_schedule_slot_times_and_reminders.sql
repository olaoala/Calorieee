-- Meal schedule slots get an optional time and a "remind me" switch, and a
-- slot with both creates/updates its own reminder. Saving keeps slot IDs
-- (the old replace_meal_schedule re-created every slot, which un-linked
-- logged meals via ON DELETE SET NULL). Additive: no existing rows change.

begin;

-- 1. Slot time (HH:MM, 24h) and reminder switch
alter table public.meal_schedule
  add column if not exists "time" text
    check ("time" is null or "time" ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  add column if not exists remind boolean not null default false;

-- 2. A reminder can belong to one schedule slot; deleting the slot deletes it
alter table public.reminders
  add column if not exists schedule_id uuid references public.meal_schedule(id) on delete cascade;
create unique index if not exists reminders_schedule_id_key
  on public.reminders (schedule_id) where schedule_id is not null;

-- A reminder may only point at the caller's own slot (same pattern as meals)
drop policy if exists "reminders: owner read/write" on public.reminders;
create policy "reminders: owner read/write" on public.reminders
  for all using (auth.uid() = user_id) with check (
    auth.uid() = user_id
    and (
      schedule_id is null
      or exists (select 1 from public.meal_schedule s where s.id = schedule_id and s.user_id = auth.uid())
    )
  );

-- 3. Save the whole schedule in one transaction, keeping IDs.
-- items: [{ "id"?: uuid, "type": text, "label": text, "time"?: "HH:MM", "remind"?: bool }, ...]
create or replace function public.save_meal_schedule(items jsonb)
returns setof public.meal_schedule
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  uid uuid := auth.uid();
  item record;
  item_id uuid;
begin
  if uid is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  if items is null or jsonb_typeof(items) <> 'array' or jsonb_array_length(items) > 20 then
    raise exception 'A schedule must be a list of at most 20 slots' using errcode = '22023';
  end if;

  -- Remove slots that are no longer in the list (their reminders go with them).
  delete from public.meal_schedule s
  where s.user_id = uid
    and s.id not in (
      select (e ->> 'id')::uuid
      from jsonb_array_elements(items) e
      where e ->> 'id' ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    );

  -- Move kept slots out of the way so new positions never collide.
  update public.meal_schedule set position = position + 1000 where user_id = uid;

  for item in
    select e.value as v, (e.ord - 1)::int as pos
    from jsonb_array_elements(items) with ordinality as e(value, ord)
  loop
    item_id := null;
    if item.v ->> 'id' ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
      update public.meal_schedule
      set position = item.pos,
          type = item.v ->> 'type',
          label = item.v ->> 'label',
          "time" = nullif(item.v ->> 'time', ''),
          remind = coalesce((item.v ->> 'remind')::boolean, false)
      where id = (item.v ->> 'id')::uuid and user_id = uid
      returning id into item_id;
    end if;
    if item_id is null then
      insert into public.meal_schedule (user_id, position, type, label, "time", remind)
      values (uid, item.pos, item.v ->> 'type', item.v ->> 'label',
              nullif(item.v ->> 'time', ''), coalesce((item.v ->> 'remind')::boolean, false));
    end if;
  end loop;

  -- Keep slot reminders in step: drop those whose slot no longer wants one...
  delete from public.reminders r
  where r.user_id = uid
    and r.schedule_id is not null
    and not exists (
      select 1 from public.meal_schedule s
      where s.id = r.schedule_id and s.remind and s."time" is not null
    );

  -- ...and create or update the rest. A changed time can fire again today.
  insert into public.reminders (user_id, "time", label, enabled, schedule_id)
  select uid, s."time", 'Time to log ' || s.label, true, s.id
  from public.meal_schedule s
  where s.user_id = uid and s.remind and s."time" is not null
  on conflict (schedule_id) where schedule_id is not null do update
    set "time" = excluded."time",
        label = excluded.label,
        last_sent_date = case when public.reminders."time" <> excluded."time"
                              then null else public.reminders.last_sent_date end;

  return query
    select * from public.meal_schedule where user_id = uid order by position;
end;
$$;

revoke all on function public.save_meal_schedule(jsonb) from public, anon;
grant execute on function public.save_meal_schedule(jsonb) to authenticated;

commit;

-- Private devotional records for authenticated users.
-- Run once in Supabase SQL Editor before deploying the application update.
-- This is additive: existing Bible, meditation, translation, and auth tables are unchanged.
begin;

create table public.qt_user_records (
  user_id uuid not null references auth.users(id) on delete cascade,
  record_key text not null,
  payload jsonb,
  revision bigint not null default 1 check (revision > 0),
  updated_at timestamptz not null default now(),
  primary key (user_id, record_key),
  constraint qt_user_records_key_check check (
    record_key ~ '^(note|completion):[0-9]{4}-[0-9]{2}-[0-9]{2}$'
    or (record_key like 'underline:%' and char_length(record_key) between 12 and 240)
  ),
  -- SQL NULL is a tombstone: a later guest import must not resurrect a deleted record.
  constraint qt_user_records_payload_check check (
    payload is null or (
      jsonb_typeof(payload) = 'object'
      and octet_length(payload::text) <= 262144
      and case
        when record_key like 'note:%' then
          coalesce(jsonb_typeof(payload->'verseNote') = 'string'
            and jsonb_typeof(payload->'actionNote') = 'string'
            and jsonb_typeof(payload->'prayerNote') = 'string', false)
        when record_key like 'completion:%' then
          coalesce(jsonb_typeof(payload->'completedAt') = 'string'
            and payload->>'source' in ('manual', 'note'), false)
        when record_key like 'underline:%' then
          coalesce(payload->>'color' = 'gold'
            and jsonb_typeof(payload->'updatedAt') = 'string', false)
        else false
      end
    )
  )
);

-- Server-controlled revision for optimistic note concurrency checks.
create function public.qt_user_records_stamp()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' then
    if new.user_id is distinct from old.user_id
       or new.record_key is distinct from old.record_key then
      raise exception 'Record identity cannot change';
    end if;
    new.revision := old.revision + 1;
  else
    new.revision := 1;
  end if;
  new.updated_at := clock_timestamp();
  return new;
end;
$$;

create trigger qt_user_records_stamp_trigger
before insert or update on public.qt_user_records
for each row execute function public.qt_user_records_stamp();

alter table public.qt_user_records enable row level security;

revoke all on table public.qt_user_records from public, anon, authenticated;
grant select, insert, update on table public.qt_user_records to authenticated;

create policy qt_user_records_select_own
on public.qt_user_records for select to authenticated
using ((select auth.uid()) = user_id);

create policy qt_user_records_insert_own
on public.qt_user_records for insert to authenticated
with check ((select auth.uid()) = user_id);

create policy qt_user_records_update_own
on public.qt_user_records for update to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

-- No client DELETE permission. Clearing a record writes a NULL payload.
-- This protects the user's intentional removals from legacy-device imports.
commit;

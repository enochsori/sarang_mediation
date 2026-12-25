-- Additive migration: run in Supabase SQL Editor once before the app update.
-- No changes to qt_user_records, meditations, or auth users.
begin;

create table public.qt_notification_settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  reminder_minute integer not null default 420 check (reminder_minute between 0 and 1435 and reminder_minute % 5 = 0),
  skip_completed boolean not null default true,
  last_test_at timestamptz,
  updated_at timestamptz not null default now()
);

create table public.qt_push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.qt_notification_settings(user_id) on delete cascade,
  endpoint text not null unique check (char_length(endpoint) between 20 and 2048),
  p256dh text not null check (p256dh ~ '^[A-Za-z0-9_-]{87}$'),
  auth text not null check (auth ~ '^[A-Za-z0-9_-]{22}$'),
  device_label text not null check (char_length(device_label) between 1 and 80),
  language text not null check (language in ('ko','en','fr')),
  next_send_at timestamptz not null,
  last_attempted_date date,
  created_at timestamptz not null default now()
);

create index qt_push_due_idx on public.qt_push_subscriptions(next_send_at);
create index qt_push_user_idx on public.qt_push_subscriptions(user_id);

-- Secrets in an endpoint/keys never need to be exposed to a browser via PostgREST.
-- Only the authenticated Next.js API (service role, verified user) accesses these tables.
alter table public.qt_notification_settings enable row level security;
alter table public.qt_push_subscriptions enable row level security;
revoke all on public.qt_notification_settings, public.qt_push_subscriptions from public, anon, authenticated;
grant select, insert, update, delete on public.qt_notification_settings, public.qt_push_subscriptions to service_role;

create function public.qt_next_push_at(p_minute integer, p_now timestamptz, p_last_day date default null)
returns timestamptz language plpgsql stable security invoker set search_path = '' as $$
declare
  local_day date := (p_now at time zone 'America/Toronto')::date;
  target_day date := greatest(local_day, coalesce(p_last_day + 1, local_day));
  candidate timestamptz;
begin
  candidate := (target_day::timestamp + make_interval(mins => p_minute)) at time zone 'America/Toronto';
  if candidate <= p_now then
    candidate := ((target_day + 1)::timestamp + make_interval(mins => p_minute)) at time zone 'America/Toronto';
  end if;
  return candidate;
end;
$$;

create function public.qt_save_push_settings(p_user uuid, p_minute integer, p_skip boolean)
returns void language plpgsql security invoker set search_path = '' as $$
declare
  old_minute integer;
  stamp timestamptz := now();
begin
  perform pg_advisory_xact_lock(hashtextextended(p_user::text, 0));
  select reminder_minute into old_minute from public.qt_notification_settings where user_id = p_user;
  insert into public.qt_notification_settings(user_id, reminder_minute, skip_completed)
    values(p_user, p_minute, p_skip)
  on conflict(user_id) do update set reminder_minute = excluded.reminder_minute,
    skip_completed = excluded.skip_completed, updated_at = stamp;
  if old_minute is distinct from p_minute then
    update public.qt_push_subscriptions
    set next_send_at = public.qt_next_push_at(p_minute, stamp, last_attempted_date)
    where user_id = p_user;
  end if;
end;
$$;

-- Registration is explicit and limited to eight devices per account.
-- On a shared device, transfer an already-existing subscription only if its
-- secret keys match. Do not silently move subscriptions during a status check.
create function public.qt_register_push(
  p_user uuid, p_endpoint text, p_p256dh text, p_auth text, p_label text, p_language text
)
returns uuid language plpgsql security invoker set search_path = '' as $$
declare
  existing public.qt_push_subscriptions%rowtype;
  minute_of_day integer;
  result_id uuid;
begin
  perform pg_advisory_xact_lock(hashtextextended(p_user::text, 0));
  insert into public.qt_notification_settings(user_id) values(p_user) on conflict do nothing;
  select reminder_minute into minute_of_day from public.qt_notification_settings where user_id = p_user;
  select * into existing from public.qt_push_subscriptions where endpoint = p_endpoint for update;
  if existing.id is not null and existing.user_id <> p_user
     and (existing.p256dh <> p_p256dh or existing.auth <> p_auth) then
    raise exception 'subscription_conflict';
  end if;
  if (existing.id is null or existing.user_id <> p_user) and
     (select count(*) from public.qt_push_subscriptions where user_id = p_user) >= 8 then
    raise exception 'device_limit';
  end if;
  insert into public.qt_push_subscriptions(user_id, endpoint, p256dh, auth, device_label, language, next_send_at)
    values(p_user, p_endpoint, p_p256dh, p_auth, p_label, p_language,
      public.qt_next_push_at(minute_of_day, now(), null))
  on conflict(endpoint) do update set
    user_id = excluded.user_id,
    p256dh = excluded.p256dh, auth = excluded.auth,
    device_label = excluded.device_label, language = excluded.language,
    next_send_at = case when qt_push_subscriptions.user_id = excluded.user_id
      then qt_push_subscriptions.next_send_at else excluded.next_send_at end,
    last_attempted_date = case when qt_push_subscriptions.user_id = excluded.user_id
      then qt_push_subscriptions.last_attempted_date else null end
  where qt_push_subscriptions.user_id = excluded.user_id
     or (qt_push_subscriptions.p256dh = excluded.p256dh and qt_push_subscriptions.auth = excluded.auth)
  returning id into result_id;
  if result_id is null then raise exception 'subscription_conflict'; end if;
  return result_id;
end;
$$;

-- Claim one test per minute per account, regardless of the number of devices.
create function public.qt_claim_test_push(p_user uuid, p_id uuid)
returns setof public.qt_push_subscriptions language plpgsql security invoker set search_path = '' as $$
begin
  if not exists (select 1 from public.qt_push_subscriptions where user_id = p_user and id = p_id) then
    return;
  end if;
  update public.qt_notification_settings set last_test_at = now()
    where user_id = p_user and (last_test_at is null or last_test_at <= now() - interval '1 minute');
  if not found then return; end if;
  return query select * from public.qt_push_subscriptions where user_id = p_user and id = p_id;
end;
$$;

-- One atomic indexed batch. Advance before network I/O to prevent duplicate
-- daily attempts if jobs overlap. Stale (>30 min) jobs are skipped, not replayed.
-- Only return subscriptions which still need today's meditation reminder.
create function public.qt_claim_due_pushes(p_limit integer default 200)
returns table(id uuid, user_id uuid, endpoint text, p256dh text, auth text, language text, due_date date)
language sql volatile security invoker set search_path = '' as $$
  with due as materialized (
    select s.id, s.next_send_at as old_due, s.last_attempted_date as old_attempt,
      n.reminder_minute, n.skip_completed,
      (s.next_send_at at time zone 'America/Toronto')::date as local_due
    from public.qt_push_subscriptions s
    join public.qt_notification_settings n on n.user_id = s.user_id
    where s.next_send_at <= now()
    order by s.next_send_at, s.id
    limit greatest(1, least(coalesce(p_limit, 200), 200))
    for update of s skip locked
  ), advanced as (
    update public.qt_push_subscriptions s
    set next_send_at = public.qt_next_push_at(d.reminder_minute, now(), d.local_due),
        last_attempted_date = greatest(s.last_attempted_date, d.local_due)
    from due d where s.id = d.id
    returning s.id, s.user_id, s.endpoint, s.p256dh, s.auth, s.language,
      d.local_due, d.old_due, d.old_attempt, d.skip_completed
  )
  select a.id, a.user_id, a.endpoint, a.p256dh, a.auth, a.language, a.local_due
  from advanced a
  where a.local_due = (now() at time zone 'America/Toronto')::date
    and a.old_attempt is distinct from a.local_due
    and a.old_due >= now() - interval '30 minutes'
    and (
      not a.skip_completed or not exists (
        select 1 from public.qt_user_records r
        where r.user_id = a.user_id
          and r.record_key = 'completion:' || a.local_due::text
          and r.payload is not null
      )
    )
$$;

revoke execute on function public.qt_next_push_at(integer,timestamptz,date),
  public.qt_save_push_settings(uuid,integer,boolean),
  public.qt_register_push(uuid,text,text,text,text,text),
  public.qt_claim_test_push(uuid,uuid),
  public.qt_claim_due_pushes(integer) from public, anon, authenticated;
grant execute on function public.qt_next_push_at(integer,timestamptz,date),
  public.qt_save_push_settings(uuid,integer,boolean),
  public.qt_register_push(uuid,text,text,text,text,text),
  public.qt_claim_test_push(uuid,uuid),
  public.qt_claim_due_pushes(integer) to service_role;
commit;

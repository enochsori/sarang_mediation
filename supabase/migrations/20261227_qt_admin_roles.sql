-- Apply in Supabase SQL Editor before deploying the matching application update.
-- Existing users, QT records, RLS policies and notification tables are unchanged.
begin;

create schema qt_private;
revoke all on schema qt_private from public, anon, authenticated;

create table qt_private.qt_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  granted_at timestamptz not null default now()
);
alter table qt_private.qt_admins enable row level security;
revoke all on table qt_private.qt_admins from public, anon, authenticated;

-- Only a verified database operator can insert/delete role assignments.
-- Never trust user-editable auth metadata for authorization.
create function public.qt_is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from qt_private.qt_admins a
    where a.user_id = (select auth.uid())
  );
$$;

revoke all on function public.qt_is_admin() from public, anon, authenticated;
grant execute on function public.qt_is_admin() to authenticated;

create index qt_user_records_completion_idx
on public.qt_user_records (record_key, user_id)
where record_key like 'completion:%' and payload is not null;

-- Return only account identity and recorded completion counts, never note/underline
-- content, password hashes, auth tokens, subscription endpoints or raw record payloads.
-- A single JSON result avoids PostgREST's row-limit truncating the congregation list.
create function public.qt_admin_participation(p_month date)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_today date := (now() at time zone 'America/Toronto')::date;
  v_end date;
  v_report jsonb;
begin
  if not public.qt_is_admin() then
    raise exception 'Administrator access required' using errcode = '42501';
  end if;

  if p_month is null or p_month <> date_trunc('month', p_month)::date
     or p_month < date '2000-01-01'
     or p_month > date_trunc('month', v_today)::date then
    raise exception 'Invalid report month' using errcode = '22023';
  end if;
  v_end := least((p_month + interval '1 month - 1 day')::date, v_today);

  with accounts as (
    select u.id, u.email,
      coalesce(nullif(left(btrim(u.raw_user_meta_data->>'full_name'), 120), ''), '') as name,
      u.email_confirmed_at is not null as confirmed
    from auth.users u
    where u.email is not null
  ),
  -- A completion must refer to an actual QT date. Do not cast unchecked user keys
  -- to dates. Ignore tombstones and any future records.
  completions as (
    select r.user_id, m.day
    from public.qt_user_records r
    join accounts a on a.id = r.user_id
    join (
      select distinct publish_date::date as day
      from public.meditations
      where publish_date::date <= v_today
    ) m on r.record_key = 'completion:' || to_char(m.day, 'YYYY-MM-DD')
    where r.record_key like 'completion:%'
      and r.payload is not null
      and r.record_key <= 'completion:' || to_char(v_today, 'YYYY-MM-DD')
  ),
  counts as (
    select c.user_id,
      count(*)::integer as total_days,
      count(*) filter (where c.day between p_month and v_end)::integer as month_days,
      max(c.day) as last_completed,
      bool_or(c.day = v_today) as completed_today
    from completions c
    group by c.user_id
  ),
  members as (
    select a.id, a.name, a.email, a.confirmed,
      coalesce(c.total_days, 0) as total_days,
      coalesce(c.month_days, 0) as month_days,
      c.last_completed,
      coalesce(c.completed_today, false) as completed_today
    from accounts a
    left join counts c on c.user_id = a.id
  ),
  daily as (
    select d.day::date as day, count(c.user_id)::integer as completed
    from generate_series(p_month::timestamp, v_end::timestamp, interval '1 day') d(day)
    left join completions c on c.day = d.day::date
    group by d.day
  )
  select jsonb_build_object(
    'today', v_today,
    'month', p_month,
    'registered', (select count(*) from members),
    'confirmed', (select count(*) from members where confirmed),
    'today_completed', (select count(*) from members where completed_today),
    'month_participants', (select count(*) from members where month_days > 0),
    'members', coalesce(
      (select jsonb_agg(to_jsonb(m) order by lower(m.name), lower(m.email), m.id) from members m),
      '[]'::jsonb
    ),
    'daily', coalesce(
      (select jsonb_agg(to_jsonb(d) order by d.day) from daily d),
      '[]'::jsonb
    )
  ) into v_report;
  return v_report;
end;
$$;

revoke all on function public.qt_admin_participation(date) from public, anon, authenticated;
grant execute on function public.qt_admin_participation(date) to authenticated;

commit;

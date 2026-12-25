-- Run ONLY after production deployment and a successful Test notification.
-- In Supabase Vault create a secret named qt_push_cron_secret whose value
-- matches QT_PUSH_CRON_SECRET in production Vercel. Never paste a key in cron SQL.
create extension if not exists pg_cron;
create extension if not exists pg_net;

-- Use the same job name on subsequent runs (pg_cron replaces its schedule).
-- Each five-minute tick does an indexed existence check. No HTTP call when
-- there is nothing to send. Clean up this job's history after 7 days.
select cron.schedule('sarang-qt-push', '*/5 * * * *', $job$
  select net.http_post(
    url := 'https://qt.sarangchurch.ca/api/internal/qt-push',
    headers := jsonb_build_object('Content-Type', 'application/json',
      'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'qt_push_cron_secret' limit 1)),
    body := '{}'::jsonb,
    timeout_milliseconds := 55000
  )
  where exists (select 1 from public.qt_push_subscriptions where next_send_at <= now())
    and exists (select 1 from vault.decrypted_secrets where name = 'qt_push_cron_secret');
$job$);

select cron.schedule('sarang-qt-push-history-cleanup', '17 4 * * *', $job$
  delete from cron.job_run_details
  where end_time < now() - interval '7 days'
    and jobid in (select jobid from cron.job where jobname in ('sarang-qt-push','sarang-qt-push-history-cleanup'));
$job$);

-- To stop automatic reminders:
-- select cron.unschedule('sarang-qt-push');
-- select cron.unschedule('sarang-qt-push-history-cleanup');

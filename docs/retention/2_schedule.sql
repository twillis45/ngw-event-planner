-- 2 — Schedule the nightly purges with pg_cron. Run once pg_cron is enabled
-- (Database → Extensions → pg_cron) and 039 is applied. Safe to re-run: each
-- job is unscheduled if it exists, then scheduled again. Jobs run as the
-- user who schedules them (postgres in the SQL editor); nothing is granted to
-- anon or authenticated.
--
-- EVERY purge_* function in supabase/migrations must have a job here
-- (backend/tests/test_purge_schedule.py fails otherwise). Guest photos are
-- purged by the Render cron ngw-guest-photo-purge instead: SQL cannot delete
-- Storage files.
do $$
begin
  if not exists (select 1 from pg_extension where extname = 'pg_cron') then
    raise exception 'pg_cron is not enabled: Database → Extensions → pg_cron, then run this again';
  end if;
  if position('0[1-9]|1[0-2]' in (select prosrc from pg_proc
        where oid = to_regprocedure('public.purge_old_rsvp_submissions(integer)'))) = 0 then
    raise exception 'apply migration 039 first: the RSVP purge would fail on a bad event date';
  end if;
  if exists (select 1 from cron.job where jobname = 'purge-rsvps') then
    perform cron.unschedule('purge-rsvps');
  end if;
  if exists (select 1 from cron.job where jobname = 'purge-guest-activity') then
    perform cron.unschedule('purge-guest-activity');
  end if;
  perform cron.schedule('purge-rsvps', '0 4 * * *',
    $cron$ select public.purge_old_rsvp_submissions(90); $cron$);
  perform cron.schedule('purge-guest-activity', '15 4 * * *',
    $cron$ select public.purge_old_guest_activity(90); $cron$);
end $$;

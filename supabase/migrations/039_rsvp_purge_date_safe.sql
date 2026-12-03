-- 039 — The RSVP purge survives an event with a bad date (12/3/2026)
--
-- THE BUG
--   009's purge_old_rsvp_submissions() reads the event's date with
--   `nullif(e.data->>'date','')::timestamptz`. events.data is whatever the
--   client saved, so a date like 'Saturday' or '2026-02-30' makes that cast
--   throw, and the whole purge fails: ONE such event and no reply is ever
--   deleted. Production had no scheduler yet (pg_cron off, 12/2), so it had
--   not bitten; scheduling the purge would have failed every night.
--
-- THE FIX
--   The same rule 024 uses for guest activity: the date is used only when it
--   starts YYYY-MM-DD with a real month and day number, and is built by date
--   arithmetic, so even '2026-02-30' cannot throw (it reads as March 2). Any
--   other date, or no event row, falls back to the reply's submitted_at, as
--   009 already did for a missing event.
--
--   Unchanged: the 90-day default, the 'date' field (the privacy page says
--   "90 days after the event's date"), the return value (rows deleted).
--
-- PRIVILEGES (019, restated so this file is safe on its own)
--   SECURITY DEFINER with the fixed search_path; no browser role may run it;
--   service_role may (the pg_cron job runs as postgres and needs no grant).
--
-- Safe to re-apply.

create or replace function public.purge_old_rsvp_submissions(older_than_days int default 90)
returns int language plpgsql security definer
set search_path = pg_catalog, public, pg_temp
as $$
declare
  removed int;
begin
  with doomed as (
    select s.id
    from public.rsvp_submissions s
    left join public.events e on e.id = s.event_id
    cross join lateral (select nullif(e.data->>'date', '') as d) ev
    where coalesce(
            case when ev.d ~ '^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])'
                 then ((left(ev.d, 7) || '-01')::date + (substr(ev.d, 9, 2)::int - 1))::timestamptz end,
            s.submitted_at
          ) < now() - make_interval(days => older_than_days)
  )
  delete from public.rsvp_submissions s using doomed d
  where s.id = d.id;
  get diagnostics removed = row_count;
  return removed;
end;
$$;
revoke all on function public.purge_old_rsvp_submissions(integer) from public, anon, authenticated;
grant execute on function public.purge_old_rsvp_submissions(integer) to service_role;

-- 1 — READ-ONLY. How many rows each purge would delete right now.
-- Run AFTER 039 and BEFORE scheduling. Same rules as the functions (009 as
-- fixed by 039; 024), with the same date guard, so a bad event date cannot
-- make this throw. Changes nothing.
with
dates as (
  select e.id,
         case when d.v ~ '^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])'
              then ((left(d.v, 7) || '-01')::date + (substr(d.v, 9, 2)::int - 1))::timestamptz end as day,
         case when l.v ~ '^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])'
              then ((left(l.v, 7) || '-01')::date + (substr(l.v, 9, 2)::int - 1))::timestamptz end as last_day
  from public.events e
  cross join lateral (select nullif(e.data->>'date', '') as v) d
  cross join lateral (select coalesce(nullif(e.data->>'endDate', ''), nullif(e.data->>'date', '')) as v) l
),
cutoff as (select now() - make_interval(days => 90) as t)
select 'rsvp_submissions (purge-rsvps)' as would_delete,
       (select count(*) from public.rsvp_submissions s left join dates x on x.id = s.event_id, cutoff
         where coalesce(x.day, s.submitted_at) < cutoff.t) as rows
union all
select 'guest_threads, with their messages (purge-guest-activity)',
       (select count(*) from public.guest_threads t left join dates x on x.id = t.event_id, cutoff
         where coalesce(x.last_day, greatest(t.created_at, t.last_guest_at, t.last_host_at)) < cutoff.t)
union all
select 'guest_messages in those threads (cascade)',
       (select count(*) from public.guest_messages m join public.guest_threads t on t.id = m.thread_id
          left join dates x on x.id = t.event_id, cutoff
         where coalesce(x.last_day, greatest(t.created_at, t.last_guest_at, t.last_host_at)) < cutoff.t)
union all
select 'invite_opens (purge-guest-activity)',
       (select count(*) from public.invite_opens o left join dates x on x.id = o.event_id, cutoff
         where coalesce(x.last_day, o.last_opened_at) < cutoff.t)
union all
select 'invite_open_days (purge-guest-activity)',
       (select count(*) from public.invite_open_days od left join dates x on x.id = od.event_id, cutoff
         where coalesce(x.last_day, od.day::timestamptz) < cutoff.t)
union all
select 'invite_open_devices older than yesterday (purge-guest-activity)',
       (select count(*) from public.invite_open_devices where day < current_date - 1);

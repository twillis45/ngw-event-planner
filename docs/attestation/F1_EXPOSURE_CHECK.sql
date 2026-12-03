-- ─── F1 EXPOSURE CHECK — was a deleted event's id ever re-created? ──────────
-- Stage 9 W4(a), 12/2/2026. READ-ONLY: one SELECT, safe to paste into the
-- Supabase SQL editor on production. Changes nothing.
--
-- THE QUESTION
--   Before 029 (security self-test F1, 11/17), anyone could insert an event
--   with a deleted event's id and inherit the old guests' RSVPs and the paid
--   pass. If that happened, the RE-CREATED event row is newer than the rows
--   it inherited: an RSVP or a pass dated before the event row itself.
--
-- WHAT "CREATED" MEANS HERE
--   public.events.created_at (001: `timestamptz not null default now()`). The
--   app never sends it (src/lib/api/events.js writes id, studio_id and data
--   only), so for every row the app wrote it is the database's insert time.
--   An upsert that updates an existing row keeps the original created_at.
--   rsvp_submissions.submitted_at and event_passes.purchased_at are also
--   database defaults (now()), so all three come from the same clock.
--
-- WHY IT CANNOT BE EXACT (caveats, in order of weight)
--   1. events.created_at is writable by a signed-in browser: no column grant
--      restricts it (002's policies check studio_id only). Someone deliberately
--      re-creating an id could also back-date created_at and hide from this.
--      The check catches the naive case, not a careful one.
--   2. An id re-created and then deleted again leaves no event row: its
--      replies and passes show up as orphans, not here. Row 4 counts those.
--   3. RSVP edits: submitted_at is the first submission (updated_at moves on
--      edits), so an edit after re-creation does not hide an older reply.
--   4. The window is the work order's: events created 11/17–12/2 (US
--      Eastern). Row 2 repeats the test with no window, because the hole was
--      open from the start until 029, not only after 11/17.
--
-- EXPECTED: rows 1, 2 and 3 read 0. Row 4 is context, not a failure: orphans
-- are normal (an event deleted before 029 left its RSVPs behind until the
-- purge reaches them).
with
win as (
  select timestamptz '2026-11-17 00:00 America/New_York' as lo,
         timestamptz '2026-12-03 00:00 America/New_York' as hi
),
older_rsvp as (
  select e.id, e.created_at, min(s.submitted_at) as first_child
    from public.events e
    join public.rsvp_submissions s on s.event_id = e.id
   group by e.id, e.created_at
  having min(s.submitted_at) < e.created_at
),
older_pass as (
  select e.id, e.created_at, min(p.purchased_at) as first_child
    from public.events e
    join public.event_passes p on p.event_id = e.id
   group by e.id, e.created_at
  having min(p.purchased_at) < e.created_at
),
suspects as (
  select id, created_at, first_child, 'rsvp_submissions' as via from older_rsvp
  union all
  select id, created_at, first_child, 'event_passes' from older_pass
)
select 1 as row, 'events created 11/17-12/2 (Eastern) holding an RSVP or pass older than the event row' as what,
       count(distinct s.id) as n, '0' as expected,
       coalesce(string_agg(distinct s.id || ' (' || s.via || ')', ', '), '') as ids
  from suspects s, win
 where s.created_at >= win.lo and s.created_at < win.hi
union all
select 2, 'the same, any creation date (the hole was open until 029)',
       count(distinct id), '0', coalesce(string_agg(distinct id || ' (' || via || ')', ', '), '')
  from suspects
union all
select 3, 'live events whose id is on the retired list (029 says this cannot happen)',
       count(*), '0', coalesce(string_agg(e.id, ', '), '')
  from public.events e
 where exists (select 1 from public.retired_event_ids r where r.id = e.id)
union all
select 4, 'context: RSVPs and passes whose event row is gone (orphans, not a failure)',
       (select count(*) from public.rsvp_submissions s where not exists (select 1 from public.events e where e.id = s.event_id))
     + (select count(*) from public.event_passes p where not exists (select 1 from public.events e where e.id = p.event_id)),
       'any', ''
order by 1;

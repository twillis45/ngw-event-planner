-- 3 — One-time catch-up: run each purge now instead of waiting for 04:00 UTC.
-- DELETES what 1_preview_counts.sql counted (replies, guest questions and their
-- messages, invite opens and day counts 90 days past their event; device codes
-- older than yesterday). Run 1 first and check the numbers. Returns the rows
-- deleted: rsvps = the rsvp_submissions count; guest_activity = threads +
-- invite_opens + invite_open_days (messages and device codes are not counted).
select public.purge_old_rsvp_submissions(90) as rsvps_deleted,
       public.purge_old_guest_activity(90)   as guest_activity_deleted;

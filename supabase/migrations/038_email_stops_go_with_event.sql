-- 038 — An event's email stops go with the event (owner approval 12/2/2026)
--
-- THE GAP (attorney packet 2026-12, mismatch #8)
--   email_stops (031) keeps one row per (event, address) for every address the
--   message route has emailed: the address, the event id and the stop token.
--   Nothing deleted those rows: not deleting the event, not deleting the
--   account. The event was gone; the guests' addresses were not.
--
-- THE RULE
--   When an event row goes, its email_stops rows go in the same transaction.
--   An AFTER DELETE trigger on public.events does it, like 028 does for guest
--   questions and opens. It covers every way an event row goes: the host's
--   delete from the browser (hostv2 deletes straight from the browser, so no
--   server route sees it), account deletion (cleanup_deleted_account deletes
--   the account's solo studios, and their events cascade), and anything the
--   service role deletes.
--
-- WHY THE STOP GUARANTEE HOLDS
--   A stop says "don't email this address about THIS event". Only a live event
--   can be emailed about: the message route refuses an event with no
--   public.events row ("Save this event to your account before emailing from
--   it"), and 029 makes a deleted id unusable for any new event. So a row is
--   removed only when nothing can ever email for its event again. Rows for
--   live events are never touched, stopped or not.
--
-- NOT CHANGED: the host's own account stops
--   app/host_email.py keeps each host's stop for plan reminders and for offers
--   and news in this same table, under the keys 'account/reminders' and
--   'account/promotions'. Those are per-address stops that span every event,
--   not rows about one event. Neither the trigger nor the cleanup below touches
--   any key starting 'account/'. The trigger checks this too, because
--   public.events.id is any string a client sends: without the check, a
--   signed-in user could create an event named 'account/promotions', delete
--   it, and erase every host's "stop offers and news". What happens to a
--   deleted account's own stops is an owner decision; nothing here decides it.
--
-- PRIVILEGES
--   Unchanged from 031: RLS on, no policy, every grant revoked from public,
--   anon and authenticated (restated below so this file is safe on its own).
--   The trigger function is SECURITY DEFINER with the fixed search_path every
--   definer here uses, and revoked from public, anon and authenticated: it
--   runs only as the trigger.
--
-- ONE-TIME CLEANUP
--   Rows left by events deleted before today are removed below: a row whose
--   key is not an account key and has no public.events row. Every such row was
--   written for an event that existed (the route checks first), and an event
--   id cannot change (029), so a missing row means a deleted event.
--
-- Safe to re-apply. Requires 031.

alter table public.email_stops enable row level security;
revoke all on public.email_stops from public, anon, authenticated;

create or replace function public.events_drop_email_stops()
returns trigger language plpgsql security definer
set search_path = pg_catalog, public, pg_temp
as $$
begin
  if old.id like 'account/%' then
    return old;                       -- never an account stop (see above)
  end if;
  delete from public.email_stops where event_id = old.id;
  return old;
end;
$$;
revoke all on function public.events_drop_email_stops() from public, anon, authenticated;

drop trigger if exists events_drop_email_stops on public.events;
create trigger events_drop_email_stops after delete on public.events
  for each row execute function public.events_drop_email_stops();

-- One-time: stops left behind by events deleted before today.
delete from public.email_stops s
  where s.event_id not like 'account/%'
    and not exists (select 1 from public.events e where e.id = s.event_id);

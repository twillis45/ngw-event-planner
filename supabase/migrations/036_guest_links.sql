-- ─── Per-guest reply links (owner, 11/29/2026: "Per-guest link") ────────────
-- Canonical, integration-watched migration (see this folder's README).
--
-- WHY: every guest of an event shares one invite link (?rsvp=<code>), so a reply
-- is matched to the host's list by the name the guest TYPES. A typo ("Rosa
-- Lnae") makes a second row, and nothing stops one guest answering as another.
-- An emailed invite now carries a link of its own (?rsvp=<code>&g=<token>):
-- the page greets her by name, and her reply lands on HER row by its id.
--
-- guest_links: one random token per (event, guest), minted when the host's app
-- emails that guest the invite, and reused on every resend. The token is the
-- credential; the guest id is the host's own row id (event.data.guests[].id).
-- rsvp_submissions.guest_id: the row a linked reply belongs to. NULL for a reply
-- through the shared link, which keeps working exactly as before.
--
-- SECURITY: same posture as 024: RLS on, NO anon or authenticated policy. Only
-- the FastAPI service role (which bypasses RLS) reads or writes it. A token
-- resolves only within the event its invite code names (backend guest_links.py).

create table if not exists public.guest_links (
  event_id    text not null,
  guest_id    text not null check (char_length(guest_id) between 1 and 120),
  token       text not null unique check (char_length(token) >= 22),
  created_at  timestamptz not null default now(),
  primary key (event_id, guest_id)
);

alter table public.guest_links enable row level security;
revoke all on public.guest_links from anon, authenticated;

alter table public.rsvp_submissions
  add column if not exists guest_id text;

comment on column public.rsvp_submissions.guest_id is
  'The host''s guest row a per-guest link reply belongs to (guest_links). NULL for a reply through the shared invite link.';

-- DROPPED WITH THE EVENT (as 028 does for guest activity): deleting an event
-- deletes its guests' links. A SECURITY DEFINER trigger, since the browser role
-- that deletes the event has no privilege on guest_links; nobody can call it.
create or replace function public.events_drop_guest_links()
returns trigger language plpgsql security definer
set search_path = pg_catalog, public, pg_temp
as $$
begin
  delete from public.guest_links where event_id = old.id;
  return old;
end;
$$;
revoke all on function public.events_drop_guest_links() from public, anon, authenticated;

drop trigger if exists events_drop_guest_links on public.events;
create trigger events_drop_guest_links after delete on public.events
  for each row execute function public.events_drop_guest_links();

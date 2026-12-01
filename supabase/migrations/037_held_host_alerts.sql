-- 037 — A reply the alert cap held back survives a restart
--
-- Owner decisions 12/1/2026 ("add the table now"). The host gets at most one
-- reply alert per event an hour (a quarter hour on the event day). A reply that
-- arrives inside that window is HELD, and the next alert names it; when no
-- later reply comes, one catch-up alert goes out when the window ends
-- (backend/app/host_alerts.py). Until this table, the held lines lived only in
-- the server's memory, so a restart or a deploy inside a window lost them.
--
-- One row per (event, kind of answer, person): a second answer from the same
-- person replaces the line and keeps its place (held_at is the first arrival).
-- The alert that sends them DELETES them in the same statement it reads them
-- with (delete ... returning), so two server processes (a deploy's old and new
-- instance) can never both send the same line.
--
-- `line` is what the alert prints, "Bo Reed replied No": a name the guest
-- typed and the kind of answer, never an answer's body (no notes, diets,
-- phone numbers or question text). `who_key` is that name lowercased. No
-- address is stored. Rows go when the alert is sent, when the host turns
-- alerts off, or when the event is deleted (the trigger below).
--
-- Only the server reads or writes it (service role); no browser role can.
-- Safe to re-apply. Until it exists the server keeps held lines in memory, as
-- before this migration, and logs that 037 is missing.

create table if not exists public.held_host_alerts (
  event_id text        not null,
  kind     text        not null check (kind in ('rsvp', 'question', 'vendor')),
  who_key  text        not null,
  line     text        not null check (char_length(line) <= 200),
  held_at  timestamptz not null default now(),
  primary key (event_id, kind, who_key)
);
create index if not exists idx_held_host_alerts_held_at on public.held_host_alerts (held_at);

alter table public.held_host_alerts enable row level security;
revoke all on public.held_host_alerts from public, anon, authenticated;

-- Deleting an event takes its held lines with it (no FK: some events never
-- reach Postgres, the same reason 009 and 036 carry none).
create or replace function public.held_host_alerts_drop_for_event()
returns trigger language plpgsql security definer
set search_path = pg_catalog, public, pg_temp
as $$
begin
  delete from public.held_host_alerts where event_id = old.id;
  return old;
end $$;
revoke all on function public.held_host_alerts_drop_for_event() from public, anon, authenticated;

drop trigger if exists held_host_alerts_drop_for_event on public.events;
create trigger held_host_alerts_drop_for_event
  after delete on public.events
  for each row execute function public.held_host_alerts_drop_for_event();

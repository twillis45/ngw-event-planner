-- ─── NGW Event Boss — Receipt photos (owner request 12/8/2026) ───────────────
-- Canonical, integration-watched migration (see this folder's README). A SHARED
-- table (read and written only by the FastAPI service). The owner runs it; nothing
-- here has been applied to a live database.
--
-- WHY THIS EXISTS
--   A host can keep the photo of a shopping receipt with the receipt. The photo
--   is a re-encoded JPEG of about 1600 px on its long side (no EXIF, no GPS: the
--   server builds a new image from the pixels, guest_photos.clean_photo). The
--   receipt record in the plan (events.data.foodReceipts[].photo) carries only the
--   file's PATH; this table is the server's record of which files exist and
--   which plan each belongs to, so a file can be checked against its plan before
--   it is signed, and found again when it must go.
--
-- WHO CAN READ A PHOTO
--   Exactly who can already read that plan's data: members of the plan's own
--   studio and a claimed per-event co-host (rsvp._assert_event_studio_read, the
--   one check). There is no separate "money" permission today: a claimed co-host
--   reads and edits the whole plan, receipts included (026). The server checks
--   that rule on every upload, signature and delete; a client never reads the
--   file directly.
--
-- STORAGE. Files live in the existing private `guest-photos` bucket under
--   receipts/{event_id}/{id}.jpg. That bucket has NO policy on storage.objects
--   (025): anon and authenticated can neither list, read, write nor delete its
--   files. Only the server's service role touches them, and a client sees a photo
--   only through a signed URL the server mints for five minutes. No new bucket,
--   no new storage policy.
--
-- THE TABLE has no foreign key to events, as guest_photos (025): when the plan
--   is deleted from the browser the row stays until the nightly sweep removes the
--   file, then the row; every route resolves the plan first, so until then the
--   file is unreachable.
--
-- RETENTION AND DELETION OF FILES. SQL cannot delete a Storage file (account.py's
--   rule: never delete storage metadata with SQL). receipt_photos_due_for_purge()
--   NAMES the photos that are due; the server (receipt_photos.purge_receipt_photos,
--   run nightly by backend/scripts/purge_guest_photos.py) removes their files and
--   then their rows. A photo is due when
--     · its plan is gone (at once), or
--     · no receipt in its plan names it any more (the receipt was deleted, or the
--       photo was removed from it) and it is older than the grace below. The grace
--       is there because plans sync from the browser after the upload: a file
--       must not be swept in the hours before its receipt has reached the server.
--   Account deletion removes the files in account.py before the Auth delete.

create table if not exists public.receipt_photos (
  id            uuid primary key,                      -- minted by the server; also names the file
  event_id      text not null,                         -- the plan it belongs to; checked on every call
  storage_path  text not null unique,                  -- object name in the guest-photos bucket
  byte_size     int  not null check (byte_size > 0),
  created_by    uuid null,                             -- the signed-in user who added it
  created_at    timestamptz not null default now()
);

create index if not exists receipt_photos_event on public.receipt_photos (event_id);

-- Same posture as 025: RLS on, NO anon or authenticated policy.
alter table public.receipt_photos enable row level security;
revoke all on table public.receipt_photos from anon, authenticated;

create or replace function public.receipt_photos_due_for_purge(grace_hours int default 48)
returns table (id uuid, storage_path text)
language sql stable security definer
set search_path = pg_catalog, public, pg_temp
as $$
  select p.id, p.storage_path
  from public.receipt_photos p
  left join public.events e on e.id = p.event_id
  where e.id is null
     or (
       p.created_at < now() - make_interval(hours => grace_hours)
       and not exists (
         select 1
         from jsonb_array_elements(
                case when jsonb_typeof(e.data->'foodReceipts') = 'array' then e.data->'foodReceipts' else '[]'::jsonb end
              ) r
         where r->>'photo' = p.storage_path
       )
     )
  order by p.created_at
$$;
revoke all on function public.receipt_photos_due_for_purge(integer) from public, anon, authenticated;

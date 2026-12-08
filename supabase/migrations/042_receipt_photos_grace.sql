-- 042 receipt photos: a 7-day sweep grace, and never sweep a plan that is still being written.
--
-- 041 has already been run, so it is NOT edited; this replaces only the function it
-- created. Two changes to when a photo is due for the nightly sweep:
--   1. The grace default goes from 48 hours to 168 (7 days). The host can Undo a
--      receipt delete, and a phone that was offline syncs its plan late; a file must
--      outlive both. 7 days is an implementer's choice, not an owner decision.
--   2. A photo is skipped while its plan row was updated within the grace. A plan
--      that is still being written may be about to name the photo.
-- Unchanged: a photo whose plan is gone is due at once.
-- Trade-off (accepted): an unreferenced photo on a plan that is edited every few
-- days is swept only once that plan has been quiet for the grace.
--
-- Same posture as 041: SECURITY DEFINER, pinned search_path, no browser role may call it.

create or replace function public.receipt_photos_due_for_purge(grace_hours int default 168)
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
       and e.updated_at < now() - make_interval(hours => grace_hours)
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

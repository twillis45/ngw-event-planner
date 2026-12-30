-- STEP 1 of docs/security/DELETE_A_HOST.md. Reads only. Run in the Supabase SQL
-- editor. Replace person@example.com (once, below) with the host's address.
-- Keep the result until the job is done: after step 3 the plans are gone and
-- these file names cannot be worked out again.
with me as (select id from auth.users where lower(email) = lower('person@example.com')),
solo as (   -- studios that are theirs alone: these are deleted with them
  select s.id from public.studios s, me
   where (s.created_by = me.id or exists (select 1 from public.studio_members m where m.studio_id = s.id and m.user_id = me.id))
     and not exists (select 1 from public.studio_members m where m.studio_id = s.id and m.user_id <> me.id)),
plans as (select e.id from public.events e where e.studio_id in (select id from solo))
select 'account' as what, id::text as value from me
union all select 'studio (deleted with them)', id::text from solo
union all select 'plan (deleted with them)', id from plans
union all select 'STOP: shared studio, make another member its owner first', m.studio_id::text
  from public.studio_members m, me
 where m.user_id = me.id and m.role = 'owner'
   and exists (select 1 from public.studio_members o where o.studio_id = m.studio_id and o.user_id <> me.id)
   and not exists (select 1 from public.studio_members o where o.studio_id = m.studio_id and o.user_id <> me.id and o.role = 'owner')
union all select 'file to remove: ' || o.bucket_id, o.name
  from storage.objects o, me where o.owner = me.id or o.owner_id = me.id::text
union all select 'file to remove: guest-photos', p.storage_path from public.guest_photos p where p.event_id in (select id from plans)
union all select 'file to remove: guest-photos', regexp_replace(p.storage_path, '\.jpg$', '.t.jpg') from public.guest_photos p where p.event_id in (select id from plans)
union all select 'file to remove: guest-photos', r.storage_path from public.receipt_photos r where r.event_id in (select id from plans)
union all select 'file to remove if it exists: guest-photos', 'host-photos/' || id::text || '.jpg' from solo;

# Deleting a host's data

For a host who asks us to delete their data (privacy page, section 6).
Rehearsed on made-up data by `backend/tests/test_delete_a_host_on_postgres.py`.
Never run against a real account as a test.

## Try the app first

If they can sign in, the app's own "delete account" does everything below except
step 4. Ask them to use it, then run step 4.

## By hand

0. **Check who is asking.** The request must come from the account's own email
   address, or be confirmed by a reply from it. Note the date you received it.
1. **Find.** Run query A below and keep the result. A `STOP` row means they own a studio other people use: make
   another member its owner first, or agree with them what happens to it. A
   `STOP` file is one they added to someone else's plan: that plan's host keeps
   it unless you agree otherwise, and step 3 refuses while they still own it.
2. **Remove the files.** In Supabase, Storage, delete each `file to remove` row
   from the bucket it names. Never delete from `storage.objects` with SQL: the
   file stays and only its record goes.
3. **Delete the account.** Supabase, Authentication, Users, their row, Delete
   user. The database removes their studio, plans, guest replies, messages,
   links and photo records with it. If it refuses with
   `storage_transfer_required`, a file from step 2 is left; with
   `ownership_transfer_required`, see the `STOP` row.
4. **Sweep and check.** Run query B below.
   No rows is the pass. A row naming another host's plan is that host's own
   guest or vendor entry: ask them, or tell the requester whom to ask.
5. **Outside the database.** Search their address in Resend (sent email log) and
   in the support mailbox, and delete what we are not required to keep. Sentry
   and PostHog are not sent email addresses; if one turns up, delete it there.
6. **Reply** with the date, what was removed, and what is kept and why.

## Query A: find (step 1)

```sql
-- Reads only. Run in the Supabase SQL editor. Replace person@example.com
-- (once, below) with the host's address.
-- Keep the result until the job is done: after step 3 the plans are gone and
-- these file names cannot be worked out again.
with me as (select id from auth.users where lower(email) = lower('person@example.com')),
solo as (   -- studios that are theirs alone: these are deleted with them
  select s.id from public.studios s, me
   where (s.created_by = me.id or exists (select 1 from public.studio_members m where m.studio_id = s.id and m.user_id = me.id))
     and not exists (select 1 from public.studio_members m where m.studio_id = s.id and m.user_id <> me.id)),
-- Plans recorded only in event_owners, where that table exists (as the app's own delete does).
owned as (select unnest(xpath('/table/row/event_id/text()', query_to_xml(
  case when to_regclass('public.event_owners') is null then 'select null::text as event_id where false'
  else format('select eo.event_id from public.event_owners eo
                where (eo.studio_id::text = any(%L::text[]) or (eo.owner_id = %L and eo.studio_id is null))
                  and not exists (select 1 from public.events e where e.id = eo.event_id and not (e.studio_id::text = any(%L::text[])))',
              (select coalesce(array_agg(id::text), '{}') from solo), (select id::text from me),
              (select coalesce(array_agg(id::text), '{}') from solo)) end,
  false, false, '')))::text as id),
plans as (select e.id from public.events e where e.studio_id in (select id from solo) union select id from owned)
select 'account' as what, id::text as value from me
union all select 'studio (deleted with them)', id::text from solo
union all select 'plan (deleted with them)', id from plans
union all select 'STOP: shared studio, make another member its owner first', m.studio_id::text
  from public.studio_members m, me
 where m.user_id = me.id and m.role = 'owner'
   and exists (select 1 from public.studio_members o where o.studio_id = m.studio_id and o.user_id <> me.id)
   and not exists (select 1 from public.studio_members o where o.studio_id = m.studio_id and o.user_id <> me.id and o.role = 'owner')
-- Every file on their plans, whoever uploaded it, and every file they uploaded.
union all select case when o.bucket_id = 'event-files' and split_part(o.name, '/', 2) in (select id from plans)
                      then 'file to remove: event-files'
                      else 'STOP: their file in another plan, agree what happens first: ' || o.bucket_id end, o.name
  from storage.objects o
 where (o.bucket_id = 'event-files' and split_part(o.name, '/', 2) in (select id from plans))
    or exists (select 1 from me where o.owner = me.id or o.owner_id = me.id::text)
union all select 'file to remove: guest-photos', p.storage_path from public.guest_photos p where p.event_id in (select id from plans)
union all select 'file to remove: guest-photos', regexp_replace(p.storage_path, '\.jpg$', '.t.jpg') from public.guest_photos p where p.event_id in (select id from plans)
union all select 'file to remove: guest-photos', r.storage_path from public.receipt_photos r where r.event_id in (select id from plans)
union all select 'file to remove if it exists: guest-photos', 'host-photos/' || id::text || '.jpg' from solo;
```

## Query B: sweep and check (step 4)

```sql
-- After the account is deleted.
-- Replace every person@example.com with the host's address, then run it all.
-- What the account's own cleanup does not reach:
delete from public.event_cohosts where lower(email) = lower('person@example.com');          -- invites to other hosts' plans
delete from public.email_stops where event_id like 'account/%' and lower(email) = lower('person@example.com');
-- Leave receipt_photos alone: the nightly job removes each record with its file.
-- A record deleted here would strand the file, other hosts' files included.

-- THE CHECK: every table that still mentions the address. No rows is the pass.
-- A row here is usually another host's own guest list or vendor entry; that is
-- their record (see the runbook).
select table_name, (xpath('/row/c/text()', query_to_xml(format(
         'select count(*) as c from public.%I t where lower(row_to_json(t)::text) like %L',
         table_name, '%' || lower('person@example.com') || '%'), false, true, '')))[1]::text::int as rows_left
  from information_schema.tables
 where table_schema = 'public' and table_type = 'BASE TABLE'
   and (xpath('/row/c/text()', query_to_xml(format(
         'select count(*) as c from public.%I t where lower(row_to_json(t)::text) like %L',
         table_name, '%' || lower('person@example.com') || '%'), false, true, '')))[1]::text::int > 0
 order by 1;
```

## What is kept

- Payment records (`event_passes`, with the purchaser removed) and Stripe's own.
- Security and admin records, and retired plan ids (no personal data).
- Content in a studio shared with other people.
- Database backups, until Supabase's own retention removes them.

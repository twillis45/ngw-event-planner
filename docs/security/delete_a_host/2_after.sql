-- STEP 4 of docs/security/DELETE_A_HOST.md, after the account is deleted.
-- Replace every person@example.com with the host's address, then run it all.
-- What the account's own cleanup does not reach:
delete from public.event_cohosts where lower(email) = lower('person@example.com');          -- invites to other hosts' plans
delete from public.email_stops where event_id like 'account/%' and lower(email) = lower('person@example.com');
delete from public.receipt_photos r where not exists (select 1 from public.events e where e.id = r.event_id);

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

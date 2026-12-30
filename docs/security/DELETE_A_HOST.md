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
1. **Find.** Run [`delete_a_host/1_find.sql`](delete_a_host/1_find.sql) and keep
   the result. A `STOP` row means they own a studio other people use: make
   another member its owner first, or agree with them what happens to it.
2. **Remove the files.** In Supabase, Storage, delete each `file to remove` row
   from the bucket it names. Never delete from `storage.objects` with SQL: the
   file stays and only its record goes.
3. **Delete the account.** Supabase, Authentication, Users, their row, Delete
   user. The database removes their studio, plans, guest replies, messages,
   links and photo records with it. If it refuses with
   `storage_transfer_required`, a file from step 2 is left; with
   `ownership_transfer_required`, see the `STOP` row.
4. **Sweep and check.** Run [`delete_a_host/2_after.sql`](delete_a_host/2_after.sql).
   No rows is the pass. A row naming another host's plan is that host's own
   guest or vendor entry: ask them, or tell the requester whom to ask.
5. **Outside the database.** Search their address in Resend (sent email log) and
   in the support mailbox, and delete what we are not required to keep. Sentry
   and PostHog are not sent email addresses; if one turns up, delete it there.
6. **Reply** with the date, what was removed, and what is kept and why.

## What is kept

- Payment records (`event_passes`, with the purchaser removed) and Stripe's own.
- Security and admin records, and retired plan ids (no personal data).
- Content in a studio shared with other people.
- Database backups, until Supabase's own retention removes them.

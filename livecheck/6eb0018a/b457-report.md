# #457 (6eb0018a, v2026.12.03.6) live check

Live on both hosts; first seen 4:10 PM EST (hostv2 stamped 21:08:00Z, hostv4 21:08:14Z).
Read-only, with a mocked account: a made-up session in the test browser only. Every request to the account backend was answered in the browser (GETs mocked). Writes were blocked after the body was read; studio_settings and cohosts/claim were always blocked. Accounts were @example.com and plans were E2E_TEST_.
Script: livecheck/acct-457.cjs, at 390x844 and 1194x834, dark. Result: **PASS 10/10** (_acct457.log, screenshots in acct457/).

| # | Check | 390 | 1194 |
|---|---|---|---|
| 1 | A synced plan shows no Retry while another plan's write is queued; the other plan is never sent | ok ("Synced · …", 0 Retry) | ok |
| 2 | Retry sends only its own plan and reports only its own result | ok (sent e2e-test-main only; "This plan synced to your account."; other's write still queued) | ok |
| 3 | A plan stamped by account A, opened as B: "This plan is saved to another account" names both accounts; Switch account / Save a copy / Remove…; no Keep this / Use that, no Retry, no events write | ok | ok |
| 4 | Save a copy (write blocked, body checked): new id, this account's studio, "E2E_TEST_ Watch Party (copy)", no pass, new rsvpCode, guest kept without rsvp/rsvpAt; original and its queued write stay | ok | ok |
| 5 | Remove… asks first: "Remove “E2E_TEST_ Watch Party” from this device? Its account keeps it."; Cancel keeps the plan | ok | ok |

To match the e2e specs, plan writes in checks 1 and 2 were answered in the browser with a mock 201, so the app shows its own Synced/Retry result. They never left the browser. If those writes are blocked instead, the boot PATCH of the plan stays queued and Retry correctly shows for that plan.

## What's New
"Version 2026.12.03.6 (6eb0018) · What's new", 75 entries. The two new entries, both dated 4:08 PM EST:
- "A plan from your other account says where it lives"
- "Retry only tries the plan you're looking at"

Nit: the second title uses a straight apostrophe ("you're"); the other entries use ’.

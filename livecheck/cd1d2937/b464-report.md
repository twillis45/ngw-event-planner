# #464 send fix (cd1d2937, v2026.12.04.6) live check

Live on both hosts, first seen 11:45 AM EST (hostv2 stamped 11:43:02 AM EST, hostv4 11:43:20 AM EST).
The check was read-only and sent nothing for real. It used a mocked account: a made-up session in the test browser only, with the account backend and the API answered in the browser. Every send request (POST …/messages) was aborted and counted, and none was made. Guests used @example.com addresses, and the plans were E2E_TEST_.
Script: livecheck/b464.cjs (_b464.log, b464/{390,1194}/). The long-wait case is in _b464-long.log and b464-long/.

| # | Check | 390 | 1194 |
|---|---|---|---|
| 1 | Version | PASS: "Version 2026.12.04.6 (cd1d293)". The top entry, "Send names the real reason, and you stay signed in", is released (11:43 AM EST, 3 bullets, 85 entries). | same |
| 2 | Offline (context.setOffline, and routes fail like a lost signal) → Send | PASS: "You're offline, so your latest changes didn't save and nothing was sent. Check your connection, then tap Send again." No result line, 0 sends. On .5 it read "Your latest changes didn't save…". | PASS |
| 3a | Signed out → Updates and questions | PASS: "Sign in to post updates." | PASS |
| 3b | Signed in with an expired access token; refresh answered 200 | PASS: renewed once, loaded, no "Sign in to…", no failed lines, "Post an update" shows. (This already passed on .5.) | PASS |
| 4 | Refresh answered 503 | **FAIL** (see below) | **FAIL** |
| 5 | flows-new at 390/1194/1440 vs the .5 baseline | NO CHANGE, 30/30, 0 errors | |

## Item 4 in detail
I seeded an expired session, answered every token refresh with 503, and had the API refuse the held token with 401, the same setup as the e2e spec's refuseHeld.
- There is **no signed-out wording** anywhere: no "Sign in to…", "sign-in ran out" or "Sign in again". That half passes.
- But **it never reads as a server problem either.** After 10, 25 and 45 s, Updates and questions still shows "Loading updates…", "Loading guests' questions…" and "Loading what the app sent…".
- The Send sheet stays on "Checking your account…" with no Send button, only "I already sent it another way". It's the same at 45 s.
- Meanwhile the token refresh is retried continuously: about 15–17 times in 45 s on Updates, and 30 on the Send sheet.
- This is the same as .5, so #464 didn't change this path.
- Screenshots: b464-long/{390,1194}/4L-updates-45s.jpg and 4L-send-45s.jpg.
- Possible cause, not verified: the refresh failure is retried inside the auth client and never surfaces as an error the gate can name.

## Console errors
0 in every case.

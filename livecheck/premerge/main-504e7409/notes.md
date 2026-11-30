# #370 sheet frame (main 504e7409, built locally before deploy) — PASS, nothing worse

Every old sheet now uses the kit frame, with Done instead of Close and flat panels.

| Probe | Result | Compared with live a9f3c59b / earlier sheets runs |
|---|---|---|
| sheets-esc (Esc/Back close only the top sheet) | 13 BAD | the same 13 lines as live: no better, no worse |
| kit-keys (focus, tab stops) | identical | the known Nudge focus timeout is unchanged |
| kit-floors | identical | — |
| swipe-360 (touch/mouse, grabber/head/body, 390 and 1194) | 12/12 ok | the same as live |
| hostv4-swipe | 0 console errors, 0 blocked calls | the same |
| calback (Back from "+ Add a date") | the sheet closes, still in Calendar, at 390 and 1194 | the same |
| section-check Guests, kit flag, both apps | hostv2 sheets 6/12 ok 3, 6/23 ok 3; hostv4 tiny 3, lowC 2 | identical to pr360, pr342 and pr338 |
| v2kit, import-esc, guest-sheet | identical | only the blocked-list format differs |
| e2e (reach) | 0 page errors at 390 and 1194 | — |
| parts-367 | 8/12 | the 4 BAD are Food's lit-step finding, fixed by #372, which isn't merged yet |
| run.cjs | 0 failing steps | — |

I'll re-run the same probes on live once 504e7409 deploys.

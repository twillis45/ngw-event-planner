# #456 live check — 3f8bc7b5 (v2026.12.03.5): a shared invite link counts as sent (R1)

Live on hostv2 (stamp 16:08:26Z) and hostv4 (16:08:40Z); seen 11:10 AM EST. Run 11:10–11:12 AM EST, signed out, fake E2E_TEST_ data, every non-GET aborted (only Sentry POSTs seen, all aborted).

| # | Item | Result |
|---|---|---|
| 1 | R1 seed (link shared via `invitesSentAt`, no per-guest records, reachable guests; one Yes, and Yes+No) at 390 and 1194, light and dark | **PASS 8/8.** Invite step `data-state=done`, "✓ Your invite · Link shared". Replies `now` / `aria-current=step` ("1 of 3", "2 of 3"). No "Open your invite" anywhere in the kit. `data-theme` matched each run, 0 page errors, no sideways scroll. Same script on 25a93656 failed all 8 (invite `now`, Replies `later`). |
| 2 | What's New | **PASS.** "Version 2026.12.03.5 (3f8bc7b)" at 390 and 1194; first entry "A shared invite link counts as sent" (Dec 3, 11:08 AM EST); 73 entries (was 72). The log's BAD flag is the standing header flag. |

Note: with the reply-by date 11 days out, the kit shows no Nudge button for this seed (Replies is current, no primary). Recorded, not judged.

Script: `livecheck/r1-456.cjs`. Output: `r1/`, `_r1.log`, `_wn456.log`, `wn456/`.

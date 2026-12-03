# #454 live check — 8eb2680c (v2026.12.03.3)

Live on hostv2 (stamp 11:34:49Z) and hostv4 (11:35:05Z); seen 6:37 AM EST. Run 6:37–6:39 AM EST, signed out, fake E2E_TEST_ data, every non-GET aborted (only Sentry and Turnstile POSTs seen, all aborted; nothing ticked).

| # | Item | Result |
|---|---|---|
| 1 | Invite one path, 390 and 1194 | PASS. Hero "Send the invite.", card "Open the invite" leads into the kit; old invite button, old sheet and old nudge list gone; Send opens the new "Send the invite" sheet; no overflow. The "Send to one guest at a time" list is not shown signed out — by design (SendSheet renders only the sign-in gate and "I already sent it another way" when not ready). The script flagged this as BAD; it's a script expectation, not an app fault. |
| 2 | Late step | PASS. "Send the invite. 3 days late", no "Catch up on this step", `[data-hero-status]` 0; stored task renamed, drinks task added. 390 and 1194. |
| 3 | Guest counts | PASS. Board "2 coming · 1 maybe · 6 haven't replied", Who's confirmed "2 coming, 1 maybe", kit "2 of 12 coming · 1 maybe · 6 haven't replied", nudge "Nudge the 3 you can reach". All match the audit seed. 0 mismatches. |
| 4 | RSVP page | PASS. Footer #585862; worst pixel 4.82:1 (390) / 5.66:1 (1440), both themes. No meal preselected. Opt-in row 350×44, box 24×24. |
| 5 | Invite preview | PASS. "3 have said yes", no names, 0 faces (page and kit preview). |
| 6 | Food at 1366×1024 | PASS. "Your choices" in view (top 393 within 21–877), scrollTop 0. |
| 7 | What's New | PASS. "Version 2026.12.03.3 (8eb2680)" at 390 and 1194; first five entries all 6:34 AM EST: Keep mine works with the plan open on another device; A late step says what to do, once; Potluck asks show only for a potluck; Your guest counts say the same thing everywhere; Sending the invite saves your changes first. 71 entries (was 66). The log's BAD flag is the standing header flag seen on earlier builds. Checked 6:41 AM EST. |

Before (9dc8c257): footer 3.51:1, Standard preselected, opt-in 34px/13px box, preview names + 3 faces, Who's confirmed "1 yes, 1 maybe", nudge "Nudge the 3 who haven't replied".

# v2026.12.05.7 (1bdf6731) — #491 texted invites carry each guest's link — live check, hostv2

Live 7:49 AM EST; tag v2026.12.05.7 confirmed. Read-only. NO texts sent: sms: taps caught (preventDefault), never followed.

| Check | Result |
|---|---|
| Build stamp | 1bdf673, "Version 2026.12.05.7 (1bdf673)" |
| b491 (390 + 1194) | PASS 7/7 |
| What's New | new top entry "A guest who replies from your text stays one guest" (Dec 5, 7:46 AM EST), 103 entries. (BAD line = placeholder expected title only.) |
| Flows 390/1194/1440 vs baseline-new-v2026.12.05.1 | NO CHANGE, 30/30 same |

b491: mocked account; POST /communication/guest-links answered in the browser with made-up tokens (g1, g2; g3 none); other writes aborted; made-up guests, 555-01XX phones.
1. One ask, Bearer, ids [g1,g2,g3]. g1 href sms:5550100141?&body="Hi Casey, …?rsvp=<code>&g=<g1 token>"; g2 carries its own; g3 keeps ?rsvp=<code> with no &g=. Tap caught with that exact href.
2. "Send to one guest at a time": 3 rows; first carries g1's link, third no &g=.
3. Ask fails (500): g1 keeps the shared link and still opens (caught).
E. 0 page errors, 0 message sends.

Pre-fix record on .6: 6 BAD (no ask, shared link everywhere). Not covered live: the nudge path (covered by the e2e spec).

Also here: b492 pre-fix record (for .8 / #492) — reproduces the bug: account keeps only device A's check, toast "This event changed somewhere else…", conflict held.

Regressions: none. Expected change: What's New entry for #491. PASS 9/9.

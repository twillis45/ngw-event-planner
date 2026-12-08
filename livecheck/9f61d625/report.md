# v2026.12.08.1 (9f61d625; batch #525, #524, #526, #527): light live check, built 12:41 AM EST 12/8, checked 12:44–1:10 AM EST
**Stamp:** hostv2 `ngw-build` reads 9f61d625 (2026-12-08T05:41:21Z). Tag v2026.12.08.1 points at 9f61d625. The version line reads "Version 2026.12.08.1 (9f61d62)".

## Regressions
None.

## What's New
The top entry is "Sending and the date step now say what is true", Dec 8, 2026 · 12:41 AM EST, 3 bullets, matching the tag. Bullet 1: unsaved plan → says so and offers Try again; on a sample plan it says nothing can be sent. Bullet 2: the Updates page and a failed send use the same words. Bullet 3: Date & time, typing only the last day sets that one day.

## Light check: PASS
- Smoke (b481): PASS. Old-layout bar: PASS 10/10 (768 still 29 / 31 against 32).
- Regressions: #518 (b512, b518), #517 (b517), #519 (b519): PASS. #514 calendar (b514): unchanged (one cell height, no words, no ellipsis, done folded under "2 done").
- 0 sends, 0 page errors.

## Signed-out side of #526 (b526), 390 and 1194: PASS 7/7. The signed-in side ("We couldn't confirm this plan is saved online yet… Try again") needs a session and was not run.
| Case | Result |
|---|---|
| Sample plan (the app's own "test-roster-final-count"), Guests → "Nudge the one you can reach" | sheet reads **"This is a sample plan. This is a sample plan, only here to look around, so nothing can be sent from it."**, buttons: **Done only** (no Sign in, no Try again) |
| Sample plan, Updates page | "This is a sample plan, so there are no updates to post and no questions to read." |
| Own made-up plan, signed out, public lookup 404 (answered in my test browser) | "Sending uses your account, so replies come back to this plan." with a **Sign in** button (unchanged behavior) |
Shots: b526-after/{sample,own}-{guests,nudge,updates}-{390,1194}.png.
**Wording nit:** the sample sheet's first sentence is stated twice in a row ("This is a sample plan." then "This is a sample plan, only here to look around…").
Not run here: #525 (samples never sync; needs a session), #524 (DOMPurify), #527 (date editor): its own specs cover it, per the coordinator.

**Totals: PASS; FAIL 0.**

## Addendum, 1:20 AM EST: #527 date editor (b527), 390 and 1194: PASS 11/11
Made-up dateless plan "E2E_TEST_ Supper" → Date & time → From / To editor. Confirms write to this test browser only; 0 sends, 0 errors.
| Case | Line | Button | Result |
|---|---|---|---|
| To only (Dec 13) | "One day · Dec 13. Set “From” if it starts earlier." | "Move everything to this date" | nothing written before the tap; label contrast **9.95:1** (≥ 4.5); the tap saves date 2026-12-13, no end date |
| From + To (Dec 12, 13) | "Dates · Dec 12–13 (1 night)" | "Move everything to these dates" | ok |
| From only | "One day. Set “To” if it runs longer." | "Move everything to this date" | ok |
| To not after From | "The last day has to come after the first day (Dec 12)." | — | the tap shows the same text as a toast (never silent) |
| Good path | — | — | saves [2026-12-12, 2026-12-13] |
Shots: b527-after/T1–T4 at 390 and 1194.

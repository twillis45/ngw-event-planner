# Live 0c3734ce vs 78b293ac — full pass and the 1440/1920 pass (end of the Nov 30 / Dec 1 train)

Covers #389 (65c0c63c), #392 (5eab68b2), #390 (2c73439d) and #391 (0c3734ce), each also checked on its own as it
landed. Read-only, signed out, writes aborted, made-up plans or the built-in sample. EST.

## Regressions
None.

## Expected changes
- **Next step under ?shell=new (#391):** question plus a 296px panel beside it from 1440 (hairline · Then, in order ·
  up to 3 rows · Calls to make), stacked under it at 1194, none at 390; default shell unchanged. nextpanel-391 10/10.
- **Your money (#390):** the sample DJ reads "DJ"; no internal keys on the page. moneylabels-390 8/8.
- **What could go wrong (#389):** folded groups read "Keep an eye on it · Show 2 ›"; open reads "Hide". riskfold-389 8/8.
- **What's new (#392):** entries show their release time in the viewer's zone (EST and PST checked). Newest entry now
  "Your money names each vendor plainly". The 2 What's new BADs in this pass are the probe being given no expected
  heading, not the app.

## No change
Every other probe in the main set at 390/1194 on both shells (run.cjs 0 failing steps, sheets-esc 13 baseline,
kit-floors, kit-keys, section-check and workflow-check for Guests and Calendar, guests-e2e v2 and v4, swipe360, calics,
calback, per-guest, friends, leave-kit, invite, couples, lock, rulings, pane, replies, tags, header, imports, parts).
1440/1920 with and without flags: 0 BAD across headline-377, parts, bundlehero, payonce, toast, typescale, .ics,
riskfold, moneylabels, nextpanel; Guests section/workflow/end-to-end match 1194.

Noise only: one more aborted Sentry POST on a press (hostv4 Guests) and one more aborted Cloudflare challenge POST on
the Calendar "Sign in" press.

## Still open for the owner
- 1920 part pages: empty band right of the 780px column where no side column stands; Next step panel leaves ~320px.
- "Start to finish" chevron does not turn when the fold opens.
- From the signed-in alias run (alias-run-1201/summary.md): invite email gives two times (3:00 PM vs 2:00 PM), no host
  alert for a "No" reply, the nudge lands in Gmail Promotions, a new account with no plans cannot sign out in the app.

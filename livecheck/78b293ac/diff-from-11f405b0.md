# Live 78b293ac (and 65c0c63c) vs 11f405b0 — full pass and the 1440/1920 pass

Covers #381, #384, #385, #386, #387, #388 (78b293ac) and #389 (65c0c63c, landed mid-pass; it only changes the
What could go wrong group summary, checked on its own: riskfold-389 8/8). Read-only, signed out, writes aborted,
made-up plans or the built-in sample. EST.

## Regressions
None.

## Expected changes
- **Guests says the count once (#384):** the e2e head line is now the headline alone — "0 of 20 coming" after names,
  "1 of 20 coming" after a reply — with no second "1 coming · 2 no reply · of 20" line under it (the duplicate
  raised on 11f405b0). Before the questions are answered it reads "20 guests". Steps, lit step and buttons are
  unchanged at every stage on both shells.
- **Part pages (#381, #386):** 0 BAD at 390/1194 and 20/20 at 1440/1920. With ?parts=new the root carries
  "with-aside" where the Start to finish column stands beside the page (from 1440 on Food and Your money).
- **What could go wrong (#389):** folded groups read "Keep an eye on it · Show 2 ›" / "Minor · Show 1 ›", 12px after
  the name, 44px tall; open reads "Hide" and lists rows matching its count. 8/8.

## No change
run.cjs (0 failing steps), sheets-esc (13 baseline), kit-floors, kit-keys, section-check and workflow-check for
Guests and Calendar on both shells (also &guests=old), swipe360, calback, per-guest, friends, leave-kit, invite,
couples, lock, rulings, pane, replies, tags, header, imports. What's new: the 2 baseline BADs.
1440/1920 with and without flags: Guests section/workflow/end-to-end match 1194; bundlehero 8/8, payonce 4/4,
toast 8/8, typescale 28/28, .ics 2/2, headline-377 all ok (after the probe learned "partpage with-aside").

Noise only: calics dates moved one day (the run crossed midnight; rule still holds), one more or one fewer aborted
Sentry/Cloudflare POST, batch screens 1.18 → 1.16.

## Still open for the owner
- People you're hiring (?parts=new): "1 of 1 · All booked" over "5 key vendors are still not booked".
- 1920 part pages: empty band right of the 780px column (where no Start to finish column stands).
- "Start to finish" chevron does not turn when the fold opens.

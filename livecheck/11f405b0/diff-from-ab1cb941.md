# Live 11f405b0 vs ab1cb941 — full pass and the 1440/1920 pass

Covers #375, #374, #379, #378, #377 and #380 (all app changes since ab1cb941). Builds checked targeted as they landed:
d75ba074, 08fb5927, 815c7c7f, 34a25c9a, b52ac86a, 11f405b0. f8726601 (#382, one e2e spec) and f3b1b491 (#383, docs)
change no app code, so this pass covers them too. Read-only, signed out, writes aborted, made-up plans or the
built-in sample. EST.

## Regressions
None.

## Expected changes
- **Part pages (?parts=new):** five pages now (Vendors and Calls added by #374), hybrid shape (#379): one
  headline, one guide line, content, then "Start to finish · N of M done" folded. 20/20 at 390/1194/1440/1920.
  Wide: page starts 32px from the sidebar, 780px wide.
- **Guests, Venue, Calendar headlines (#377):** headline-377 84 ok, 24 recorded (hostv4 Venue/Calendar have no
  rows), 0 BAD. hostv4 Guests question 24px is a known difference (hostv4 kit size; paused since 11/26).
- **Home bundle hero (#378):** asks one call, shows our pick, lit button "Go with <pick>"; pressing moves it on. 8/8.
- **Pay via once (#375):** one "Pay via Venmo" on the vendor card, flags on and off. With ?parts=new the card
  opens from the vendor's row on the part page. 8/8.
- **No capitals (#380):** caps-373 16/16, typescale 28/28 (390–1920) plus 14/14 with flags at 1440/1920. People
  page "Get responses"/"Invites" fixed; 1194 home budget question now 52px (was 42).
- kit-floors: the guest list has 19 controls, down from 22. No new failures.
- guests-e2e: the probe's head line now reads the #377 headline element (it was matching "20 coming" inside
  "1 of 20 coming"). Steps, lit step and buttons unchanged at every stage, both shells.

## No change
run.cjs (0 failing steps), sheets-esc (13 baseline), kit-keys, section-check and workflow-check for Guests and
Calendar on both shells (also &guests=old), swipe360, calics, calback, per-guest, friends, leave-kit, invite v2/v4,
couples, lock, rulings, pane, replies, tags, header, imports. What's new: the 2 baseline BADs.
1440/1920 with and without flags: Guests section/workflow/end-to-end match 1194; toast 8/8; .ics 2/2.

## For the owner (not failures)
1. Guests says the count twice: headline "1 of 20 coming · 2 haven't replied · replies by Dec 9." and, right under
   the bar, "1 coming · 2 no reply · of 20" (guests-e2e/1194x834-hostv2-09-after-reply.jpg). At 1194 beside an
   open guest the headline also wraps to two lines.
2. People you're hiring (?parts=new, made-up wedding with one booked caterer): headline "1 of 1 · All booked — 1
   still to confirm before the day." while the line under it says "5 key vendors are still not booked"
   (wide/payonce/_shell_new_parts_new-1440.jpg). The two read as contradicting each other.
3. 1920 part pages: the 780px column leaves ~900px empty on the right (from #379).
4. "Start to finish" chevron does not turn when the fold opens (aria-expanded does).

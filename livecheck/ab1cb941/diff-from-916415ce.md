# Live ab1cb941 (#372 + #373) vs 916415ce — full pass

Read-only, signed out, writes aborted, made-up plans. EST. 14493960 (#376) went live at 00:47 EST mid-pass;
it only touches HANDOFF.md and WHERE_WE_ARE.md, so the app is the same and this pass covers it too.

## Regressions
None.

## Expected changes
- **Food part page (?parts=new, both shells, 390 and 1194):** 4 BAD → 0. The page now lights "menu:now" with
  "Make the 2 menu calls" instead of "bought:now" / "Plan food" (#372 fix).
- **What's new:** version line moved to 2026.11.29.17 (ab1cb94). The 2 BADs there are the standing baseline.
- **#373 (no eyebrows):** see no-eyebrows-373.md. One finding: People page (?people=1) "Get responses"/"Invites"
  still uppercase with .1em tracking, from an inline style at hostv2/src/PeopleSurface.jsx:520.

## No change
run.cjs (0 failing steps), hostv4, guests-kit, guest-sheet, hostv4-guests-e, swipe, batch, reach, tags, replies,
v2kit, signedout, import-esc, header, list2, import-flow, sheets-esc (13, baseline), kit-floors, kit-keys,
invite v2/v4, couples, lock, section-check Guests (both shells, also under &guests=old), pane, workflow-check,
rulings, leave-kit, per-guest, friends, Calendar section/workflow (both shells), swipe360, guests-e2e (v2 and v4),
calics (9 AM alerts, day rule), calback.

Noise only: Calendar "Sign in" press tried one more Cloudflare challenge POST (aborted, as before).

## New: 1440x900 and 1920x1080, with and without ?shell=new&parts=new (owner ask, from #373 on)
In wide/. Parts pages: food/venue/money at 390/1194/1440/1920 with &parts=new and &parts=new&shell=new: 24/24 ok.
- Guests section-check: hostv2 plain and flags, hostv4: same as 1194 (sheets ok 3 of 6 on v2, 4 of 6 on v4; hostv4
  lowC 2 — both the 1194 baseline). No unnamed, no small targets, no sideways scroll, no page errors.
- Guests workflow: one question at a time, moves to next, 6-step path, one current — at both widths, both shells,
  flags on and off.
- Guests end-to-end (answers → names → invite → replies → reach → reply-by → lock): 1440/1920 identical to 1194.
  With flags the "Add how to reach them" landing reads the shell header "Next step" as the page title; same sheet.
- Type scale at 1440/1920: 14/14 ok plain, 14/14 ok with flags; no uppercase headings.
- Calendar .ics at 1440/1920: 2/2 ok (9 AM alerts, day rule, done step silent).
- Toast at 390/1194/1440/1920, flags off and on: 8/8 ok; even 1px edge, in view, same spot both ways.

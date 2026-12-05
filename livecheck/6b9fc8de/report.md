# v2026.12.04.14 (6b9fc8de: #477 paper cards + message style card) live check, 12/4/2026 EST

Live on hostv2 at 8:19 PM EST (build 8:16 PM EST); tag v2026.12.04.14 points at 6b9fc8de. Read-only, 0 app sends.

## Regressions
None.

## #477 checklist (b477.cjs, dark, E2E_TEST_ dinner): PASS, 11/11 at 390 and 1194
- Message opens on its style card: "As written · 1 of 5", 5 dots / 1 lit, Previous off, Tighter peeks.
- › steps to "Tighter · 2 of 5" with "Style: Tighter ⌄". The words change, the voice is saved as tighter, and "Tighter it is. Nothing was sent. Undo" shows.
- At 390 a real-touch swipe steps to Tighter.
- With her own words, › raises "Replace your edits?":
  - "Keep my words" is lit and "Replace" is quiet.
  - Keep leaves "Your own words" and her words in place.
- Paper card Plum suede:
  - "Foil: Gold ⌄" (44 px), no Colors menu, and a Finish menu.
  - Foil Off is tried on (frame data-foil off) with nothing saved.
  - "Use Plum suede" saves plum-suede:flat.
- Cloud & Clay has no Foil menu.
- 0 console or page errors. The aborted writes were Sentry envelopes only.

Run 1 showed M3 BAD at both sizes. That was a script selector miss: the Replace ask is found by its words, not role=dialog. The screenshot b477/replace-ask-390.jpg showed it working. The fixed script passes 11/11 (b477-r2).

Pre-fix on .13 (livecheck/435321b1/_b477-pre.log): no style card, no paper tiles.

## What's New at 390 and 1194
"Version 2026.12.04.14 (6b9fc8d)"; top "Paper cards for your invite, and message styles you can swipe" (8:16 PM EST); 93 entries.

## New-shell flows at 390, 1194 and 1440 vs the .13 baseline
NO CHANGE: 30 of 30 the same, 0 errors, no sideways scroll.

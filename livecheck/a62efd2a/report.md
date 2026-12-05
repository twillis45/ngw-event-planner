# v2026.12.04.16 (a62efd2a: #480 shopping package) live check, 12/4/2026 EST

Live on hostv2 at 9:48 PM EST (build 9:45 PM EST); tag v2026.12.04.16 points at a62efd2a. Read-only, 0 app sends. No share act was tapped.

## Regressions
None.

## #480 checklist (b480.cjs, dark, the over-budget E2E_TEST_ Friendsgiving at $200): PASS, 6/6
- Trim mode (?open=trim), 390 and 1194:
  - Pinned gap: "$68 over, expected · Expected $268 · budget $200. Skip or downsize lines to bring it in." with Done.
  - The list reads "Biggest first while you trim".
  - Open Turkey → Skip shows "Turkey skipped · $50 off" with Undo. (Local only.)
- List chrome (the over-budget panel's Trim), 390 and 1194:
  - "The list", "All stores ⌄", and "Prices: typical Change".
  - The Share sheet lists Copy / Mail / Messages / Print / Search on Instacart. None was tapped.
- iPad 1194x834: the opened item (Turkey) shows three panes: sidebar 260 · list 400 at x 261 · detail at x 661, 532 wide, on screen.
- 0 console or page errors. The aborted writes were Sentry envelopes only.

Run 1 had trim BAD at both sizes. That was a script gap: Skip sits inside an opened item. The fixed run opens a row first (as the spec does) and passes 6/6 (b480-r2).

Pre-fix on .15 (livecheck/4b7ffa80/_b480-pre.log): the list opened, with no trim gap, no All stores, no share sheet and no panes.

## What's New at 390 and 1194
"Version 2026.12.04.16 (a62efd2)"; top "Your shopping list, ready for the store" (9:45 PM EST); 95 entries.

## New-shell flows at 390, 1194 and 1440 vs the .13 baseline
NO CHANGE: 30 of 30 the same. The food flow stops at the Food page's question, before the list. 0 errors, no sideways scroll.

## Nit
At 390 in trim mode, an outlined button (top right) peeks out from behind the pinned "$68 over" card (b480/trim-390.jpg).

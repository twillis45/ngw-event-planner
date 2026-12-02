# Flip triage (#417, flip-defaults-unpinned)

The new shell and part pages are the default (owner, 12/1/2026). This note tracks
the specs that fail on the unpinned default and the bucket each one lands in:
(a) old-view behavior that is intentionally gone: pinned to ?shell=old / ?parts=old,
with a named new-view equivalent; (b) a real gap in the new views: fixed red-first;
(c) a different locator for the same behavior: locator changed, assertion kept.

## Baseline (local, desktop project, 52591bde)
1399 passed, 137 skipped, 895 failed across 241 specs.

## Attribution (desktop, the failing tests only)
- parts=old pinned (new shell on): 423 of 895 still fail (pass covered 1008 of 1089 tests before a container restart).
- shell=old pinned: in progress.

## Shared-layer clusters (by the fixtures.mjs line each failure stopped in)
1. sheetSettled, 113: a part page is [data-parts-kit], not .sheet. (c)
2. goToStage, 68: the new sidebar's places replace the menu's .navseg-b. (c)
3. openSectionByName / openMenuDoor, 21: at 834 the pane's sidebar is inert until [data-shell-menu] opens it. (c)
4. Checklist helpers, 32: the checklist part page reaches every step through ⋯ > "Every step on one page". (c)

## Bucket (a), done
The explicit old-view rows now name ?parts=old / ?shell=old: eachPartHasItsPage,
groupAHasItsPages, theChecklistHasItsPage (old-shell rows also ?shell=old, beside
their "new shell" rows), theDayTheRoomAndTheSeatsHaveTheirPages (?parts=old only),
theIpadPortraitShellHasAMenu and theIpadShellHasASidebar (negative controls, ?shell=old).

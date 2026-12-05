# v2026.12.05.2 (d438f0dc: #485 pinned bars cover the list) live check, 12/5/2026 EST

Live on hostv2 at 2:26 AM EST (build 2:22 AM EST); tag v2026.12.05.2 points at d438f0dc. Read-only, 0 app sends.

## Regressions
None.

## New finding (outside #485's spec)
At 390 in trim mode (?open=trim), an opened item's pinned bar slides under the pinned trim card.
- Steps: open an item (Brownies), then scroll its detail up.
- Result: the item's own pinned top bar (close + checkbox) is hidden behind the "$73 over, expected" card. To close the item you have to scroll back up.
- Measured: the spec's showThrough probe on [data-food-open] .fo-bar found 1846 samples hitting div.trim-gap.over.
- 1194 is fine: 0 samples.
- Screenshot: b485/item-bar-390.jpg.

The spec's own opened-item test runs in the plain food list, not in trim mode, so this case isn't covered there.

## #485 checklist (b485.cjs, the spec's showThrough probe, E2E_TEST_ game night at $200): 5/6

| check | 390 | 1194 |
|---|---|---|
| trim mode lands with no control half under the gap | ok | ok |
| the pinned trim gap covers the list (show-through 0) | ok (pinned, 16 px from the top) | ok |
| an opened item's bar covers (opened in trim mode) | **BAD**, under the trim card (above) | ok (0) |

The .16 nit (a button peeking behind the pinned "$68 over" card at 390) is gone. 0 console or page errors.

## What's New at 390 and 1194
"Version 2026.12.05.2 (d438f0d)"; top "The over-budget bar covers your list as it scrolls" (2:22 AM EST); 99 entries.

## New-shell flows at 390, 1194 and 1440 vs the v2026.12.05.1 baseline
NO CHANGE: 30 of 30 the same, 0 errors, no sideways scroll.

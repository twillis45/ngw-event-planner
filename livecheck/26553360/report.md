# v2026.12.05.6 (26553361) — #493 pinned bars stack + #494 (test-only) — live check, hostv2

Live 7:05 AM EST; tag v2026.12.05.6 confirmed. Read-only: local E2E_TEST_ plan, every non-GET aborted, 0 app sends.

| Check | Result |
|---|---|
| Build stamp | 2655336, "Version 2026.12.05.6 (2655336)" |
| b485 pinned bars (390 + 1194) | PASS 7/7 — check 3 @390 fixed |
| What's New | new top entry "An item you open stays on top of the over-budget bar" (Dec 5, 7:02 AM EST), 102 entries. (BAD line = placeholder expected title only.) |
| Flows 390/1194/1440 vs baseline-new-v2026.12.05.1 | NO CHANGE, 30/30 same |

b485 check 3 @390: "Open Brownies" bar pinned=true at 110px (right under the trim gap), 0 show-through samples (was 1846 on .2), centre point hits the bar; screenshot item-bar-390.jpg shows checkbox + close fully visible under "$73 over". @1194: pane, pinned at 0, 0 samples.

Script fix: first run read FAIL @390 (3905 samples, all on div.trim-gap.over) because the old probe expected the bar at the scroller top and counted the gap as show-through. #493 pins the bar UNDER the gap by design; b485 now uses the spec's showThrough(bar, '[data-trim-gap]') plus a centre-seen check. Not an app fault.

Earlier: 2d75713 (#493 alone) did not deploy — Checks red on aReceiptIsKept [landscape] tap44 43.99<44 (measured mid-animation); #494 fixed the test.

Regressions: none. Expected change: What's New entry for #493. PASS 9/9.

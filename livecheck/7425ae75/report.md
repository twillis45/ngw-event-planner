# v2026.12.06.5 (#499) + v2026.12.06.6 (#510): live check on 7425ae75, built 7:35 AM EST, checked 8:15–8:40 AM EST

**Stamps:** hostv2 `ngw-build` reads 7425ae75 (2026-12-06T12:35:24Z), and tag v2026.12.06.6 points at 7425ae75. Tag v2026.12.06.5 points at 20d4c5f7. That build was live but was not checked on its own: this session's worker restarted while it was waiting, and .06.6 had replaced it by the time the session came back. #499 is checked here on .06.6 instead.

## Regressions
None in the standard sweep.

## Finding (minor, #499): small-phone card below the legibility floor after trying a look
At 375x667, after tapping Next look twice, the card is whole (share 1, page not scrolled, Use button on screen) but only **142px** wide. #499's own rule asks for at least 150px. Before a look is tried it is 166px. Screenshot: b499-after/W2-look-375x667.png. The Layout, Colors and Use rows take the height.
One possible cause, not verified: the plan name "E2E_TEST_ Supper" wraps to two lines, while the spec's "Supper at ours" may not. A taller page would scale narrower.

## Expected change: #499, the whole invite shows while you design it. PASS 12/13
| Size | Card on screen, before (.06.4) | After (.06.6) | Heading after |
|---|---|---|---|
| 390x844 | 41% | 100% | Design your invite |
| 375x667 | 40.5% | 100% | Design your invite |
| 1194x834 | 63.9% | 100% | Design your invite |
| 834x1194 | 42.9% | 100% (919px tall, 390px wide) | Design your invite |
Light and dark are identical. Before, the heading read "Design this page".
W2 (look tried, then At a glance) is whole at every size. The only miss is the 375 width above.

## Expected change: #510, Costco prices each line from its own price. PASS 7/7
Fake 15-guest plans with sourcing=costco, at 1194. Before is the .06.4 reference (livecheck/6aa79c49/b510-ref; #499 did not touch pricing).
| Plan | Food page total, before → after | Midpoint change | What's New says |
|---|---|---|---|
| Holiday Party (host-cooked heavy apps) | $542–$1,403 → $582–$1,528 | +$83 | ≈ +$85 |
| Dinner Party | $401–$1,046 → $436–$1,136 | +$63 | ≈ +$63 |
| Anniversary | $473–$1,263 → $513–$1,343 | +$60 | ≈ +$63 |
| Watch Party | $135–$364 → $165–$424 | +$45 | ≈ +$48 |
| The Cookout (grill master) | $410–$1,025 → $405–$1,020 | −$5 | ≈ −$3 |
| Sunday Dinner | $80–$163 → $80–$168 | +$3 | (chicken at its own price) |
| Grocery control: The Cookout | $465–$1,145 → $465–$1,145 | 0 | unchanged |

## Sweep
- Smoke (b481): PASS.
- Old-layout bar (b505-oldbar): PASS 10/10. 768x1024 is still 29 (dark) / 31 (light) against a limit of 32.
- What's New: the top entry is "Costco estimates start from each item’s own price" (7:35 AM EST), then "The whole invite…" (6:44 AM EST), on Version 2026.12.06.6 (7425ae7). The script's BAD line is its placeholder title.
- 0 sends, 0 page errors. Sentry POSTs were aborted and are listed but not counted.

**Totals: PASS 33, FAIL 1** (b499 12/13, b510 7/7, smoke 1, oldbar 10, What's New 2, errors+sends 1). The FAIL is the minor 375 legibility finding above.

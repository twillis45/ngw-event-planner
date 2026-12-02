# #428 live check: v2026.12.02.4 / a3c6e2a6 (the pinned Next bar)

Live at 5:27 AM EST, Dec 2. Checked 6:20–6:28 AM EST. Signed out, every non-GET aborted, share, clipboard and window.open stubbed. Plans: the bundled "Dinner T-1, vendors" and "Game Night T-2" samples, and a made-up `E2E_TEST_` plan with no budget. Probe: `livecheck/nextbar-428.cjs`.

**Result: 44/44 applicable checks pass.** No page errors, and nothing was sent apart from Sentry and Cloudflare.

| Check | Result |
|---|---|
| Bar and hero button never both on screen, at every scroll stop | 0 overlaps in 42 walks: 3 plans × 860×430, 390, 1194, 1440, 1920 × no flag and `?shell=new`, plus dark at 860 and 390 |
| Bar says the button's words | "Go with family-style" over "Go with family-style"; "Plan with $1,300" over "Plan with $1,300". 0 mismatches |
| Tap the bar at 860×430 (no flag and `?shell=new`) | Title equals the button, the button is off screen when the bar shows, tap shows "Decided · Undo", the "Go with family-style" button is gone, and the board returns to the hero |

## Not failures
- **390 tap: 2 probe misses.** The bar isn't drawn on a phone, by design (owner ruling 6, 11/23: "the pill's Plan does it"), and the new shell doesn't draw it either. The PR's tap test is landscape-only for the same reason. At 390 the walk saw no bar in any plan, which is expected.
- **Where the bar shows.** It appeared at 860×430 in both shells and at 1194/1440/1920 with no flag. It didn't appear at 1440 or 1920 on the no-budget plan, because the board is short enough that the hero never leaves.
- **Before/after.** The previous build is no longer served, so this checks the PR's claims, not a reproduced "before".
- **Not checked:** WebKit (not installed here).

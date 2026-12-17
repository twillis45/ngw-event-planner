# The splash's edges on a desktop (owner 12/16/2026 02:54: "edges of splash are rounded on desktop. check widest screens too.")

Builder record, branch `neu-splash-edges`. Spec: `hostv2/e2e/theSplashIsFullBleedOnDesktop.spec.mjs`. A builder does not score its own work.

## Measured before the fix (preview 1c2141beb, fine pointer, first run, ?neu=1, held with ?splashhold, reduced motion)

Same numbers at height 900 and 1440, for a returning visitor, for ?demo=1, and in the exit fade (48px held through the fade).

| Theme | Width | .splash radius (and ::before/::after) | Splash rect (x, y, right, bottom) | Corner pixel vs splash pixel 24px in | Left edge x=0 vs x=48 |
|---|---|---|---|---|---|
| dark | 1024 | 48px | 0, 0, 1024, 900 | same colors (dark page is near the splash) | same |
| dark | 1280 | 48px | 24, 20, 1256, 860 | same colors | same |
| dark | 1440 | 48px | 80, 20, 1360, 860 | same colors | same |
| dark | 1680 | 48px | 200, 20, 1480, 860 | same colors | same |
| dark | 1920 | 48px | 320, 20, 1600, 860 | same colors | same |
| dark | 2560 | 48px | 640, 20, 1920, 860 | same colors | same |
| dark | 3440 | 48px | 1080, 20, 2360, 860 | same colors | same |
| dark | 3840 | 48px | 1280, 20, 2560, 860 | same colors | same |
| light | 1024 | 48px | 0, 0, 1024, 900 | 12,15,19 vs 13,16,19 (frame is full, corner clipped by the radius against a near-black body) | same |
| light | 1280 | 48px | 24, 20, 1256, 860 | 236,232,224 (page) | 222,218,210 vs 10,12,16 |
| light | 1440 to 3840 | 48px | inset card 1280x840 centered at y=20 (x=80 at 1440, 1280 at 3840) | 236,232,224 (page), not the splash | 235,231,223 vs 225,222,214 at 1440; page color beside the card at 1680+ |

Causes (read, then confirmed by the numbers):
1. `.splash{border-radius:48px}` from 700 wide (the phone bezel). The square rules were `(pointer:coarse)` only, so a mouse kept it.
2. The rail-less welcome at a desktop is the command surface (`.stagewrap--responsive-command`, 1280x840 inset card), which the touch full-bleed rules never named. So the splash filled a card, not the screen: 80px of page each side at 1440, 1280px each side at 3840.
3. The rail-up depth-look shell (`data-rail="1"`) is capped at 1680 and centered: the splash was 1680 wide at 1920 (120px each side), 1680 at 3840 (1080px each side), with 20px corners (`var(--r-xl)`) at 1440.
4. Three corners stacked on one rectangle: stagewrap 0, splash 48 (or 20), app 48.

## The one rule

From 1024 wide, any pointer, a host screen's splash is a square surface that covers the viewport. 48px stays only for the localhost `?stage=phone` silhouette (no `.stagewrap--responsive-command` class) and below 700 nothing changed (the phone has no radius there).
- Rail-less welcome: `.stagewrap--responsive-command[data-rail="0"]:has(> .app > .content.welcome)` gets the touch rules for every pointer (splash and app square, frame `width:auto; height:100dvh; margin:0`).
- Rail-up frame: the splash takes the frame's corner (`border-radius:inherit`, one source) and, in the depth look from 1024, is `position:fixed` so the 1680 cap does not leave bands.

## Spec

`theSplashIsFullBleedOnDesktop.spec.mjs` (106 cells): 8 widths x 2 heights x dark/light x first run / returning / ?demo=1 (900 only), the rail-up shell (900), the exit fade at 1280/1920/3840, the 390 phone, the `?stage=phone` stage.
- RED against preview before the fix: 86 failed, 4 passed (the phone and `?stage=phone` cells, which are the unchanged behavior).
- GREEN after the fix: 106 passed.

## Owner rulings 12/16 06:01 ("do the recommended") and what was done

1. **Scale the mark with the frame.** `--t-splash-mark` is now `max(clamp(96px,12cqw,160px), 7.3cqw)`: unchanged up to a ~2190 wide frame, then it grows with the frame. The 45% floor and the width were not touched. Group share of the frame (the lockup's union box, dark and light identical, heights 900 and 1440 identical): 1024 0.749, 1280 0.749, 1440 0.694, 1680 0.595, 1920 0.520, 2560 0.456 (was 0.390), 3440 0.456 (was 0.29), 3840 0.456 (was 0.26). Wordmark px: 123, 154, 160, 160, 160, 187, 251, 280. At 3840x900 the lockup spans y=49 to 814 of 900 (inside the 16px margin, tight); at 3840x1440 it has room. The phone is unchanged (390: 72.54px / 109.2px) and so is the `?stage=phone` mark (96px / 119.04px); both are asserted in the spec.
2. **700 to 1023 wide with a mouse: OPEN ITEM, no change.** The `@media(min-width:700px){ .splash{border-radius:48px} }` rule still applies to a rail-less splash there. Out of the 1024 ask, left as is.
3. **The rail-up splash on screen.** The calm entry (`.neu-calm`, `position:fixed`, z-index 90) paints over the splash (z-index 80) in the rail-up shell, so the earlier fixture screenshot showed the plan. The spec now marks the calm entry seen (`sessionStorage ngw-neu-calm-seen`) so the splash is what is on screen, and asserts the painted corner pixel is the carbon splash. Screenshots opened at 1440 dark, 1920 light, 2560 dark and 3840 light: the splash covers the whole viewport, square, with no bands. FINDING (not changed): in a real session the calm entry opens once per visit and covers the rail-up splash, so a host who lands in the main shell may not see this splash at all; owner to decide.

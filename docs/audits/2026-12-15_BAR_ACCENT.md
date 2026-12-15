# Bars are the accent, one token; the lit key's pulse (2026-12-15)

Builder record, branch `neu-bar-accent` (from `neu-preview` `27d6499cb`). Owner request 12/15: the rail's vertical bar (dark blue in light) should be the same color as the accent in the progress strip, "tokenized and quick and easy to update", and "the cta lip is no longer pulsing".

## 1. The pulse: what was measured

`hostv2/e2e/litKeyPulses.spec.mjs` samples the lit key's `::after` (glow) and `::before` (LED) every frame for 2.6 s, then pauses the beat at its trough and its peak and diffs the rendered strip under the key. Key on screen: Next step's hero key ("Decide the budget together first" on the seeded Cancun Couples Trip; the owner's "Sort lodging" needs a plan state this seed does not reach).

| | base `0f7849681` (before the lip commits) | head `27d6499cb` (with the lip) |
|---|---|---|
| animation | `neu-lit-glow` running, `neu-led-breath` running | same |
| glow opacity range, light and dark, 1440 and 390 | .5 to 1 | .5 to 1 |
| LED opacity swing | .45 | .45 |
| strip under the key, largest channel change, trough to peak: light | 29 of 255 | 29 |
| same, dark | 55 | 55 |
| key's lip alpha across the beat (computed) | one value (.8) | one value |
| `prefers-reduced-motion` | false in the run | false |

Cause, stated with its limits: the animation is not stopped, clipped or covered in any theme or size (z-index -1 glow renders; the crops were opened). The lip commits (`65356f123`, `a4fa372ad`) changed no number in this table, so they are not the cause. What is measured is that the light pulse is about half as visible as dark's (29 against 55) because the accent is a light blue on a light plate and half of the glow is already present at the trough (.5), and that the lip itself has never pulsed since 12/9 (the 12/9 note moved the breath from the key's box-shadow to the glow layer). A static, stronger lip beside a weak glow reads as "not pulsing". I could not reproduce a stopped animation, so a Samsung or iPhone with reduced motion on is not covered here.

Fix: `lit.glow.opacityMin` is per theme (light .1, dark .5). Light's swing is now 49 to 50 of 255 (dark unchanged at 55). The spec's stated minimum is 45; it fails at 29 (red, run 12/15) and passes at 49 (green).

Not done, and why: the brief asked to animate the lip's alpha. The lip must clear 1.8:1 against the key face at its dimmest (`lightLipIsClear.spec.mjs`; .4 measured 1.36, .85 measured 1.8 to 1.9), so a lip that dims is bounded to .85 to 1.0, an alpha swing of .15 that no one would see; and moving the lip off the key's box-shadow onto an animated layer would change the dark computed styles that `lightLipBaseline.json` pins. The pulse is therefore carried by the glow directly under the lip. If the owner wants the lip itself to breathe, it needs a ruling on the 1.8:1 floor and a baseline update.

## 2. Bars: one token

`neuTokens.json` `bar.color` = `accent` (both themes); `theme.js` sets `--neu-c-bar`. Editing `color.*.accent` moves every bar. Contrast of the new bar (graphical mark, WCAG 1.4.11 wants 3:1): accent `#4DA3FF` on the light page `#E6E9ED` is 2.16:1 and on the light well `#DFE2E7` (the selected row's fill) is 2.02:1: **under 3:1 in light**. The old bar (`#1762B7`) was 4.66:1 on the well. This is the owner's ruling (light accent is the same blue in both themes, 12/11); kept. Dark: 6.28:1 and 6.43:1.

### Inventory of bars

| file:line | element | old | new |
|---|---|---|---|
| `neu-vp-shell.css:57` | rail place `.srail-place.on::before`, the 3px bar | `--neu-c-focus` (`#1762B7` light) | `--neu-c-bar` |
| `neu-vp-shell.css:79` | rail row `.srail-row.on::before` (Your plan tiles), the 3px bar | `--neu-c-focus` | `--neu-c-bar` |
| `neu-dn.css:55` | progress strip current segment `.neu-dn-seg[data-state="now"]` and its glow | `--neu-status-now` (accent) | `--neu-c-bar` |
| `neu-vp-shell.css:177` | calm entry current dot `.neu-calm-dot.is-now` | `--neu-c-accent` | `--neu-c-bar` |
| `neu-invite.css:63` | pager pill `.neu-iv-dot.is-on` | `--neu-now` (accent) | `--neu-c-bar` |
| `neu-flights.css:118` | selected tab underline `.neu-fl-tab[aria-pressed="true"]` | `--neu-status-now` | `--neu-c-bar` |

6 bars changed. Phone shell, sheets and the calendar rail have no other left bar or inset line: the phone dock marks the selected tab by pressing it in (`neu.css:300`), the iPad sidebar `.srail-row.on` presses in, calendar cells press in (`neu-vp-day.css:226`).

Not changed, and why:

- `.food-row.selected` in the depth look is pressed in (`neu-shop.css`, `neu.css:748`), not a bar; the legacy `inset 3px 0 0 var(--ink-soft)` in `shoppingList.css:90` and `styles.css:7323` are the app without `?neu=1`; `styles.css:3762` is a warning card's edge. All three are named in the guard test.
- Status LED dots (`--neu-status-now`, `--neu-now`): dots, not bars, and already the accent.
- `accentInk` text (4.5:1 text on the plate) and `focus` rings (3:1): text and rings, not bars.

## 3. Guards

- `hostv2/test/everyBarReadsTheBarToken.test.mjs` (vitest): the token exists and follows an accent change in a fixture; each inventoried bar reads `var(--neu-c-bar)`; any rule that draws a left bar by shape in any `src/*.css`, or an inline left bar in a `.jsx`, must read the bar token. Red: a literal `#1762B7` (3 failures), `--neu-c-focus` (3), a new `.zz-tab.on::before` bar with `#123456` (1), and the pre-change tree (10).
- `hostv2/e2e/everyBarIsTheAccent.spec.mjs`: computed color of the rail's selected bar equals the strip's current segment equals the accent, light and dark, 1440 (phone has neither; the token alone is measured). The seed has no part in the now state, so one open segment is set to it. Red against the pre-change build (the token does not exist), green after.

## 4. Regression and measured result

After merging `origin/neu-preview` (`58e3a189d`) and rebuilding, through `pwslot.sh`: `litKeyPulses` (4), `everyBarIsTheAccent` (4), `lightLipIsClear` (dark baseline `lightLipBaseline.json` green), `theDepthLookIsAccessible`: 18 passed, 4 skipped (self-pinned specs skip on the mobile project), 1 failed: `theDepthLookIsAccessible:21` light focus ring desktop, which is on the known live list. Vitest: guard test, `theLitKeyIsOneList`, `theDepthLookKeepsWorking` 18/18.

The wider rail, lit-key, typeParity and navigation specs were started three times; two runs died with `ERR_CONNECTION_REFUSED` on every page while the machine's load reached 297 (discarded) and the third was stopped on the coordinator's priority. They are NOT verified here.

Rail bar, computed: light before `rgb(23, 98, 183)`, after `rgb(77, 163, 255)`, 3px wide (desktop 1440; the phone has no rail). Screenshots opened: `before_light_1440_full.png`, `after_light_1440_full.png` (rail bar now the strip's blue); pulse crops `head_light_desktop_peak/trough.png`, `green_light_desktop_trough.png` (all in `hostv2/review-artifacts/bar-accent/`, untracked).

## Change it in one place

`hostv2/TOKENS.md`.

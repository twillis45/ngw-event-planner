# Depth-look tokens

The depth look (`?neu=1`) reads one file, `src/neuTokens.json`. `src/theme.js` turns it into CSS variables (`--neu-*`); the stylesheets read only the variables.

## Change the accent / the bars / the pulse in one place

| To change | Edit (in `src/neuTokens.json`) | What it moves |
|---|---|---|
| The accent blue | `color.light.accent` and `color.dark.accent` (and `accentRgb`, the same color as r,g,b) | `--neu-c-accent`: the lit key's glow and LED, status "now" dots, and, through `bar`, every bar |
| Every selection / current bar | `bar.color` (the name of a color key; it is `accent`) | `--neu-c-bar`: the rail's 3px selected bar (place and row), the progress strip's current segment and its glow, the calm entry's current dot, the pager pill, a selected tab's underline. Point it at another key to split the bars from the accent |
| The hairline rim on every raised plate and carved well | `rim.light` / `rim.dark` (`raise`, `carve`, dark only `bottom`: `[offset px, color key]`) and `rim.fan` (unit vectors) | `--neu-c-rim-raise` / `--neu-c-rim-carve`. Each rim is drawn as ONE inset shadow PER fan vector, so the line is the offset thick at every angle: a single diagonal `inset d d 0` is d thick on a straight edge but 1.41d at the 45 degree point of a rounded corner, which read as a sharp bright spot at every raised corner (owner 12/15). `e2e/aRaisedTileHasASmoothCorner.spec.mjs` holds corner excess <= 6 and kink <= 3 (rim luminance*px, DPR 4, light and dark, 1440 and 390). Do not put a single diagonal offset back |
| The 3px width of the rail bar | `size.railMark` | `--neu-sz-railMark` |
| The lip under a lit key | `lit.lip.light` / `lit.lip.dark` (the accent's alpha) | `--neu-c-accent-lip`, used by `--neu-lit` and `--neu-lit-ring`. Light must stay at or above .85 (1.8:1 against the key face; `e2e/lightLipIsClear.spec.mjs`) |
| How far the glow dims and brightens | `lit.glow.opacityMin.light` / `.dark` and `lit.glow.opacityMax` | `--neu-glow-op-min` / `--neu-glow-op-max`: the breathing glow under every lit key. `e2e/litKeyPulses.spec.mjs` holds the rendered swing above 45 of 255 |
| The LED's dimmest point | `lit.led.opacityMin`, `lit.led.glowMin`, `lit.led.glowMax` | `--neu-led-op-min`, `--neu-led-glow-*` |
| The beat of the pulse | `motion.dur.litBreath` (ms) | `--neu-lit-breath`: the glow and the LED breathe on this one beat |
| Reduced motion (Samsung "Remove animations") | `lit.reducedMotion.opacityMin` / `opacityMax` | `--neu-rm-op-*`: the fade that still runs |

Not bars, left alone on purpose: `color.*.accentInk` (text that must clear 4.5:1 on the plate; `#1762B7` in light) and `color.*.focus` (focus rings, 3:1). Status LED dots read `status.now` (also the accent).

The guard: `test/everyBarReadsTheBarToken.test.mjs` (no bar may read a hex, focus or accent-ink; a new left bar in another color fails) and `e2e/everyBarIsTheAccent.spec.mjs` (the rail bar and the strip's current segment compute to the same color). To add a bar, paint it `var(--neu-c-bar)` and add its selector to `BARS` in that test.

## Change a status dot in one place

Every status dot (a tile's corner dot, the lit key's bead, the legend swatches, a step's mark) is one convex bead drawn from one recipe. Nothing else draws a dot's shape.

| To change | Edit | What it moves |
|---|---|---|
| The dome (highlight spot, rim, edge, cast shadow, glow, size of the glow) | `src/neuTokens.json` `dot` (`hlX`, `hlY`, `hlSpec`, `hlReach`, `rimFrom`, `rimMix`, `edge`, `castY`, `castBlur`, `castMix`, `glowBlur`, `glowSpread`, `glowMix.<state>`) | `--neu-dot-bead` and `--neu-dot-<state>-shadow` (theme.js), so every dot at once |
| A status color | `color.*` and `status.done / needs / now` (the same tokens as before) | the dot's fill and its glow; the ring comes from `statusLegend.js` STATUS (`ring`) |
| How domed a dot must read | `dot.minDelta` | the least top-left over bottom-right luminance `e2e/everyStatusDotIsADome.spec.mjs` accepts |
| Which dots are on the recipe | `src/neu-dot.css`: add the selector to its state's list (done, needs, now, open) | the selector takes the bead, the fill and the shadow; it writes no color, px or shadow |

Open grey is a state like the others (`dot.open.fillMix`, `dot.open.ringMix`). A dot's place and size stay with its surface. The guard: `e2e/everyStatusDotIsADome.spec.mjs` (a radial-gradient bead, one structure with the colors stripped, lit up and left, the done green stays its hue and clears 3:1, no inline color). Side by side: `node scripts/dotSideBySide.mjs --before <old dist> --after dist`.

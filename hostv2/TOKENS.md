# Depth-look tokens

The depth look (`?neu=1`) reads one file, `src/neuTokens.json`. `src/theme.js` turns it into CSS variables (`--neu-*`); the stylesheets read only the variables.

## Change the accent / the bars / the pulse in one place

| To change | Edit (in `src/neuTokens.json`) | What it moves |
|---|---|---|
| The accent blue | `color.light.accent` and `color.dark.accent` (and `accentRgb`, the same color as r,g,b) | `--neu-c-accent`: the lit key's glow and LED, status "now" dots, and, through `bar`, every bar |
| Every selection / current bar | `bar.color` (the name of a color key; it is `accent`) | `--neu-c-bar`: the rail's 3px selected bar (place and row), the progress strip's current segment and its glow, the calm entry's current dot, the pager pill, a selected tab's underline. Point it at another key to split the bars from the accent |
| The 3px width of the rail bar | `size.railMark` | `--neu-sz-railMark` |
| The lip under a lit key | `lit.lip.light` / `lit.lip.dark` (the accent's alpha) | `--neu-c-accent-lip`, used by `--neu-lit` and `--neu-lit-ring`. Light must stay at or above .85 (1.8:1 against the key face; `e2e/lightLipIsClear.spec.mjs`) |
| How far the glow dims and brightens | `lit.glow.opacityMin.light` / `.dark` and `lit.glow.opacityMax` | `--neu-glow-op-min` / `--neu-glow-op-max`: the breathing glow under every lit key. `e2e/litKeyPulses.spec.mjs` holds the rendered swing above 45 of 255 |
| The LED's dimmest point | `lit.led.opacityMin`, `lit.led.glowMin`, `lit.led.glowMax` | `--neu-led-op-min`, `--neu-led-glow-*` |
| The beat of the pulse | `motion.dur.litBreath` (ms) | `--neu-lit-breath`: the glow and the LED breathe on this one beat |
| Reduced motion (Samsung "Remove animations") | `lit.reducedMotion.opacityMin` / `opacityMax` | `--neu-rm-op-*`: the fade that still runs |

Not bars, left alone on purpose: `color.*.accentInk` (text that must clear 4.5:1 on the plate; `#1762B7` in light) and `color.*.focus` (focus rings, 3:1). Status LED dots read `status.now` (also the accent).

The guard: `test/everyBarReadsTheBarToken.test.mjs` (no bar may read a hex, focus or accent-ink; a new left bar in another color fails) and `e2e/everyBarIsTheAccent.spec.mjs` (the rail bar and the strip's current segment compute to the same color). To add a bar, paint it `var(--neu-c-bar)` and add its selector to `BARS` in that test.

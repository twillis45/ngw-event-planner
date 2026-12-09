## December 9, 2026: the depth look wears the canvas's tokens (branch `neu-canvas-tokens`)

Owner, 7:32 AM: "We must not be using the same tokens for color, shadow, etc. Check on that." Checked. The `?neu=1` rules were not the canvas's:

| | Canvas (gen/build.py) | App under `?neu=1` before this |
|---|---|---|
| Page / keys | one plate `#1E2024` | page `#141518`, cards `#1E1F22` |
| Shadow / highlight | `#111215` / `#2A2D32` | bg mixed with `#06080b` / bg 82% + white (a gray glare) |
| 1px edge | `#686D75` on every plate | none |
| The light | `#4DA3FF`, a blue lip and a glow under the key, breathing | slate `--steel #4c6675` as a 1.5px ring; the CTA filled with the steel gradient |
| Status | ok `#5DBE8A`, warn `#E3A54A`, danger `#E5675E` | `#6CDA9E`, `#F4BB71`, `#f59891` |
| Light theme | cool gray `#E6E9ED` | warm linen `#F1EEE8` |

- **`theme.js`:** the canvas values, dark and light (light from gen/light.py), are set as `--neu-c-*`. Nothing reads them without the flag.
- **`neu.css`:** under `[data-neu]`, `--bg`, `--card`, `--ink`, `--muted`, `--steel`, `--ok`, `--warn`, `--danger` and `--cta-grad` point at them, and raise, press, carve and lit are the canvas recipes (`.rz`, `.in`, `.pulse`). The lit key breathes, except under reduced motion. The no-color-mix check is in the test.
- **Test:** `theDepthLookWearsTheCanvasTokens.test.mjs`.
- **Not yet:** the canvas's type (Inter, JetBrains Mono for numbers). Sheets that render outside the shell root don't get `[data-neu]`, except where they carry it themselves (the calendar rail does).
- **The lights are lights (owner screenshot, 7:41 AM, light theme):** the plan's dots wore the text inks (`--ok #0A562C`, `--warn #532B04`), so "needs you" was a brown dot. Lights now use `--neu-c-led-*` (dark `#5DBE8A/#E3A54A/#E5675E`, light `#1F7A4C/#F0A12E/#B3261E`). Words keep the text inks. That includes the Day dial's "behind" dot.

## December 9, 2026: one token file for the depth look, the app and the canvas (branch `neu-tokens-json`)

Owner, 9:09 AM: "Make sure we're tokenizing as we build."
- **`hostv2/src/neuTokens.json`** is the one source for the depth look: colors (dark and light), shadow recipes, radii, the type scale and spacing.
  - `theme.js` sets `--neu-c-*` from it, with no values of its own any more.
  - The design canvas's generators (`gen/tok.py`) read the same file.
  - Every new board (iPad, desktop, the big-screen and screen-off boards) is written against `var(--neu-*)` and carries one `:root` block from the file. Light mode swaps that block. A check fails a board that still has a raw color.
- **New tokens:** `night` (screen-off ground: dark `#0C0C0C`, light `#FFFFFF`), `dim`, the dot and key surfaces, and the `*-rgb` triplets for glows.
- **Test:** `theDepthLookWearsTheCanvasTokens` reads the JSON. Both themes must carry the same keys.
- **Not yet tokenized:** the 300 older phone boards (their generators still write literals; they convert as each is touched), and `neu.css`'s radii and type sizes (next).
- **Copy contrast, both themes (owner, 9:21 AM):** every text token clears 4.6:1 on the plate, a well and the screen-off ground, dark and light (`theDepthLookCopyReads.test.mjs` computes it).
  - Raised to pass: dark `faint`/`dim`/`hint` (were 4.2, 3.5 and 2.1:1, now `#838991`); light `faint`/`dim`/`hint` (4.0, now `#5D636C`) and `ok` (4.1, now `#1B7047`).
  - New `accentInk` token: light `#1762B7` for blue text. The light accent `#2F86E8` read 3.0:1 as text.
  - Under the flag, `--steel`/`--steel-soft` (links, blue words) take `accentInk`, and the app's `--faint`/`--ink-soft` take the canvas's text tokens.
  - LEDs, the lit lip and the glow keep `accent` and `warnLight`, which are lights, not text.
- **Light is never brown (owner, 9:44 AM):** light `warn` text moves from `#8A4F06` (it read brown) to `#AD3F00`, a clear deep orange at 4.6:1 on the well. Amber lights stay `#F0A12E`. The test now fails any light token with a warm hue at low lightness.

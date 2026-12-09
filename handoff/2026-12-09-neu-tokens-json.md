## December 9, 2026: one token file for the depth look, the app and the canvas (branch `neu-tokens-json`)

Owner, 9:09 AM: "Make sure we're tokenizing as we build."
- **`hostv2/src/neuTokens.json`** is the one source for the depth look: colors (dark and light), shadow recipes, radii, the type scale and spacing.
  - `theme.js` sets `--neu-c-*` from it, with no values of its own any more.
  - The design canvas's generators (`gen/tok.py`) read the same file.
  - Every new board (iPad, desktop, the big-screen and screen-off boards) is written against `var(--neu-*)` and carries one `:root` block from the file. Light mode swaps that block. A check fails a board that still has a raw color.
- **New tokens:** `night` (screen-off ground: dark `#0C0C0C`, light `#FFFFFF`), `dim`, the dot and key surfaces, and the `*-rgb` triplets for glows.
- **Test:** `theDepthLookWearsTheCanvasTokens` reads the JSON. Both themes must carry the same keys.
- **Not yet tokenized:** the 300 older phone boards (their generators still write literals; they convert as each is touched), and `neu.css`'s radii and type sizes (next).

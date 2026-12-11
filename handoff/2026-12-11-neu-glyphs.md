## 2026-12-11 · neu-glyphs · glyph weight from the canvas token

Compared the canvas Glyphs board (16 grid, 1.3 stroke) with `hostv2/src/glyphs.jsx`: the path geometry of every shared glyph (guests, the spread, money, hiring, space, seating, checklist, calls, risks, rain, make-it-yours, ask, calendar, messages, co-hosts, split) is identical. The one difference was weight: the registry draws at 1.5 and nothing read `neuTokens.json` `glyph.stroke` (1.3).

- `theme.js` emits `--neu-gl-stroke` / `--neu-gl-stroke-mark` from the token.
- `neu.css` (appended): `[data-neu] .gl` takes the token; tick 1.8 and chevron/caret 1.6 keep their own weights, as the token file says.
- Not changed: the registry itself (the app without `?neu=1` is untouched), the weather glyphs, `.rsheet`.
- Not driven on a device. Check a key's glyph beside the canvas board.

# Marking helpers in Guests: two options (mocks only, no app code)

Static HTML (`board.html`, params `vp=390|820`, `theme=dark|light`, `opt=both|1|2`) using the values in `src/neuTokens.json` and the shapes in `src/neu-guests.css`. `render.mjs` makes the PNGs and `measurements.json`. Made-up names, @example.com.

- Option 1: a 20px neutral badge with a tool glyph at the chip's bottom-right (the Maybe dot keeps the top-right), the same mark on list rows, second line "Helping · ..." or "Bringing · ...", and a Helping key (with the glyph) in the filter keys.
- Option 2: no glyph; chips stay clean; the second line says it; a "Helping (4)" toggle under Find.

Boards: `board-390-dark.png`, `board-390-light.png`, `board-820-dark.png`, `board-820-light.png` (Option 1 above Option 2). Single screens: `opt{1,2}-{390,820}-{dark,light}-{tokens,list,sheet,sheet-new,820}.png`.
Screens: a helper who replied Yes (Dana), someone bringing a dish (Priya, Marcus), "Someone new" helper-only (Sam: dashed chip, no reply, "Not counted"), detail with "Helping with" and "Message about their part".

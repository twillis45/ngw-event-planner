# hostv2 Guests kit — accessibility floors incl. text contrast (006820cb)

Probe: `livecheck/kit-floors-0068.cjs` (now also checks text contrast; `W`/`H` env for size; `ONLY=` to pick pages;
`SEED_LOWC=1` plants two faint lines as a self-test). Runs: this folder = 390×844 touch, `../kit-floors-c1194` = 1194×834 touch.

Contrast rule: WCAG AA, 4.5:1 for body text, 3:1 for large text. Colours go through a canvas so oklch/color() values
and see-through layers are handled; text over images or gradients is skipped.

| Page / sheet | 390 controls | 1194 controls | Unnamed | <44px | <12px | Sideways | Low contrast |
|---|---|---|---|---|---|---|---|
| Guests list | 22 | 39 | 0 | 0 | 0 | 0 | 0 |
| One-guest sheet | 20 | 39 | 0 | 0 | 0 | 0 | 0 |
| More / Add / Import / Nudge | 6 / 2 / 3 / 2 | same | 0 | 0 | 0 | 0 | 0 |
| Invite / Design / Updates | 19 / 18 / 2 | same | 0 | 0 | 0 | 0 | 0 |

Dark and light are identical. Self-test: planted #777 on #888 (1.26:1) and oklch(0.5 0 0 / 0.3) were both reported
in both themes, so a zero is a real zero.

Correction to my first pass: an earlier version parsed colours with a number regex and reported 1.00–1.27 ratios on
readable text (e.g. "Reply", "Meal"). The screenshots showed it readable; the parser was wrong, not the app.

Still not covered: input placeholder contrast, focus order, what a screen reader announces.

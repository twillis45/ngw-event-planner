# Rail scroll jump and the clipped Ask label (2026-12-15)

Builder record, branch `neu-rail-scroll` (off `origin/neu-preview`). Owner report 12/15 19:03, screenshot of the rail scrolled to its More group:
"some tiles when pressed scroll to top of panel", a stray native tooltip "Messages", and the label "Ask No Guesswork" cut to "Ask No / Guesswo".
The builder does not score this work.

## 1. Reproduction (spec first, red)

Spec: `hostv2/e2e/aRailPressKeepsItsPlace.spec.mjs`. The rail's tiles are one list in a panel that scrolls on its own
(`.srail-g:has(.srail-prog)`, `overflow-y:auto`). For every tile the spec centers the tile in the panel, records `scrollTop`, presses the tile, waits,
and records `scrollTop` again, plus whether the tile is fully inside the panel and whether the panel and tile are the same DOM nodes (probe attributes).
Couples Trip and Brunch, 1440x900 (mouse, Enter, Space) and 1180x820 (touch tap, Enter). 820x1180 draws no rail (asserted).

**Clean presses (Escape closes the previous sheet before each press): no repro.** All 19 (Couples Trip) and 21 (Brunch) tiles hold `scrollTop`
within 1px by every input. So the jump is not the press alone.

**Chained presses (a sheet from the previous press is still open, as the owner uses it): reproduced.** Couples Trip, 1440, mouse, before the fix
(`scrollTop` before -> after, panel `max` 346):

| tile | before | after | tile in view |
|---|---|---|---|
| decisions (Calls) | 164 | 0 | no |
| meaning (Make it yours) | 346 | 0 | no |
| cohosts | 346 | 0 | no |
| ask | 346 | 0 | no |
| help (Stuck?) | 346 | 0 | no |
| settings | 325 | 0 | no |
| all 13 other tiles (datetime ... family) | unchanged | unchanged | yes |

Brunch and the sample event were run chained too. The tiles that jump are the ones whose previous sheet's opener tile (the tile pressed before) is
out of view above the panel's current offset; tiles pressed right after a neighbor in view do not move (risks, messages, split, family).

## 2. Cause

Not a remount (the probe attributes on the panel and on the tile survived every press), not a `key`, not a route or part change.
`HostShellV2.jsx`, the sheet's focus effect: its cleanup restores focus to the tile that opened the sheet, `opener.focus()`. When another tile is
pressed the open sheet's cleanup runs first, and a `focus()` with no `preventScroll` makes the browser scroll the panel to bring the OLD opener tile
into view. With the panel scrolled to More and the old opener far above, the panel scrolls up to it (to the top in the measured cases). The tile
pressed is then out of view. The "Messages" tooltip in the screenshot is consistent: the old opener (Messages) lands under the resting pointer
and the browser shows its `title`.

## 3. Fix, at the shared source

`opener.focus({ preventScroll: true })` in that one cleanup. The selected tile (pressed in, 3px bar, accent ink) is untouched.
After the fix, chained, Couples Trip 1440: every tile holds `scrollTop` and stays in view, except Stuck? which ends 21px higher (346 -> 325):
the legend's lines change when no tile is "this one", the panel's content gets shorter, and the browser clamps. The spec now checks against
`min(before, the panel's new end)` and records `maxAfter` so a clamp is told from a jump.

## 4. The clipped label

Cause: the key is `keyWord(label)`, the first part of the label split on a comma or ampersand, so "Ask No Guesswork" was the key. The rail tile
(`white-space:normal; overflow-wrap:anywhere`) broke it to "Ask No / Guesswo / rk" and the third line fell outside the tile.
Fix at the one source: `KEY_WORDS` in `neuMode.js` gets `[ASK_LABEL]: 'Ask'` (the label itself comes from `ASK_LABEL`, not retyped). The full
name stays on the button's accessible name, its title and the sheet's title. The board YP1-D's More group already says "Ask". The Your plan page and
the rail share `keyWord`, so both change together. Unit test `hostv2/test/anAskKeyFitsItsTile.test.mjs`.
The spec's label test measures every key's `scrollHeight`/`clientHeight`/`scrollWidth`/`clientWidth` and how far the label spills out of its tile, at 1440, 1180, 820 and 390,
Brunch, Couples Trip, Wedding.

## 5. The stray "Messages" tooltip

Each rail tile has `title={r.label}`; the visible key is a short word, so the title carries the full name. It is the browser's hover tooltip for the tile
under a resting pointer after the panel jumped, not a tooltip that survives a pointer move. No change to the title.

## Side by side (More group, 1440)

`hostv2/review-artifacts/rail-scroll/sidebyside-more-1440.png`: BOARD (YP1-D) | BUILT before (the owner's own capture, light theme, scrolled panel)
| BUILT after (dark, panel scrolled to the bottom). Script: the last test in the spec. Read: the board's More group is four keys ending "Ask"; the
before shows "Ask No / Guesswo" with a third line cut and the "Messages" tooltip above More; the after shows "Ask" on one line, six keys, Settings
last. (After is dark and before is light; the before was not re-shot from an old build.)

## Not verified

See the builder report in `handoff/2026-12-15-neu-rail-scroll.md`.

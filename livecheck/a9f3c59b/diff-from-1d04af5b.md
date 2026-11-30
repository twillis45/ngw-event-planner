# Live check a9f3c59b (#363 shell S1–S3 behind ?shell=new) vs 1d04af5b — 2026-11-29, EST

b269394d (#371, What's new) and 957c3707 (#367, ?parts=new) also went live during this pass. The full-pass probes ran across those builds, and both leave the default unchanged.

## Regressions
None.

## With ?shell=new
- **shell-362 at 390:** the bar reads Next step · Your plan · The Day · After. All 19 Your plan rows open and Back returns. 0 page errors, no floor issues.
- **834:** the iPad sidebar sits behind a menu button (300px). It's hidden and inert until opened.
- **1194:** the sidebar is always shown (260px).
- **shell-363, 834x1194 and 1194x834:** all 27 sidebar rows open with Enter, and Back returns (badRows []).
  - Keys work: ArrowDown, `/` for Find, Esc. 0 page errors, no unnamed or small controls, no sideways scroll.

## Without the flag
- shell-363 with no flag: the old bar at 834, no sidebar, no tabs, and `/` opens nothing.
- run.cjs: 0 failing steps. Every other probe matches 1d04af5b, and sheets-esc is still at its 13-BAD baseline.
- calics ok. It differs only by the date, because the clock passed midnight UTC.
- palette-361: all 12 hostv2 cases ok.

## Expected changes
- What's new: the newest entry is "Your calendar reminds you at 9 AM" (b269394d).

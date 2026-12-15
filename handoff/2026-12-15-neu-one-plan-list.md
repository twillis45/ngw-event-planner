## 12/15 neu-one-plan-list: one list for the sidebar tiles, the Your plan page and the phone tab

Branch `neu-one-plan-list` (pushed, fast-forward only). Record: `docs/audits/2026-12-15_ONE_PLAN_LIST.md`.

- Root cause: two renderers of `sectionGroups()`. The rail hid every group after the first (`neu-vp-shell.css:60`), cut keys at " & " ("Space & helpers" became "Space"), and the grid is hidden on Your plan (`:89`). Owner's hypothesis (Next step logic differs from Plan) was right.
- Fix: `hostv2/src/planDoors.js` (`planDoorGroups`, `heroDoorId`, `PLAN_STATES`), used by the rail and the page. Wide layouts show every door; phone and upright iPad end the list with More / Fewer.
- Next-up tile now follows the hero ask (`heroDoorId`); queue priority unchanged. `PLAN_NEXT_MARK = false` holds the lifted look.
- Selected tile: pressed in (carve) + 3px left bar + accent ink; every other tile raised, done ones too (done = green dot). One line reverts: `--neu-tile-done-shadow` in `neu-vp-shell.css`. This changes what the owner was told ("done = pressed in").
- Done check: done-green disc, 16px tick, stroke 2.25 (was about 1.1px, green on the well).
- Rail tile region now scrolls inside the rail so Search and the foot stay in view (22 tiles plus legend).
- "Replies" step reads "1 of 5 replied" (`guestPath.js`).
- Spec: `hostv2/e2e/planListsMatch.spec.mjs`, 46 cells; last full run 42 green, the 4 press cells fixed and green on their own rerun; the full file has not been rerun in one pass after the final build.
- Every door opening in the right plate: the spec passed for Brunch and Couples Trip at 1440 and 1180 on current code (no door failed), so no new plate work was needed. Not red-proofed against old preview.
- Not verified: neighbor specs (theDesktopNextStep etc.), screenshots opened, the phone one-selected cell in `oneValueEverySurface.spec.mjs`, 1024 to 1179 widths.

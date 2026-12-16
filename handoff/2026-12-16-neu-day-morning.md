## 12/16/2026: The Day, the morning (canvas TD4), rebuilt as its own component (branch `neu-day-morning`)

Owner: "go for the rebuild of the morning screen". Evidence first: `docs/audits/2026-12-16_DAY_MORNING.md` (board read by path, built screen measured at 1440, 1180, 820 and 390, dark and light).

**What moved.** `hostv2/src/NeuDayMorning.jsx` + `hostv2/src/neu-day-morning.css` (new, imported from `neu.css`) draw the board: head (the clock in the `heroPhone` role, doors time, a round More for today key), carved chips, the weather card (unchanged, passed in), "Before guests arrive" as one row per check (done carved, open raised, the one dome dot recipe), the one lit "Up first" key pinned to the foot. `DayPage.jsx` renders it when `neuMorningPage` (= `neuMorning && !morningOpen`); the non-neu path and the opened-moment dial view are untouched. The row press is now ONE function (`pressDayOfRow`, hoisted out of `dayOfCard`), used by the list card and the morning's rows. The count is `rows.filter(done).length of rows.length` over the same `dayOfList` rows it draws.

**Rain risk once.** The weather card owns it. The "Weather plan" row keeps its label and its saved-plan state (the dot) and no longer carries the advice as a second line (the detail is its `title`).

**Tests.** `e2e/theMorningIsRebuilt.spec.mjs` (census, rainOnce, count, oneLit, doors, dots, ink, fits at 1440/820/390 dark and light, row focus rings, rows are doors, and a red-proof per check); `e2e/_dayMorningAudit.spec.mjs` and `_dayMorningSideBySide.spec.mjs` are capture tools (skip unless `DM_AUDIT=1` / `DM_SBS=1`). Source tests updated for the moved strings: `test/theDayListHoldsOnTheDay.test.mjs`, `test/theLiveDayIsTheDial.test.mjs` (3 other failures in that file are pre-existing).

**Traps.** (1) pwslot serializes on slot 0 while another builder's orphaned `vite preview` servers (done-mark worktree, ports 5333 to 5388) hold slots 1 and 2's ports; queue was 20+ deep. (2) `playwright.dm-old.config.mjs` is my own config: one web server, `--outDir $DM_DIST`; do not use for anything else. (3) The weather card (`dayWeatherCard`, HostShellV2) is shared with the day-before plan and still carries advice, a check and a note key under the line; the board draws only a door. Left as is.

**Open.** See the final report for what was and was not verified.

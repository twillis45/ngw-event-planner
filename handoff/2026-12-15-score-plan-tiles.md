## 12/15 score-plan-tiles: independent score of plan tiles, door plates, calendar legend, status legend (partial, pushed for the cloud session)

Record: `docs/audits/2026-12-15_SCORE_PLAN_TILES.md` (top section "STATE AT PUSH" has the scored items, the pending items and the exact resume commands). Scoring only; no product code touched. Scored commit `bafab878a`, BEFORE `92a16f5e5`.

- Plan page legend is FALSE after the done-tile change: it says "green = done, pressed in", done tiles are raised and only the selected tile is pressed (measured `box-shadow`). Source: `STATUS.done.note` in `hostv2/src/statusLegend.js`.
- The board (YP1-D/IP/phone) draws done pressed in and the lit key raised; the build inverted both.
- Not done yet: spec runs on the AFTER build, plates and calendar reads, contrast of state cues, final scores.

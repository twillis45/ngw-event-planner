## 12/15/2026 - Small slices: one floor for every proportional graphic (`neu-small-slices`)

Owner: "graph can't be represented with the slices this small." Builder record: `docs/audits/2026-12-15_SMALL_SLICES.md`.

- The rule: every slice with money or a guest is drawn at least 2% of its extent, the lift taken from larger slices in proportion, total extent unchanged. One function, `sliceExtents` (`src/lib/sliceFloor.js`), read by the money well (`PartsKitV2.jsx`), `moneyBar`, `budgetOverPanel`, the flat money bar, `ringGradient` and the headcount bar. The well's picture label now names every slice; the "Everything else" fold lists each folded line with its amount (44px rows, opens the line).
- Proof: `hostv2/test/aSmallSliceIsStillDrawn.test.mjs` (red at floor 0), `hostv2/e2e/smallSlices.spec.mjs` (red 36/36 and 12/12 before, green after), composites in `hostv2/review-artifacts/small-slices/`.
- Not reproduced: the owner's own picture as an invisible slice (the fold and the plan's own lines keep the thinnest band at 3.1px). Ask for the screenshot.
- Trap: `smallSlices.spec.mjs` and the composite spec are in `SELF_PINNED` (own viewports). Known red unchanged: `moneyHasOneOwner.spec.mjs:90`; `moneyResearch2026.test.js` fails on `neu-preview` itself.

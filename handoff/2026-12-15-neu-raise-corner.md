## STATE AT PUSH (12/15 15:00, branch neu-raise-corner, from origin/neu-preview bafab878a, then merged with current origin/neu-preview)

Owner: "raised tiles have a sharp corner highlight everywhere. should be tokenized and a quick fix."

DONE (details and numbers in docs/audits/2026-12-15_RAISE_CORNER.md)
- Cause confirmed by layer isolation: the 1px rim was ONE diagonal inset offset (1.41x thick at the corner diagonal). Outer shadows contribute 0 rim excess.
- Fix: `neuTokens.json rim.fan` + `theme.js` (fan of four inset offsets; new tokens --neu-c-rim-hi, -hi-soft, -lo-line, -edge) + 25 literal spellings in neu-states.css / neu-over.css / neu.css moved to the tokens + TOKENS.md row.
- Spec `hostv2/e2e/aRaisedTileHasASmoothCorner.spec.mjs` (kit `cornerKit.mjs`): RED on bafab878a (4/4), GREEN after (4/4). Worst corner excess light 8.4 -> 1.0, dark 28.4 -> 3.0.
- Layer spec `raiseCornerLayers.spec.mjs`, board-vs-built spec `boardVsBuilt.spec.mjs` (composites in hostv2/review-artifacts/raise-corner/ and before/).
- Neighbors: known-red names only, plus `railSelectedIsClear` x6 (same on unfixed) and `lightLipIsClear` x4 (pins the dark box-shadow STRING; the fan respells it; baseline NOT re-recorded).

NOT DONE / OPEN
- The outer white glow (`-7px -7px 14px`) clips to 255 at the diagonal; the board draws the same; left alone (one token if the owner wants it).
- lightLipIsClear baseline re-record (`LIGHTS_RECORD=1`) is the owner's call.
- Carved wells, the -2px lower-right shade rim, WebKit, iPad rotation not measured.
- test/stateIsALightShapeIsDepth.test.mjs does not parse at the base commit (ends inside describe at line 81); I only moved one expectation in it.

RESUME
```
cd <worktree>/hostv2   # node_modules symlinked from scratchpad/verify-money
uptime                 # load < 8
AUTH_BYPASS=false ./scripts/pwslot.sh npm run e2e:build
RC_PHASE=after PWSLOTS=3 PWWORKERS=2 ./scripts/pwslot.sh npx playwright test e2e/aRaisedTileHasASmoothCorner.spec.mjs e2e/boardVsBuilt.spec.mjs e2e/raiseCornerLayers.spec.mjs --project=desktop --retries=0
```
pwslot exits 98 when another run holds the slot ports; retry.

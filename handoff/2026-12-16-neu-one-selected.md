## neu-one-selected: every selected control built by one recipe (froze 12/16/2026 03:17, resume here)

Branch `neu-one-selected` (from origin/neu-preview 07f3c7adc). Full record: `docs/audits/2026-12-16_ONE_SELECTED.md`.

### DONE (checked)
- Static census `hostv2/scripts/selectedCensus.mjs`: selected-state CSS rules recipe/matches/differs/overridden = 5/0/160/41 before, 6/0/135/39 (+7 excepted) after; hand-rolled 201 -> 174 (19 pure press/carve rules deleted). JSX selected sites: 211.
- Recipe `hostv2/src/neu-selected.css` (`--neu-sel`, imported last in `neu.css`); exceptions `hostv2/test/selectedExceptions.json` (tab, shell-tab, switch, checkbox, data-sel-own).
- `test/selectedStateCensus.test.mjs`: 3 passed. Red-proof done: adding `.mini[aria-pressed=true]{background:x}` failed it naming `neu-states.css 14 -> 15`; reverted, green. `test/singleSourceRatchets.test.mjs`: 10 passed (baseline not raised, no new hex).
- One `AUTH_BYPASS=false npm run e2e:build` completed with the recipe in the bundle.

### NOT RUN (every browser step)
- `e2e/everySelectedIsOneRecipe.spec.mjs` (written, wired into `SELF_PINNED`): never run, so never seen red against the preview, never green. Run with `OS_REPORT=1 OS_PHASE=before|after` first to survey (writes `review-artifacts/one-selected/measure-*.json`), then strict, then `OS_REDPROOF=1` (must fail).
- Phase 1b dynamic measure (dead selections, off-recipe treatments), BEFORE/AFTER crops (`scripts/oneSelectedCrops.mjs`, never run), neighbor specs (railSelectedIsClear, everyStatusDotIsADome, everySheetKeepsTheCohesionRules, anAmberTileWearsOneAmber; known red: railSelectedIsClear, everySheetKeepsTheCohesionRules, nothingIsUnreadableInLight, theDesktopNextStep:301, everyTapIsFortyFourSquare:272, tripCopyLeak). `theSelectedTileIsOneBlue` does not exist in this tree.
- Likely first fixes: round pucks/dots (`.neu-bx-puck`, `.neu-dial-dot`, `.neu-lc-dot`) need `data-sel-own` + a reason; check the 19 deleted rules render pressed with the bar; group 4 (styles.css) untouched.

### Pre-existing red
`test/everyBarReadsTheBarToken.test.mjs`: `space-sheet.css .nsp-segkey[aria-pressed="true"] -> inset 3px 0 0 var(--steel-soft)`.

### Owner decisions
Tabs and bottom-bar keys: stay pressed-in with the blue light and no left bar (exception)? Round pucks: bar crescent or an exception? "Every unselected option raised" is unmeasured.

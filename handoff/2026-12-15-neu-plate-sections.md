## STATE AT PUSH (updated December 15, 2026, 2:20 PM): branch neu-plate-sections

Green: `everyPlateIsFilled` 8 of 8 (was 8 of 8 red on the baseline). `everyDoorHasAPlate` 8 of 8 after one narrowing: its "invented steps" check now counts only path steps (`[data-step][data-state]`), because the new "On this page" rows carry no state; a Start to finish path on a step-less door would still fail it. Regression run of everyDoorHasAPlate, planListsMatch, theDesktopNextStep, everySheetKeepsTheCohesionRules: only failures were theDesktopNextStep sidebar 1440/1180 (known red) and everyDoorHasAPlate (fixed above). Composites: 125 files in `hostv2/review-artifacts/plate-sections/` (BEFORE|AFTER and BOARD|BUILT; boards are dark phone pages, dark only). Audit: `docs/audits/2026-12-15_PLATE_SECTIONS.md` (table, results, owner calls) and INDEX row. Not verified: phone/upright iPad, WebKit, light BOARD composites. Tracked review-shots PNGs modified by test runs are deliberately not committed.

Older state (superseded, kept for the record):

### 1:40 PM

Done and committed: step-less doors (Messages, Split, If it rains, Family, Co-hosts, Feeling stuck?, Settings, Your days) list their page's real sections on the right plate ("On this page"), read from one function, `hostv2/src/plateSections.js` (`plateSectionsFor`). Each page draws its headings from the same constants (`updatesSections.js`, `SPLIT_LABEL`, `FAMILY_LABEL`, `RAIN_LABEL`, `STUCK_LABEL`, `daysPlanLabel`). Rows are non-interactive; the Open key is the one door. One CSS rule in `neu-dp.css` sizes the plate to its content (owner call). Ask, Pass, Calendar, Money, lodging have no sections of their own and keep their single line.

Red / unfinished:
- `everyPlateIsFilled` last full run: 8 of 8 failed, but only on (a) Co-hosts row "Who plans with you" not on the full page (the page's headline text is drawn by the Eyebrow/BigValue of `cohostsHeadline`; the figure, not the label, is on screen in the Open sheet: re-check what the page really shows and fix the row or the gate), (b) Trip "days" had 0 rows (fixed after that run in `plateSections.js`/`HostShellV2.jsx`, rebuilt, NOT re-run), (c) Trip "split" had 1 row (the spec now allows the single honest row; not re-run).
- Regression specs not yet run: everyDoorHasAPlate, planListsMatch, theDesktopNextStep, everySheetKeepsTheCohesionRules.
- BEFORE|AFTER composites: `e2e/plateSideBySide.spec.mjs` written, run queued (`plate-shots.log`), no PNG produced yet. Baseline served from a worktree built at origin/neu-preview bafab878a on port 5871.
- BOARD|BUILT: boards read from canvas Xs2NMYKQ9LpKQv4iwF2nUv (SD1 Messages, MN5 Split, TA3 rain, FM1 Family, CO1 Co-hosts, DY1 days, NV5 Settings, PS1 Pass, HP1 Stuck, LD1 lodging, CK1 checklist, YP1-D desktop plan). Copies and a headless render recipe (support.js = the canvas's dc-runtime.js; 390x844 clip) are in `hostv2/review-artifacts/plate-sections/boards/`. The `board vs built` tests are in the side-by-side spec, never run. All these boards are 390-wide phone pages, not right plates; only YP1-D is a desktop plan. Departures not yet written up.
- Docs: `docs/audits/2026-12-15_PLATE_SECTIONS.md` has the door table only; no composites, no results, no INDEX.md row yet.

Resume (from `hostv2/`, worktree with node_modules symlinked):
1. `AUTH_BYPASS=false ./scripts/pwslot.sh npm run e2e:build`
2. `ROWS=1 PWSLOTS=3 PWWORKERS=2 ./scripts/pwslot.sh npx playwright test e2e/everyPlateIsFilled.spec.mjs --retries=0 --project=desktop`
3. Same runner for everyDoorHasAPlate, planListsMatch, theDesktopNextStep, everySheetKeepsTheCohesionRules; compare failing names to the known-red list.
4. `PLATE_SHOTS=1 PLATE_BEFORE_URL=http://127.0.0.1:5871/ ./scripts/pwslot.sh npx playwright test e2e/plateSideBySide.spec.mjs --project=desktop` (the before server needs a dist built from origin/neu-preview: `python3 -m http.server 5871 --bind 127.0.0.1` in its `hostv2/dist`).

BOARD-vs-built status: boards fetched and read; one (SD1) rendered headless and opened; composites not produced.

## STATE AT PUSH (12/15 14:35): branch `neu-dot-dome`

**Done**
- One dome recipe for every status dot in the Plan section: `neuTokens.json` `dot` block, `theme.js` (builds `--neu-dot-bead`, `--neu-dot-<state>`, `--neu-dot-<state>-shadow` from statusLegend STATUS), `src/neu-dot.css` (selector lists only; imported last in neu.css). Done, amber, blue and grey tile dots, `.neu-light`, legend swatches, plate marks, inline status dots, day preview dots.
- Spec `hostv2/e2e/everyStatusDotIsADome.spec.mjs` (+ shared `e2e/dotDomeFixture.mjs`, registered in SELF_PINNED). Red-proof: on the old build the spec could not even find `--neu-dot-min-delta`; the old sidebar done dot measured delta 0.000, grey -0.101.
- Side-by-side script `hostv2/scripts/dotSideBySide.mjs`; PNGs in `hostv2/review-artifacts/dot-dome/` (BEFORE|AFTER, strips, BOARD|BUILT).
- Doc `docs/audits/2026-12-15_DOT_DOME.md` (inventory, numbers, board finding, owner calls).

**Red / unfinished (updated 14:35)**
- `everyStatusDotIsADome.spec.mjs`: 4 passed (light and dark, 1440 and 390). Plate step marks: no seeded section draws a `.mark` in this build, so they are a recorded gap (selectors in neu-dot.css untested).
- Same six specs on this branch: 71 passed, 6 failed, all `railSelectedIsClear` (4 "selected rail row and plan tile are clear", 2 "turning the iPad"): "indicator vs every unselected sibling >= 3 (is NaN)". The SAME six fail on the old preview build (`origin/neu-preview` dist), so not caused by this change, and not on the known-red list. planListsMatch, litKeyPulses, lightLipIsClear, theCalendarHasALegend, everyDoorHasAPlate all green.
- vitest: gradientDoctrine (2) and everyBarReadsTheBarToken (1) red before and after (same names).
- ~45 non-section dot selectors (money, hiring, vendor card...) are not on the recipe yet. The Calendar late ring stays a ring (owner call).

**Resume**
```
cd hostv2
AUTH_BYPASS=false scripts/pwslot.sh npm run e2e:build
PWSLOTS=3 PWWORKERS=2 scripts/pwslot.sh npx playwright test e2e/everyStatusDotIsADome.spec.mjs --project=desktop --retries=0
# the other six: planListsMatch railSelectedIsClear litKeyPulses lightLipIsClear theCalendarHasALegend everyDoorHasAPlate
# side by side (needs a dist of origin/neu-preview as --before):
node scripts/dotSideBySide.mjs --before <old>/hostv2/dist --after dist
```

**BOARD vs built**: done. `sidebyside-board-NV1-dark-{tile-needs,lit-now,tile-open}.png` (tile-done missing: the board's green dot is not matched by the script's selector). The board's dots are flat discs with glows (no dome); the build keeps the board's 7px size and glow strengths and adds the lit-key bead's dome. The board is dark only. The open-dot board crop grabbed the wrong element (a timeline node).


## STATE AT PUSH (12/15 13:45): branch `neu-dot-dome`

**Done**
- One dome recipe for every status dot in the Plan section: `neuTokens.json` `dot` block, `theme.js` (builds `--neu-dot-bead`, `--neu-dot-<state>`, `--neu-dot-<state>-shadow` from statusLegend STATUS), `src/neu-dot.css` (selector lists only; imported last in neu.css). Done, amber, blue and grey tile dots, `.neu-light`, legend swatches, plate marks, inline status dots, day preview dots.
- Spec `hostv2/e2e/everyStatusDotIsADome.spec.mjs` (+ shared `e2e/dotDomeFixture.mjs`, registered in SELF_PINNED). Red-proof: on the old build the spec could not even find `--neu-dot-min-delta`; the old sidebar done dot measured delta 0.000, grey -0.101.
- Side-by-side script `hostv2/scripts/dotSideBySide.mjs`; PNGs in `hostv2/review-artifacts/dot-dome/` (BEFORE|AFTER, strips, BOARD|BUILT).
- Doc `docs/audits/2026-12-15_DOT_DOME.md` (inventory, numbers, board finding, owner calls).

**Red / unfinished**
- The spec is not yet green: plate step marks (`.mark.s-*`) were not found in the seeded plan (premise assertion "the plate shows step marks"); the last full run was blocked by another agent holding port 5244 (pwslot slot 0). Nothing else has been run: planListsMatch, railSelectedIsClear, litKeyPulses, lightLipIsClear, theCalendarHasALegend, everyDoorHasAPlate.
- TOKENS.md not yet updated ("change a status dot in one place"); docs/audits/INDEX.md row added.
- ~45 non-section dot selectors (money, hiring, vendor card...) are not on the recipe yet.
- The Calendar late ring is left a ring (owner call).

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


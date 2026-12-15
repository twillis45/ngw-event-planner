## STATE AT PUSH (12/15/2026 15:55, merged with origin/neu-preview 6322a30bf)

Branch `neu-lodging-find`. Step 2 "Go look" is redesigned and built; the doc is `docs/audits/2026-12-15_LODGING_FIND.md`.

- Done and measured: one-line "Step 2 of 5 · Go look" with five shared `.neu-light` dots on 44px keys; doors and paste field above the fold at 1440x900 and 1180x820 (door at 390); requirements as rows with "N of M", top 3, "Show all N"; calm venue notice card with a 44px key; two-column wide layout with a "What you brought back" panel; "The venue:" copy from `stayWords`. Redesign spec: 66 failed / 14 passed on the old build, 76 passed / 4 failed on the first new run; the 4 (light dot contrast) became check 11 under `test.fail` (shared blue 2.16:1, owned by the dome recipe).
- Neighbors (desktop project, 310 tests, pre-merge build): 276 passed, 32 failed, 2 skipped. Failures: `theDesktopNextStep` sidebar 1440/1180 (known red), `everyCtaLandsOnItsFieldWithTheHalo` (29, identical on the unchanged build), `theRegionSaysWhatItAsks:120` (identical on the unchanged build).
- After the merge: rebuilt clean; the combined Playwright run did not run (port 5233 held by another agent's `vite preview` from `rescore-plan-wt`; three pwslot refusals). Rerun it first. The 29 `everyCtaLandsOnItsFieldWithTheHalo` and `theRegionSaysWhatItAsks:120` failures are identical on an unchanged build, so not mine.
- Not done: booked-stage label wrap and the other four steps' step-specific defects (listed in the doc as follow-ups); LD3 board composite; light and wide boards do not exist.
- Board exists: LD1 (dark, 390 only). Composites in `hostv2/review-artifacts/lodging-find/`.

Resume: `cd hostv2 && AUTH_BYPASS=false scripts/pwslot.sh npm run e2e:build`, then `PWSLOTS=3 PWWORKERS=2 scripts/pwslot.sh npx playwright test e2e/theLodgingFindScreenIsRedesigned.spec.mjs --project=desktop --retries=0`. Captures: `LF_PHASE=after LF_STEPS=find,town,weigh,pick,booked ... e2e/lodgingFindShots.spec.mjs`, then `python3 scripts/lodgingFindSideBySide.py`.

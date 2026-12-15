## 12/15/2026: independent re-score of splash, lodging, flights, money (branch `rescore-misc`)

Scored `origin/neu-preview` `6322a30bf` against the first score (`bafab878a`, `docs/audits/2026-12-15_SCORE_MISC.md`). Scorer built none of it; fixed nothing. Record: `docs/audits/2026-12-15_RESCORE_MISC.md`.

- Scores: splash 6.5 FAIL, lodging 5.0 FAIL, flights 8.1 PASS, money 7.8 FAIL (narrow). Nothing built for these four since the first score, so every prior finding is STILL OPEN; `neu-lodging-find` has not merged.
- Verified in a browser this time: "Is anyone traveling in?" on create, the occasion note's copy button (copies exactly the shown text), typed share and deposit only, no lodging lookup on the booked stage.
- Edge crispness (Money and Flights plates, DPR 1 and 2): hairline is 1 px wide in both themes; dark right edge peak/face 1.13-1.14 vs light 3.3-3.4; top and corner comparable. Not a blur defect. Agrees with `rescore-plan` and `corner-radius`.
- `flightsTopOfScreen:235` fails 5 of 5 here; probe shows it is the spec (45 Tab presses wrap on a 44-stop iPad portrait page), not a product defect. Suites: 1,110 passed, 11 failed (`moneyHasOneOwner:90` known-red x7; `lodgingFixesL11Arrival:8` and `L6Town:33` on tablet and landscape are NOT on the known-red list, cause unproven).
- Files: `hostv2/e2e/rescoreMiscRulings.spec.mjs`, `rescoreCrispness.spec.mjs` (edge hairline numbers from pixels), `rescoreTabProbe.spec.mjs`, `scoreMiscShots.spec.mjs` (copied from the first score), `hostv2/review-artifacts/rescore-misc/` (`composite.mjs`, 24 board|built composites), boards in `hostv2/review-artifacts/score-misc/boards/`.
- Traps: the shared dist makes a second Playwright run fail with "port 5233 already in use" when slot 0 is taken; `pwslot.sh` slots avoid it. Run Playwright only while 1-min load is under 8.

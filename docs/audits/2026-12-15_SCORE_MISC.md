# Independent score: splash, lodging, flights, money (score-misc)

## STATE AT PUSH (12/15/2026 13:45, partial; the score is not final)

Branch note: a local branch named `score-misc` already exists in another worktree (`spt-after`, an unrelated earlier scoring session, unpushed), so this work is on `score-misc-splash-lodging-flights-money`. Scorer: independent, did not build any of this. Commit scored (AFTER): `bafab878a` (origin/neu-preview tip at 13:10). Bar this go-round: 8.0 ships to preview.
Method per the coordinator's correction (13:21): BOARD (canvas Xs2NMYKQ9LpKQv4iwF2nUv, `.dc.html` rendered headless, dark only) next to BUILT (current preview), same viewport and theme; BEFORE/AFTER is secondary.

Done so far
- Worktrees and local builds (`AUTH_BYPASS=false npm run e2e:build`, one at a time): AFTER `bafab878a`; BEFORE splash `a0ddefb0a` (parent of `e188588a8`), lodging `0f7849681`, flights `5bbb3f63a`, money `f7e6c452c`.
- Capture spec `hostv2/e2e/scoreMiscShots.spec.mjs` (80 cells: splash 24, lodging 24, flights 24, money 8). AFTER run complete, 0 `.err`. Shots and measurements: `hostv2/review-artifacts/score-misc/shots/after-*.json` (PNGs are in the local worktree and in the composites; they are not committed, 34 MB).
- Boards rendered: WL1, LD1, LD3, FD1, FD2, FD8, FD9, MN-D, MN-IL, MN7, YP1-D, YP1-IP (`boards/`). Composites `composites/sidebyside-board-<id>-<theme>-<size>.png` made by `composite.mjs`.
- Splash leaders scan (Mobbin, web, one query, limit 6, images opened): Pinterest https://mobbin.com/screens/e389dcd5-18d6-4b85-92e6-335e8aa5029d, Threads https://mobbin.com/screens/05d0196d-44cc-4f9e-a189-d9883bb77e9b, ClickUp https://mobbin.com/screens/814e2e4d-8b9b-4bbe-8bd9-5071efa96d4b, Posh https://mobbin.com/screens/7707d14f-3802-47ff-9043-512925ef479e, Todoist https://mobbin.com/screens/3113cad1-0b34-4f0b-b082-83c1dbb3ed61, Leonardo AI https://mobbin.com/screens/f5320c0e-b16a-4c01-b66c-3c71b581ed81. Properties: (1) one mark on the exact center of the viewport; (2) the mark is small (about 40-60 px, under 10% of the width); (3) one flat ground, no copy beyond an optional "from" line; (4) transient, quiet motion.
- Board map: splash has NO board (only WL1, the 390 phone welcome); lodging step 2 "Go find some places" IS drawn (board LD1 "Go look", 390 only; no desktop or iPad lodging board); flights FD1 (1440), FD2 (1440 drafts), FD8/FD10 (820), FD9/FD11 (1180); money MN-D (1440), MN-IL (1180), MN7 (390), YP1-D, YP1-IP; NO iPad-portrait money board.

Provisional observations (opened images; numbers from the JSON), not yet scored
- Splash at 1920x1080 and 2560x1440: the splash is a fixed 1280-wide card pinned to the top of the window (y 8, about 924 high); at 2560x1440 about 500 px of empty ground sits under it. The lockup is centered inside the card, the card is not centered in the viewport. Mark is 153.6 px at 1440, 1920 and 2560 (capped), so 8% / 6% of the viewport width at 1920 / 2560. Reduced motion respected (0 running animations; 7 with motion). The leaders' marks are small and centered on the viewport.
- Lodging "Go find some places" at 1440: the three doors (Airbnb, Vrbo, Hotels) and "Paste what I copied" are not in the first viewport; a 7-item "WHAT THE HOUSE NEEDS" list is. LD1 draws the title, the three door keys and one CTA in the first screen. Right third of the page empty; "The party:" copy; bare underlined links; caps kicker.
- Flights desktop compare (FD1 vs built): structure matches the board (one row per fare, tab strip carrying answers, right panel "Flights in Your money", "Use this one" per row); departures to be listed with numbers.
- Money desktop: the first composite pointed at the wrong built screen (Your plan); fixed to use `money-page-*` shots; composites regenerated.

Not yet done
- BEFORE runs (background script `scratchpad/sm-before-run.sh`; results land in `shots/before-*`): splash, lodging, flights, money.
- BEFORE|AFTER composites; reading every composite; measurements (contrast, tap targets from the JSON `small` arrays); money numbers agreement (`agree` and `moneyHits` in `after-money-*.json`); the known-red spec run (`PWSLOTS=3 PWWORKERS=2` while load < 6) on the AFTER build.
- Lodging 12/14 rulings in code (partly read: `TRAVEL_QUESTION = 'Is anyone traveling in?'` in `src/lib/destinationAsk.js`; the stay page says "You collect these yourself, through your own payment app. This app does not take or track payments." at `LodgingCockpit.jsx:3332`; no new lookup found by grep of the cockpit; the paste-unfurl lookup predates the ruling).
- Final scores, corrections table, ranked fixes, bless verdict.

Resume (from a checkout of origin/neu-preview at `bafab878a`, node_modules linked)
```
cd hostv2 && AUTH_BYPASS=false ./scripts/pwslot.sh npm run e2e:build
SM_TAG=after SM_OUT=$PWD/review-artifacts/score-misc/shots PWSLOTS=3 PWWORKERS=2 ./scripts/pwslot.sh npx playwright test e2e/scoreMiscShots.spec.mjs --project=desktop --retries=0 --reporter=line
# SM_TAG=before in a worktree at a0ddefb0a (-g splash), 0f7849681 (-g lodging-), 5bbb3f63a (-g flights-), f7e6c452c (-g money-); copy scoreMiscShots.spec.mjs, flightsBuildKit.mjs, lodgingFixesSeed.mjs, oneValueKit.mjs into its e2e/
BOARD_DIR=<dir of the canvas project/*.dc.html> node review-artifacts/score-misc/composite.mjs
```
Use `~/.local/node20/bin/node` (the brew node is broken: missing libsimdjson).

## Scores

Pending (see above).

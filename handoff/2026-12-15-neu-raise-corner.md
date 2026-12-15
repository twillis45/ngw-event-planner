## STATE AT PUSH (12/15 13:40, branch neu-raise-corner, from origin/neu-preview bafab878a)

Owner: "raised tiles have a sharp corner highlight everywhere. should be tokenized and a quick fix."

DONE
- Reproduced on the real build (local `AUTH_BYPASS=false npm run e2e:build`, neu light, 1440x900, DPR 4). Rail tile (r=20) and big plate (r=34) top-left corner crops, read by ray sampling from the arc center: the white 1px rim is 1 css px thick on the straight edges (255 then 233) and 2 consecutive px at 210-240 degrees (255, 255), and the outer white glow beside it is 250 on the diagonal vs 246 on the straight edge. So the rim and the glow merge into one bright blob at the diagonal.
- CONFIRMED layer (by geometry and pixel ray samples; the one-layer-at-a-time isolation run is NOT done): the rim token. `neuTokens.json rim.*.raise` is drawn in `theme.js` as ONE inset offset shadow `inset d d 0 color`. A diagonal offset is d thick on a straight edge and d*sqrt(2) = 1.41d at the 45-degree point of a rounded corner. Every raised surface uses `var(--neu-c-rim-raise)` (28 sites; neu.css --neu-raise, --neu-raise-sm, --neu-lit, ...), so it is everywhere.
- The design canvas board YP1-D draws the SAME recipe (`.rz::after{inset:0;border-radius:inherit;box-shadow:inset 1px 1px 0 var(--neu-edge)}` plus outer 7px/-7px 14px), so the board has the same swell; the fix departs from the board on purpose (owner asked). Board fixtures: hostv2/review-artifacts/raise-corner/boards/.
- NOT the prior attempt's rim.blur token (reverted, wrong element).
- Spec and kit written: hostv2/e2e/aRaisedTileHasASmoothCorner.spec.mjs, hostv2/e2e/cornerKit.mjs (rim mass along arc rays; corner excess <= 6, kink <= 3, luminance*px, DPR 4).
- FIX IN TREE, UNVERIFIED (not built, not measured): `neuTokens.json rim.fan` (four unit vectors 0/30/60/90 degrees) and `theme.js` composes each rim as one inset layer per fan vector, so the hairline is d thick within 3.5% at every angle.

NOT DONE
- BEFORE run of the spec (red) with RC_PHASE=before, then rebuild and AFTER run (green); numbers and shots.
- Layer-by-layer isolation (outer dark / outer light / rim) table; carved wells (done tiles are carved in the board) not yet measured; spec kit uses signed mass, switch to absolute for carved.
- Board-vs-built composites (owner 13:21: BOARD | BUILT, labeled, same viewport and theme; boards YP1-D 1440 and YP1 390, saved in review-artifacts/raise-corner/boards/; the board has only the dark token block, light needs the build's light tokens swapped in).
- TOKENS.md, docs/audits/2026-12-15_RAISE_CORNER.md + INDEX.md row, neighbor specs vs the known-red list, merge origin/neu-preview before final push.

RESUME
```
cd <worktree>/hostv2        # node_modules symlinked from scratchpad/verify-money
uptime                      # load < 8
AUTH_BYPASS=false ./scripts/pwslot.sh npm run e2e:build     # build ONCE
# BEFORE (needs the fix stashed out of the build: `git stash` is shared, so comment out rim.fan use in theme.js, build, run, restore)
RC_PHASE=before PWSLOTS=3 PWWORKERS=2 ./scripts/pwslot.sh npx playwright test e2e/aRaisedTileHasASmoothCorner.spec.mjs --project=desktop --retries=0
# AFTER (fix in tree): rebuild, then
RC_PHASE=after  PWSLOTS=3 PWWORKERS=2 ./scripts/pwslot.sh npx playwright test e2e/aRaisedTileHasASmoothCorner.spec.mjs --project=desktop --retries=0
```
Note: pwslot slot ports were held by other builders' runs; retry on exit 98.

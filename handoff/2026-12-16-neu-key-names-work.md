## Handoff: the lit key names the next work (branch neu-key-names-work), 12/16/2026

Owner rule: the one lit key names the next work (a verb and the thing to decide or make), never the container ("Open the food plan"). Builder record; nothing here is scored.

### DONE (unit/vitest green, pushed)
- Root cause: `lib/partPath.partPath` used the engine's label verbatim; the engine's label for a queue action is the cue's hand-written container verb (phaseProgress CUE_ACTIONS). The part's own act (`FOOD_PART.action`, "Make the 3 menu calls") was discarded.
- One function family: `partPath` (container or empty engine label -> the part's own act), `partPathFor.litKeyFor` (Your plan plate key, `NeuDeskPlan litLabel`; no open work -> raised plain "Open", not lit), `HostShellV2 heroWorkKey` (hero: part act, else `workWords(a.title)`), `phaseProgress.cueActionLabel = workWords(cue label)` (CUE_ACTIONS literals deleted), `CommandCenter` urgent-step tier takes `workWords(step title)`.
- Guard: `hostv2/test/theLitKeyNeverNamesTheContainer.test.mjs` is ZERO outside `hostv2/test/litKeyExceptions.json` (6 named exceptions with reasons + 20 not-key files with evidence); it also asserts the four sinks read the one function. Baseline file deleted.
- Classification: `docs/audits/2026-12-16_LIT_KEY_ZERO.md` (110 literals: 16 R routed and deleted, 6 E, 89 N). Static census: `docs/audits/2026-12-16_KEY_NAMES_WORK.md`.
- Red-green (vitest): `test/theLitKeyNamesTheWork.test.mjs` (3 failed with the fix removed). Red-proof of the guard: appending `actionLabel: 'Open the food plan'` to phaseProgress.js failed naming `src/lib/phaseProgress.js:801`; removing the `litLabel` sink failed the sink assertion. Both restored.
- Jest updated for the removed map: `cueActionCoverage`, `ctaNamesTheAct` (pass). Known red, not mine: ctaNamesTheAct "row arrow", aPartHandsOver, callsAndChecklistAreKeysAndLights (empty suite), audits:index duplicates, theLitKeyIsOneList.

### BROWSER (partial, from `kn-logs/all2.log`; ground truth, BEFORE build = origin/neu-preview at 07f3c7adc)
- BEFORE census landed for all five families (census-before.jsonl, 233 pages). It reproduces the owner's finding: at 1440 every Your plan tile's plate key says "Open" on every page with open work (couples, group, retreat, cookout, wedding); Food pages show two lit keys ("Open" plus the page's own); Money, Risks, Seating likewise. The couples/group trips and the retreat at 390 stopped at the lodging row (the cockpit navigates away; the spec then hung 10 minutes each). Fixed in the spec since (goto, not reload; 180 s timeout).
- AFTER run was in flight against `dist-after` = the first fix only (partPath + plate key + hero), NOT the zero change (cueActionLabel/workWords). Its result is in `kn-logs/all2.log` and `census-after.jsonl`.

### BROWSER RESULT, all2.log finished (AFTER = first-fix build dist-after, NOT the zero change)
- AFTER census: 233 pages. Container key with work open: 0 (BEFORE: 82). Pages with two lit keys: 2 (BEFORE: 21). Work open but no lit key: 15 rows, all Guests (another builder's part), plus Food row (cookout, wedding 1440), Vendors row/page (wedding 1440) and the retreat Budget row at 390. Cause not diagnosed; these need a look.
- Census specs 4-9, 11, 13 show failed because the spec's old 10 min reload hang hit the lodging cockpit (fixed in the spec since, not re-run) and the assertions on no-key pages.
- Neighbor run (same build): FAILED deskAfterMoneyAndPlan:199 (1440 and 1180), eachPartHasItsPage:414 venue (7 viewports), everyPartSaysWhy:57 (known red), planListsMatch:435 done check dark. Of these, deskAfterMoneyAndPlan, eachPartHasItsPage venue and planListsMatch:435 are NOT on the known-red list; they are unexplained and I did not check whether they also fail on origin/neu-preview. deskAfterMoneyAndPlan likely pins the old plate key (one lit signal on Your plan). Not neighbor-clean.

### NOT RUN / NOT VERIFIED
- A rebuild with the zero change, then the AFTER census on that build: not run.
- Neighbor specs: run once on the first-fix build (results above); not run on the zero change. Specs not seen in the log: theDesktopNextStep, aDockedCardReadsCleanly. Expect the hero specs that pin "Open the list" (heroHeadline*, oneLitButtonOnTheBoard, decideTheMenuBeforeTheShop) to need their expectation changed to the part act ("Shop the list"); deskAfterMoneyAndPlan asserts one `.neu-af-cta` on Your plan, which now holds only while the plate has open work.
- Crops: `hostv2/review-artifacts/key-names/{before,after}-*.png` (script `e2e/theLitKeyCrops.spec.mjs`) were captured by that run but NOT opened/read; read them, then delete the captures.
- The Playbooks branch (neu-playbooks-r1, merged into preview) changed Food-page hero keys; merged cleanly here, but its Food key "Make the menu call(s)" was not compared in a browser against `litKeyFor`.

### Owner decisions
1. guestPath "Open your invite" -> "Send your invite" (guests/invite builder's files, 6 specs pin the old label).
2. Calm screen key "Open the plan" (nothing open there): leave lit, show unlit, or say what is next.
3. Day hero "Open the day" / live-day "Open the day plan": the Day builder.
4. Over-budget "Open the list" (HostShellV2 ~12669, plain key, 6 specs pin it): rename to "Trim the list"?
5. Ask answer key "Open your money" / "Open your rain plan" (HostShellV2 ~23010, ternary the census does not see): same class, left.

### Resume (every Playwright call through pwslot; never kill a runner inside a slot)
```
cd /private/tmp/claude-501/s/510490168880/scratchpad/key-names/hostv2   # or a fresh worktree of origin/neu-key-names-work
git merge origin/neu-preview
AUTH_BYPASS=false PWSLOTS=1 ./scripts/pwslot.sh npm run e2e:build
PWSLOTS=1 CENSUS_OUT=/tmp/census-after.jsonl KN_SHOTS=review-artifacts/key-names KN_TAG=after ./scripts/pwslot.sh npx playwright test e2e/theLitKeyNamesTheWork.spec.mjs e2e/theLitKeyCrops.spec.mjs --project=desktop --retries=0 --workers=1
# then the neighbor specs listed above, one pwslot call
```
Pass criteria: no census row with work open and a container or missing lit key; at most one lit key per screen.

## Handoff: neu-hero-copy-fit (12/16/2026), FROZEN by the coordinator; resume from here

Branch `neu-hero-copy-fit` (from `origin/neu-preview` 1c2141beb). Builder record, not scored. Audit: `docs/audits/2026-12-16_HERO_COPY_FIT.md` (+ INDEX row), pushed.

### DONE (static only)
- Phase 1 audit written: where the headline is authored (`heroAskFor` step branch speaks the whole step label; `askSize.js` fits size not text), census of 1,410 producible headlines (855 over 60 chars, 677 over 80; 937 steps, 451 decisions, 22 ask-table wordings), alignment table (`.ask`/`.truth` center, `.hero-card` left in `neu-dn.css:70` and `neu-ip.css:33`), board NV1-D facts (centered plate, 46px headline of 12 chars, one lit key, no second key).
- Rule: `HERO_HEAD_MAX = 60` and `heroHeadline()` in `src/lib/heroAsk.js`: the step's first clause that fits, else a word cut with an ellipsis. Used by the step branch, the lone-item branch and the bundle-first branch. `heroRecord` now drops the words the headline already spoke, so the line under the headline carries only the rest (the existing sub/record slot; no new slot).
- Copy: 14 authored decision asks shortened (babyShower, genderReveal, retirementParty, bacheloretteParty, theCookout, juneteenthCookout, repast x2, kwanzaaGathering, teamRetreat x2, halloweenParty, newYearsEveParty) and Quinceanera's label (also removes a stray space before a comma). Couples Trip `t_budget` label is now "Decide the budget together first: a number you both agree to and will stick to, before you pick the destination" (headline "Decide the budget together first."). Statuses untouched.
- Unit tests: `hostv2/test/everyHeroHeadlineIsShort.test.mjs` (4 tests, passing; with `everyHeroTitleIsShort` 7/7). Ratchet `hostv2/test/heroHeadlineBaseline.json` cutAtAWord = 186 (steps with no clause that fits; only falls). `src/lib/__tests__/heroAskReadsTheDeclaration.test.js` updated (a title is spoken back as its headline). Jest: heroAskReadsTheDeclaration, heroAskDedup, heroAskNeverPlaceholder, heroAskReadsNoTitleWords, theHeroSaysOneThingPlainly, authoredAskReachesTheHero, playbookContract/Registry all pass (last run before the `heroRecord` edit: 61/61; rerun after it: 61/61 on the 5 suites that ran).
- Red-proof: lengthening Repast `memory` to 94 characters fails the census naming "Repast/memory (94) ... repast.js"; reverted. The pre-fix census (855 over 60) is the red against the old builder.
- A 1,410-row census JSON was produced in scratch only (not committed).

### NOT RUN (resume here)
- Every browser step: measured line counts for the top 10 at 1440/1180/820/390 light and dark; spec `hostv2/e2e/theHeroHeadlineIsShort.spec.mjs` is written (headline <= 3 lines, alignment shared, exactly one lit key, keys in one row; seeds trip, cookout, wedding, three longest steps) and has NEVER been run, red or green. Its selectors and seeds (notably whether the trip seed's lead step is `t_budget`, and the three single-row timeline seeds) are unverified. `e2e:build` was run once on the unedited code only.
- Alignment fix NOT made: plan is to center `.eanswer .hero-card` text in `neu-dn.css:70` and `neu-ip.css:33` (the board centers the whole plate) while keeping `.optlist` rows left (`text-align:left` on `.optlist`), then verify option rows.
- Keys NOT changed: the budget "set" panel (`HostShellV2.jsx:12743`) and the step tick (`:15917`) are both `mini` keys with no lit key. Plan: when the budget is recorded and the step is open, "Mark done" is the one lit key and "Change the number" a raised key in the same row. Do not edit `heroWorkKey`/`litKeyFor`/`partPath` (branch `neu-key-names-work`).
- BEFORE/AFTER crops, neighbor specs (heroHeadline*, theDayHeroLine, planListsMatch, theStatusWordsHaveOneSource, everyStatusDotIsADome), the full vitest run, and `singleSourceRatchets` were not run.
- Existing events keep their stored old step text (e.g. the old `t_budget` label in `deadControlsCouples.json` and `heroTruthPlans.json` fixtures): the rule cuts those at a word, with an ellipsis. Not checked whether reconcile refreshes labels.

### Owner decisions / notes
- 186 steps still read as a word cut; each needs its act authored in its first clause (the ratchet makes that visible).
- Is "Mark done" on a recorded budget intended? It shows because the step row is open; the budget itself is recorded. Left as is.
- tripCopyLeak (calendar says "Vendor: ..." on a couples trip): listed, not fixed.

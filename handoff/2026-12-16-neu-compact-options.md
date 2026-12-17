## 12/16/2026 - Compact options: long pick-several lists are one row (branch `neu-compact-options`, FROZEN before any browser run)

Owner 03:04: "wasted space with all of the options listed this way" (Who's going, traveler card: 8 allergies and 8 diets as keys, always open, per traveler).

**DONE (source and unit only)**
- Audit with the static census, threshold 6, board reading (no board draws the traveler card or its pickers; C29 and W5 draw counted summaries), width ruling, owner decisions: `docs/audits/2026-12-16_COMPACT_OPTIONS.md` (+ INDEX row).
- Recipe: `hostv2/src/CompactOptions.jsx` + `neu-compact-options.css`; `PairTravelers.jsx` uses it; `neu-travelers.css` has the 1024+ six-column plate. Option lists untouched.
- Ratchet: `hostv2/scripts/compactOptionsCensus.mjs`, `test/compactOptionsCensus.test.mjs` (4 tests; red 2 failed against the base PairTravelers, green 4 passed; red-proof by inlining a list in a scratch file failed naming it), `test/compactOptionsBaseline.json` = `{InviteV2.jsx: 1}`. `singleSourceRatchets` 11 passed.
- Specs written, never run: `e2e/compactOptions.spec.mjs` (guard, 12 tests), `e2e/compactOptionsMeasure.spec.mjs` (CO_MEASURE=1; writes JSON and card crops), `e2e/compactOptionsSeeds.mjs`; both pinned in `playwright.config.mjs` SELF_PINNED; `e2e/pairTravelers.spec.mjs` edited to open the lists first; `scripts/compactOptionsSideBySide.py`.

**NOT RUN (a fresh session starts here)**
1. Every browser step: before and after heights, wrapped rows, card share at 1440, 820, 390, dark and light; guard spec red on the base and green on the fix; red-proof by restoring inline chips; keyboard path; reload persistence; 44px; no overflow.
2. `BEFORE_CARD_H` in `e2e/compactOptions.spec.mjs` is `{1440: 0, 820: 0, 390: 0}`: fill it from the before measurement (build the base `origin/neu-preview` first, CO_TAG=before) or the 35 percent assertion cannot pass.
3. Crops BEFORE | AFTER into `hostv2/review-artifacts/compact-options/` (script written; no BOARD column, no board draws it); open and Read them.
4. Neighbors once: pairTravelers, planListsMatch, everyStatusDotIsADome; known red: theDesktopNextStep:301, nothingIsUnreadableInLight, tripCopyLeak, everyTapIsFortyFourSquare:272, everyPartSaysWhy:57.
5. The 3px blue selected bar is not applied (neu-one-selected not on origin at build time); the list's chips keep the page's carved-in look.

**Traps**
- `node` on the PATH via brew is broken (x64 dyld); use `/Users/toddwillis/.local/node20/bin`.
- A queued pwslot waiter reads the spec and `dist` at launch; building over `dist` while a run is queued changes what it tests (a second detached worktree for the after build avoided that).
- The census ratchet will fail on `origin/neu-playbooks-r1` if it draws `STAY_TYPES` or `SERVICE_STYLES` as multi keys; they are single-select lists today so it should not.
- No canvas board draws the traveler card: the two-column plate is a builder call.

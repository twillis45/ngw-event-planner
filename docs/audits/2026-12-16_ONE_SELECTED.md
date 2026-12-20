# One recipe for "selected" (2026-12-16)

Builder record, branch `neu-one-selected`. Owner ruling in force: selected = pressed in + a 3px bar; every unselected option raised; no new color. Trigger: the playbooks "What kind of stay?" keys were selected but not lit, because a hand-written `.mini[aria-pressed]` rule lost to the neu styles.

**Status: static half done and green; EVERY BROWSER STEP NOT RUN** (the Playwright queue held about 24 runs; the orchestrator froze this branch at 03:17). Nothing below claims a measured look.

## Phase 1a: static census (`hostv2/scripts/selectedCensus.mjs`, source text only)

A selected-state CSS rule = a rule that paints (fill, shadow, ink, border, outline) under an aria-pressed/selected/checked/current, `.on`/`.is-on`/`.sel`/`.selected`/`.chosen`/`.picked`, or `[data-selected]` hook.

| Group | Meaning | Before (origin/neu-preview) | After |
|---|---|---|---|
| 1 recipe | reads the bar token or lives in `neu-selected.css` | 5 | 6 |
| 2 matches | hand-rolled but pressed token AND bar | 0 | 0 |
| 3 differs | hand-rolled, paints something else | 160 | 135 |
| 4 overridden | not scoped to `[data-neu]` (styles.css and friends), for a control a `[data-neu]` rule also restyles: not applying under `?neu=1` | 41 | 39 |
| excepted | named in `test/selectedExceptions.json` with a reason | n/a | 7 |
| JSX sites that set a selected state | `aria-pressed={`, `aria-selected={`, `aria-checked={`, `aria-current={`, selected class ternaries | 211 | 211 |

Hand-rolled (2+3+4) total: 201 before, 174 after (baseline `test/selectedBaseline.json`, only falls). 19 rules were deleted outright: each was only `box-shadow: var(--neu-press|carve)` (some plus a blue ring) on a `<button>`/`<a>` whose selected hook sits on the control itself, so the recipe now draws it. The biggest remaining files: styles.css 53, neu-states.css 14, neu.css 13, neu-shop.css 8, neu-dot.css 8 (status-ink, not controls), neu-toast.css 7 (a toast is not a control).
Per-rule list with file:line: `node scripts/selectedCensus.mjs --list`.

Recipe origin (group 1): the rail's places and tiles and Your plan's selected row (`neu-vp-shell.css:57,79`, `neu-dp.css:49`) already wear carve + a 3px `::before` bar in `--neu-c-bar`. `OptionList` (`.optrow.on`) was pressed in with a blue dot and NO bar; `.mini[aria-pressed]` was pressed in with a blue led and no bar; `.neu-fl-offer`, `.neu-tok-btn`, `.neu-dt-day` wore a blue ring instead of a bar.

## Phase 2: the recipe (`hostv2/src/neu-selected.css`, last import in `neu.css`)

`--neu-sel` = `--neu-press` + `inset var(--neu-sz-railMark) 0 0 0 var(--neu-c-bar)`. One rule applies it by state to `button, a, label, summary` and radio/option/button roles that say they are selected, with `!important` on `box-shadow` only (fills, ink and weight stay with each control). Left out: the rail places/tiles and plan rows (same two tokens through `::before`) and anything marked `data-sel-own`. No new color, no new hex; no token value touched (selectedInk / accent-ink untouched).

Exceptions (`test/selectedExceptions.json`, each with a reason): `[role="tab"]`, `.shell-tab` (a place you are, not an option), `[role="switch"]` (on/off), `[role="checkbox"]` (done is green, not selected), `[data-sel-own]`. OWNER DECISION: confirm tabs stay pressed-in-with-light and get no left bar.

## Spec first

- `test/selectedStateCensus.test.mjs` (vitest, no browser): 3 tests. Red against the preview: the premise (recipe file exists and is imported) fails there. Green now. Red-proof run: appending `.mini[aria-pressed=true]{background:x}` to `neu-states.css` fails with `neu-states.css 14 -> 15`; removed, green.
- `e2e/everySelectedIsOneRecipe.spec.mjs` (Playwright, 1440x900 and 390x844, dark and light): crawls Next step, Your plan, every part page, The Day, After, Search (same walk as thePhoneSweep) and iterates the DOM for every selected control. Floor derived from the tokens: a probe in `[data-neu]` resolves `--neu-press`, `--neu-carve`, `--neu-c-bar`, `--neu-sz-railMark` per theme; pass = every inset layer of the press or carve token present AND a bar of at least the rail-mark width in the bar color (inset shadow, pseudo-element, or left border), AND the unselected sibling has neither; "dead" = selected paints the same as its sibling. `OS_REDPROOF=1` strips the look from the first control. **Written, loaded by the config (`SELF_PINNED`), never run.** It has not been seen red against the preview or green after.

## Not run / open

Phase 1b dynamic measure (dead selections, treatment differences), the AFTER run, the red-proof of the spec, the BEFORE/AFTER crops (`scripts/oneSelectedCrops.mjs`, written, never run), the neighbor specs (railSelectedIsClear and the rest), and a build check of the new CSS beyond one `e2e:build` that completed. Specific risks to look at first: round pucks and dots (`.neu-bx-puck`, `.neu-dial-dot`, `.neu-lc-dot`) will draw a crescent for a left bar and probably need `data-sel-own` plus a reason; group 4 rules in styles.css were left in place (the default look still reads them); "every unselected option raised" is not measured at all.
Pre-existing red seen: `test/everyBarReadsTheBarToken.test.mjs` fails on `space-sheet.css .nsp-segkey[aria-pressed="true"] -> inset 3px 0 0 var(--steel-soft)` (not touched here; it is a hand-rolled bar the recipe should absorb).

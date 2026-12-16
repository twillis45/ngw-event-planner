# The lit key names the next work, not the container (2026-12-16)

Branch `neu-key-names-work`. Owner ask 12/16/2026: on a Team Retreat with a caterer picked, the Food page's one lit key said "Open the food plan" while the real next work was "Make the 3 menu calls". Rule: the lit key names the next work, not the container.

## Why it happened (root cause)

`lib/partPath.partPath` lights the engine's step and used the engine's label verbatim. The engine's label for a queue action is `HostShellV2 engineFor` (about line 18161): `pick ? goWithLabel(pick.label) : ctaLabelFor(a.cta, ...)`. `ctaLabelFor` (HostShellV2:813) returns the action's `cta`, else "Open <route>". The queue's `cta` for a plan cue is `lib/phaseProgress CUE_ACTIONS` (line 622 on), which holds only container verbs. So the part's own, correct act (`FOOD_PART.action`, partPaths.js:77, "Make the N menu calls") was thrown away whenever the engine led the step and had no decided pick.

## Phase 1a: static census (where a lit key's words are built)

| # | Where | Recipe | Can it be container-only? |
|---|---|---|---|
| 1 | `src/lib/partPath.js` partPath action | engine label verbatim, else `part.action(s, current)` | YES before the fix (engine label from #2) |
| 2 | `HostShellV2.jsx` engineFor (~18161), `ctaLabelFor` (813) | `goWithLabel(pick)` or the queue action's `cta` or "Open <route>" | YES: "Open the food plan", "Open the list", "Open guests" |
| 3 | `src/lib/phaseProgress.js` CUE_ACTIONS (622-640) | one literal per cue id | YES, 18 literals |
| 4 | `src/lib/stepTarget.js` STEP_TARGETS | `{label, route}` literals | YES, 34 literals (row and step keys) |
| 5 | `partPaths.js` FOOD/VENUE/MONEY/VENDORS/CALLS `action()` (77, 167, 212, 285, 358) | the part's act for its current step | No (all verbs: "Make the 3 menu calls", "Add the place", "Set your budget") |
| 6 | `partPathsB.js`, `partPathsDay.js`, `afterPart.js`, `ChecklistPartPage`, `RisksPartPage`, `MeaningPartPage` | same shape | No container literal found |
| 7 | `guestPath.js:38` | `label: 'Open your invite'` | YES (guests/invite files belong to another builder: left) |
| 8 | `PartsKitV2.jsx` 132, 165, 194, 539 | `path.action.label` into NeuStepCard / plate key; `menuCallsKeyLabel` | Inherits #1 |
| 9 | `NeuDeskPlan.jsx:66` (rail tile / Your plan plate key, 1180+) | the literal text "Open", always lit | YES, on every tile |
| 10 | Hero `HostShellV2.jsx` ~15946 | `ctaLabelFor(a.cta, a.route)` | YES (#2, #3) |
| 11 | `NeuCalmEntry.jsx:73` | "Open the plan" on the calm screen | Yes, but nothing is open there: owner decision |
| 12 | askKit `CtaRow` lit keys (HostShellV2 12139, 12715-12731, 12809, 12851) | local literals: budget "Change the number", over-budget "Open the list" (12656, a plain key pinned by 6 specs) | "Open the list" only; left |
| 13 | Day hero `HostShellV2.jsx:14851` | "Open the day" / "See the day" | Yes; Day page belongs to another builder: left |
| 14 | `LodgingCockpit.jsx` keys | "Open the listing", "Open the web page" are links out, not the lit key | n/a |
| 15 | `eventContextNudges.js` (17), `budgetRecovery.js` (14), `planHeroCopy.js` (6), `dayBefore.js` (3) | `actionLabel` / `cta` literals on nudge and recap rows | Yes; mini keys on rows, not the one lit key |

Ratchet census (`hostv2/test/theLitKeyNeverNamesTheContainer.test.mjs`, container-verb literals in label/cta/key position under `src/lib` and `hostv2/src`, authored data dirs excluded): 110 literals in 27 files before the fix (the first count, 130, used a looser pattern).

## Phase 1b: dynamic census (browser, 390 and 1440)

Spec `hostv2/e2e/theLitKeyNamesTheWork.spec.mjs` iterates the app's own Your plan rows (never a hand list) for a couples trip, a group trip, a retreat with a caterer, a cookout and a wedding. Results below.

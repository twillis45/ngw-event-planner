# Dead controls, round 2 (the scorer's 7.5)

Branch `neu-dead-controls-r2`, from `origin/neu-dead-controls` (`c4297b960`, D1 to D6 untouched) with `origin/neu-preview` merged in (one conflict, `docs/audits/INDEX.md`, both rows kept). Source: `git show origin/neu-dead-controls-score:docs/audits/2026-12-15_DEAD_CONTROLS_SCORE.md`.

Owner request: "I want no dead ends and the hero has to be honest with the rest of screen."

Every item is test-first and red-proofed (fault reintroduced, the check watched failing). Playwright ran only through `hostv2/scripts/pwslot.sh`, after `AUTH_BYPASS=false npm run e2e:build` in this worktree, `--retries=0`, desktop and mobile projects.

## Per item

| # | Before | Change | Red then green | Commit |
|---|---|---|---|---|
| 1. The dead Done | A hand-opened Checklist, Risks or Calls card at 1180 and wider in the default look needed two Done presses (the page's auto lead card reopened it). | One rule, the existing `leadShut` in `closeSheet`: it now also applies when the page is beside the rail (`leadWide && partOf(from)`). No second mechanism. | New `aHandOpenedCardClosesOnTheFirstDone.spec.mjs`: 4 sizes x 2 looks x 3 pages. Red: 6 failed (Checklist, Risks, Calls at 1180 and 1440, default look). Green: 21 passed, 2 skipped (no row at that size and look), 1 "browser closed" under load that passed on a re-run of that name. | `42c5a9ec2` |
| 2. Tab trap in the kit dialogs | Messages at 390 let Tab leave the dialog by press 5 or 6; Who's going left on the 14th Shift+Tab. | The one trap that the sheet effect had inline is now `src/trapTab.js`, used by the sheet effect and by `GuestsKitV2` (no copy). Escape returns focus to the opener. | New `everyKitDialogKeepsTabInside.spec.mjs`: 14 Tab and 14 Shift+Tab, 390x844 and 1440x900, both looks, Who's going and Messages. Red 8 of 8. Green 7 passed, 1 skipped (Messages door at 1440 in the depth look does not exist). | `8a36a543d` |
| 3. D3's "one step open" test | The test could pass with the plain-row branch removed. | It now expands phases until a step button shows, and asserts buttons, records, no record is a button. | With `{t.done ? (` changed to `{false ? (` in `NeuChecklist.jsx`: 4 failed (both depth-look tests, desktop and mobile). Restored: 6 passed. | `61c3b6bb5` |
| 4. Disabled reasons | The Calendar chip, "One table fewer", the budget dial keys, "Preview what guests see", and the depth look's budget "Save it" and Ask key gave no reason a sighted host could see. | New crawl `everyDisabledControlShowsItsReason.spec.mjs`: 21 screens x 2 looks x 1440x900 and 390x844 (84 cells). Fails any drawn, disabled control whose `aria-describedby` target is not drawn on screen (not `.sr-only`). Wired through `src/whyOff.jsx` only: budget dial Save it and Under/Over, Day dial Earlier/Later (the hint line carries it), Ask key (made visible), One table fewer (both looks), Preview what guests see. The calendar rail's undated tally bead is now a plain row, not a disabled key. No behavior changed. | Crawl before the fix: 16 of 84 failed (depth look Save it on every door at both sizes, the Ask key, "Use it" at 390). After: 84 passed (lodging excepted, below). Red-proof: reason removed from the budget Save it, the crawl failed 4 cells; restored, green. | `c8c12d377` |
| 6. The done month row on a phone | Default look, every step done: the month row used to open the checklist sheet, then (D3) became a plain row with nowhere to go. | A host tapping "December, Done" wants to see what was finished, and the whole list is the one place that says so. So the row is a button to the whole checklist (the "All 31 done / Show the list" sheet), and it stays up. The depth look's done step rows stay records (their card has nothing to act on). | `aFinishedChecklistRowIsARecord.spec.mjs`, default-look case rewritten: red (months were `DIV`s), green (6 passed). | `521511ee1` |

### Item 4: what the crawl does not cover

- Pending, not touched: the lodging cockpit's "The rooms are held" and "That's the plan, not booked" (Travel & where you are staying). They live in the file that branch `neu-lodging-fixes` is changing. The crawl lists them as an annotation and does not fail on them.
- Wired but not reached by the crawl's plan: Day dial ends, One table fewer, Preview what guests see, budget Under/Over. They were wired from reading the source, not seen in the browser.
- The older "One table fewer" in `HostShellV2.jsx` is an opacity change, not a disabled control, and was left alone.

## Item 5: the calendar Done placement (not decided here)

Plain facts, measured at the depth look (`&neu=1`), seed `deadControlsCouples.json`:

| Size | Plates without Done (before) | Plates with Done (as built) | Done key |
|---|---|---|---|
| 1180x820 | 592 px each | 536 px each | 44 px tall plus a 12 px gap = 56 px |
| 1440x900 | 664 px each | 608 px each | 44 px tall plus a 12 px gap = 56 px |

- The Done is drawn only at 1024 and wider, because `neu-vp-ch.css` hides the sheet head there (the head's Done goes with it). Below 1024 the sheet head has its own Done.
- At 1440 the Done sits under the plates, left, with room beside it. At 1180 it sits under the plates and the page is just full (the Done ends about 30 px above the bottom edge in the screenshot).
- The cost of keeping it: 56 px of plate height, so fewer rows of "Your plan by date" show (at 1440 the May 27 item is cut off mid-line; before, it showed whole and the Jun 3 item began).
- The cost of hiding it: at 1024 and wider a host has no Done on the calendar (the owner's D4 finding).

Recommendation (one): keep the Done, and put it on the same line as the existing footer note ("Every date here comes from your checklist..."), right-aligned, so it costs no height. That keeps what exists and gives the 56 px back. This is the owner's call; nothing was moved.

Screenshots (all opened): `hostv2/review-artifacts/dead-controls-r2/cal-1180x820-before-noDone.png`, `cal-1180x820-after-Done.png`, `cal-1440x900-before-noDone.png`, `cal-1440x900-after-Done.png`. "Before" hides the Done by setting `display:none` on `[data-cal-done]` at run time; "after" is the build. The generating script is kept as `zzR2Shots.spec.mjs.txt` in the same folder (renamed so Playwright does not pick it up). Item 6: `phone-390-default-allDone-checklist.png` (done month rows, before this change they were plain rows) and `phone-390-default-allDone-everyStepOnOnePage.png` (where the row goes now).

## Regression

Run on the final build: the scorer's 15 builder specs plus the specs that mention these controls, desktop and mobile. See the table in the builder's report for the names; the failing names are all in preview's known-failing set (below). Names that failed:

- aFinishedSectionGoesToTheNext lines 93, 104, 171, 189, 226 (desktop)
- everyPartSaysWhy:57 at 1194 and 390 (desktop)
- theNavigationPackage:158 (desktop)
- theNewShellKeepsEveryFeature:191 (desktop)
- theSweepHoldsTheShell:128, light and dark (desktop)
- everySheetKeepsTheCohesionRules:160 "an opened vendor, with its status picker" (mobile)

A second batch (afterClicks, afterInTheDepthLook, theAlbumRowAddsTheLink, tablesSeatPeople, oneDoorToTheTablesAndOneMoneyWidth, seatsMoreSheet, neuSeatSpreadHouseholds, theDayAtIpadAndDesktop, oneLitButtonOnTheDay, theBudgetAskSaysWhoseMoney, moneyHasOneOwner, neuOpensAndAnswer, aKitSheetHoldsTheFocus, theGuestsKitStaysInHostv2, escapeGoesBackFromTheLooks) had 136 passed, 3 failed: moneyHasOneOwner:90 (known, both projects) and theGuestsKitStaysInHostv2:49 (desktop, NOT on the known list; deterministic on re-run). That one looks for a "Look it up" button, and the text "Look it up" is not in `hostv2/src` at all, so it is a stale spec on preview, not this branch (this branch's GuestsKitV2 change only adds the Tab trap). Not run against a clean preview build to prove it.

Nothing else outside the known set failed. The four new specs and `aFinishedChecklistRowIsARecord`, `everyDisabledControlSaysWhy` and `everyDialogTakesFocusAndHasAWayOut` passed.

## Still open, and not verified

- PartsKitV2 has no Tab trap: beside the sidebar it is aria-modal with the rail next to it, so trapping there changes what the rail does. Owner call.
- Calendar Done placement: owner call (item 5).
- Lodging keys: wait on `neu-lodging-fixes`.
- Not verified: real device rotation, VoiceOver, WebKit/Safari (all runs were Chromium), signed-in state (all runs signed out). The crawl covers one made-up plan (couples trip, clock 2027-04-20), not every state of every control.

# Dead controls: fixes for the dead-ends audit (rounds 1 and 2)

Branch `neu-dead-controls`, from `origin/neu-preview` (`0f7849681`). Source of the findings: `docs/audits/2026-12-14_DEAD_ENDS_AUDIT.md` on `origin/neu-dead-ends-audit` (round 1 and section 8, round 2, fetched 12/15/2026). The audit's findings were treated as hypotheses: each was reproduced before it was fixed. One commit per defect, test first, each guard red-proofed.

## How it was run

`AUTH_BYPASS=false npm run e2e:build`, then Playwright `--project=desktop --project=mobile --workers=3 --retries=0`, only through the shared `pwlock.sh`. Nothing was purchased, sent, deleted or signed out; no credentials; no Stripe.

## Per defect

| # | Audit | Failing before | Change | Passing after | Red-proof | Commit |
|---|---|---|---|---|---|---|
| D1 | F2 | Desktop: Done on a just-hired vendor card did not leave the card (`.vcard.open` still 1). Phone passed. The "set status" pill: focus never reached the picker on both projects. | `closeSheet` also shuts the lead for a vendor card opened by Hire or a row (`leadShut`), so the page's `auto` lead card no longer re-opens it at once. The pill lands the Status tab, scrolls the ladder to the middle and focuses the current rung (`landOnStatusPicker`). | `aHiredVendorCardControlsWork`: 2 tests x 2 projects pass; a picked rung is saved in the plan and shown on the chip. | Old build: desktop Done red, both pill checks red. | `e760c35ba` |
| D2 | F1 | "The event" and "8 to go" rows: pointer cursor on a plain `div`, nothing on click or Enter (red on both projects). | Report-only `[data-day-path] div.frow[data-step]` rows: no pointer, no hover, no press. "Before guests arrive" is a button and keeps its pointer. | `theDayRowsAreHonest`: 2 x 2 pass (every button row has a pointer, every other row has none and is not tabbable; click and Enter change nothing). | Old build red on both projects. | `bdaed57fc` |
| D3 | F3 | Default look, all done: month rows were buttons with a pointer (red both projects). Depth look: done step rows were buttons that opened a card with nothing in it (red on phone). | A done phase takes no tap; a checked-off step is a plain `div.neu-ck-step.is-record`, no pointer. A step that is only inferred done, or still open, stays a button. The 25 "Check it off only" steps are untouched. | `aFinishedChecklistRowIsARecord`: 3 x 2 pass. | Default look red on both projects, depth look red on phone. **Depth-look desktop was not run red** (see below). | `b05e6b217` |
| D4 | F6, F7, F8 | Who's going focus not inside the dialog at 1180, 844 and 1440; Messages at 844; vendor More: Escape did not close it; calendar at 1180 and 1440 had no Done or Back (844 had its own). | `GuestsKitV2` takes focus on open and restores the opener on close. Capture-phase Escape closes only the vendor More sheet. `CalendarSheet` gets a Done key (`onDone`) shown from 1024 up (min height 44). | `everyDialogTakesFocusAndHasAWayOut` passes (wide Messages is skipped, see below). | Old build red for each part. | `65bf98f09` |
| D5 | F4, F5 | 11 disabled controls gave no reason. | One shared pattern, `src/whyOff.jsx`: `whyOff(id, off, reason)` (disabled + title + aria-describedby) and `<WhyOff>` (visible line, sr-only for compact keys). | `everyDisabledControlSaysWhy` passes. | **Not red-proofed on the old build** (queued behind the lock; the spec was copied to a base worktree but not run). | `cc52f6de4` |
| D6 | F9 (round 2) | Turn 820x1180 to 1180x820 and back with Your checklist, Calls to make or What could go wrong open: after the turn a second `sheet` dialog is left over. 12 of 12 red. | The one condition behind `auto` is now `leadWide`; when it turns false a lead card (`sheet.lead`) returns to its page. | `aTurnedIpadLeavesNoStaleLayer`: 12 of 12 pass (3 screens x 2 looks x 2 projects). One Escape then reaches zero layers. | Fix removed, rebuilt: 12 of 12 red with the same message. | `438fabd43` |

Cause of F9 confirmed by the red/green pair: the audit's source reading (the `auto` prop) was right, and a single effect at that spot is the fix. No second mechanism.

## Specs and names against live

Regression set run on the fixed build (desktop and mobile): aVendorRowOpensAtItsName, aVendorCanBeMarkedHere, hireBoards, twoPaneFlowsB, theChecklistOpensInPlace, theCalendarAtIpadAndDesktop, bxaCallsChecklist, aFinishedSectionGoesToTheNext, escapeClosesWhatItOpened, aPartsMoreSheetHoldsTheFocus, everyPartSaysWhy, theNewShellKeepsEveryFeature, theSweepHoldsTheShell, theNavigationPackage, everySheetKeepsTheCohesionRules, plus the six new specs: 180 passed, 51 skipped, 27 failed.

The 12 failing names are the same on a worktree of the base commit `0f7849681` (run on its own build, same lock): everySheetKeepsTheCohesionRules:160 mobile (opened vendor with status picker); aFinishedSectionGoesToTheNext:93, :104, :171, :189, :226 (desktop); everyPartSaysWhy:57 at 390 and at 1194 (desktop); theNavigationPackage:158 (desktop); theNewShellKeepsEveryFeature:191 (desktop); theSweepHoldsTheShell:128 light and dark at 1194x834 (desktop). None were introduced here. Some are not on the brief's known-live list (aFinishedSectionGoesToTheNext x5, everyPartSaysWhy x2, everySheetKeepsTheCohesionRules:160 mobile): they fail on the base commit, so they are not mine, but they are failing on `neu-preview` today.

## Owner questions

1. **D1 chip.** Neither look defines what "set status" does once the ladder is always on screen (since `2472ee347`). I made the pill land on the ladder (scroll, focus the current rung). If the owner wants the pill to open a menu instead, that is a design call.
2. **D4 calendar.** The canvas hides Done at 1024 and up ("the sidebar is the way out"). A touch screen has no Escape, so I added a Done key there. This overrides the canvas on purpose; say if it should instead be a Back in the sidebar.
3. **D3.** Done steps are now read-only in both looks, including inside a partly done plan (neu). I did not invent a summary card. If the owner wants a done step to open something, that needs a defined card.
4. **F10 (retreat "Open the stay") and F12 (pass sheet after sign-in)** are not fixed: F12 is the audit's own owner question; F10 touches the lodging finder (another agent's, `neu-lodging-fixes`).
5. **D5:** which disabled controls should instead be hidden (for example Ask with an empty box) is a product choice; I only added reasons.

## What was not verified

- D3 depth look at desktop widths was never run red (the tests were rewritten after the last red run); its red-proof is the phone-width failure only.
- D5 has no red-proof, and the audit's count (26 disabled, 15 with no reason) was not fully covered: 11 controls done. Not done: the lodging finder's "The rooms are held" and "That's the plan, not booked" (`neu-lodging-fixes`), "Write the news to post it" (its label already says why), the neu keep-awake key, and any of the audit's 15 not named in round 1 that I could not match to a control.
- The same `leadShut` auto-reopen likely affects Done on Calls, Checklist and Risks cards at 1194 and up; only vendors was reproduced. Not changed.
- Messages at 1024 and up opens beside Your plan, not as a dialog, so its focus was not tested (test skipped). Tab trapping inside the dialogs was not tested; only entry and return of focus.
- No real iPad, no VoiceOver. Rotation is a viewport change with touch emulation. Phone rotation was not re-run (the audit found it clean).
- No screenshots were taken of the calendar Done or the picker landing; the specs measure (visible, 44 px, focus inside the picker), nothing was judged by eye.
- Signed-in screens, F11 (Feeling stuck? tap, cause unconfirmed) and the 52 unreached screens in the audit's section 8.7 are not covered.

## Overlap with other agents

- Lodging finder exits and its disabled held/booked controls: left alone.
- Hero honesty and light-theme lights: not touched.
- Fetched `origin/neu-dead-ends-audit` again before pushing: round 2 (section 8) added F9 sharpening, F11 and F12. F9 is fixed here (D6); F8 is covered by D4; F5 overlaps D5 and is only partly covered.

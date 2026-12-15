# Dead controls (D1 to D6): independent score

Scorer: not the builder. Branch scored: `origin/neu-dead-controls` (head `c4297b960`, base `0f7849681`), tested alone against live and as a merge onto current `origin/neu-preview` (`a4fa372ad`, which includes backup-cap and the lip token change). Bar this go-round: 8/10 ships; safety, correctness, dead controls and false claims still get fixed.

**Score for "no dead ends" on the six fixed items: 7.5 of 10. Below the 8.0 bar.** The six fixes are real: each defect reproduced on live and was gone on the merge under my own script, and the builder's regression set is identical on a clean preview and on the merge. Points are lost for one dead Done the branch did not reach (Checklist and Risks cards at 1180 and up, default look), a calendar Done that costs the two-pane view 56 px, a disabled-reason claim ("11 of 26 visible") that is 8 visible and 3 screen-reader-only and is guarded by a test of one control, and the 15 reasonless disabled controls that remain.

## How this was run

- Worktrees under `scratchpad/deadctl-score-live` (clean `origin/neu-preview`) and `deadctl-score-merge` (preview plus `neu-dead-controls`). The merge had one conflict, `docs/audits/INDEX.md` (both rows kept); `neu.css` auto-merged and the result builds. `AUTH_BYPASS=false npm run e2e:build` in each; Playwright only through `pwslot.sh`, `--retries=0`.
- My own specs (not the builder's; text copies in `hostv2/review-artifacts/dead-controls-score/*.spec.mjs.txt`): `deadControlsScore` (155 tests per build), `deadControlsScore2` and `3` (hold-and-turn attacks). They set their own viewport, run on `--project=desktop`: 1440x900, 390x844 (touch, isMobile), 820x1180 and 1180x820 (touch), in the default look and `?neu=1`, dark for everything and light for the Done, Day-row and checklist-row checks. Nothing destructive was pressed (no Delete, Send, mark paid, sign out, subscribe, external link).
- Counts, scored build vs live (same 155 tests): live 35 pass, 70 fail, 2 timed out, 48 skipped; merge 94 pass, 11 fail, 2 timed out, 48 skipped. Every test that failed on live for a defect passed on the merge; the 11 merge failures are my harness (see "Not verified").

## What each fix did, reproduced then confirmed

| # | Live (defect reproduced) | Merge | Sizes and looks |
|---|---|---|---|
| D1 Done and "set status" | Done left `.vcard.open` at 1; the pill left focus on the card (or on itself) | Done closes the card (0 open); the pill puts focus on a rung of `.vc-statuspick`, the ladder is in view; a pick is saved; at the last rung (Locked in, saved "Confirmed") the pill still lands; a second Done is a no-op, no page error | neu look: 1440, 1180 (Done red on live), all four sizes (pill red on live). Dark and light. |
| D2 Day rows | "The event / 8 to go" `cursor:pointer` | `cursor:default`, no hover repaint, not a tab stop, no role; "Before guests arrive" stays a button with a pointer; the 40-step Tab walk has no unnamed stop | Default look at 1440, 390 and 1180, dark and light (820 default not seen, see Not verified). The neu look draws a dial, not `data-day-path`, so there is nothing to test there. |
| D3 Done rows | Done rows were buttons with a pointer (default and neu) | Plain rows; neu rows also say "Done" in words ("Done · Wed, Dec 9"); open rows still open something | 1440, 390 and 1180 in both looks, 820 neu; all-done and partly-done plans. |
| D4 Dialogs | Who's going and Messages: focus stayed on the opener (every size and look run; wide Messages and 820 default not run); vendor More: Escape did nothing at 1440/1180 and closed the whole card at 390 and 820; calendar at 1180 and 1440 (neu): no Done | Focus lands on the dialog, Escape returns it to the opener (never to `body`); Escape closes only the menu, the second Escape closes the card; calendar Done is on screen, 44 px tall, the top hit target, fully inside the viewport, works from the keyboard | See cautions below. |
| D5 Disabled reason | Ask: no title, no `aria-describedby` | Ask: title and a described reason, visible in the default look, screen-reader-only on the neu key | Ask only was driven. |
| D6 Stale layer after rotation | 820 to 1180 to 820 leaves a second `sheet` dialog (9 of 9: three screens, default, neu dark, neu light) | Layers equal before and after the turn; one Escape reaches zero (9 of 9) | 820x1180 to 1180x820 and back, touch. |

Screenshots I OPENED (all under `hostv2/review-artifacts/dead-controls-score/`): `merge-d3-1440x900-neu-dark-alldone.png` and `live-` twin; `merge-d3-390x844-default-doneRowClicked.png` and `live-` twin; `merge-d4-cal-1180x820-neu.png` and `live-` twin; `merge-d1-390x844-neu-pill.png`. Not opened (kept as records, nothing claimed from them): `live-d1-390x844-neu-pill`, `d1-1440x900-neu-dark-afterDone` (merge and live), `merge-d6fam-1180x820-default-Yourchecklist-open`, `d5-ask-390x844-neu` (merge and live).

## Red-proofs I ran (builder had not)

One scratch worktree (`deadctl-score-redproof`) from the merge with two faults put back, rebuilt, builder specs run on desktop and mobile.

- **D5:** the two Ask `whyOff` spreads and their `<WhyOff>` lines reverted. `everyDisabledControlSaysWhy` fails on desktop and mobile ("Ask" has no `aria-describedby`). The check catches the fault. It is also the only control that spec tests, so "11 controls" has one control of machine evidence behind it.
- **D3 depth look, desktop:** the `t.done ?` plain-row branch in `NeuChecklist.jsx` disabled (`false ?`). `depth look, every step done` fails on desktop and mobile (done rows are buttons). Note `depth look, one step open` still passes with the fault in, so only the all-done test guards it.

## Attacks

- **Keyboard and screen readers, D2/D3:** removed pointer and button role left no tab stop that is unnamed, and no plain row claims a role. Done is carried in words in the neu look (a gain). Pointer-only "was clickable" check: on a 390 wide phone, in the default look, the "Early June, Done" month row used to open the full checklist sheet (Up next plus the other months). On the merge it does nothing. That sheet repeats what the page behind it shows, and nothing in it let a host un-check a done step (the calendar has "Not done" toggles), so I count it as a small loss of a shortcut, not a dead control; the builder's description ("a card with nothing in it") is not accurate on a phone.
- **Calendar Done at 1024 and up does change the two-pane layout.** The plates lose 56 px of height at 1180x820 (592 to 536) and 1440x900 (664 to 608). In the screenshot the month plate no longer shows the "Tuesday, April 20" step heading, and the rail plate's last line is cut mid-sentence with its "+ 5 more" line gone. Done itself is fine (74 x 44, reachable, top target). This is a layout cost the builder did not report; see fix 3.
- **Focus return on a removed node:** closing Who's going and Messages always ended on the opener (never `body`) in my runs. A removed opener was not forced; the guard (`document.contains(opener)`) is only read, not exercised.
- **Escape in the vendor More menu does not also close the card** (card stays 1, menu 0), then the next Escape closes the card. Confirmed at 1440 and 390 in the neu look.
- **Tab containment not fixed:** Messages at 390 (neu) lets Tab leave the dialog (`tabStaysInside` false); Who's going keeps it. The task did not name this, but the pattern for a modal dialog requires it (see leaders).
- **D6 closing a card the host opened:** at 1180x820 I opened a row by hand, turned to portrait and read the layers. The hand-opened Checklist and Risks card stayed after the turn (D6 closes only a lead card). I could not tell, for Calls, a hand-opened card from the lead card (the layer stayed or went with no way to see which), so that case is not proven.
- **Unreached D6 family, driven:** at 1440x900 and 1180x820 in the default look the lead card of Calls, Checklist and Risks closes on Done (live and merge alike), so the suspected bounce is NOT there for the lead card. It IS there for a card the host opened by hand on Checklist and Risks: the first Done leaves `Your checklist + sheet` (or `What could go wrong + sheet`) up, the second Done closes it (live and merge identical, 1180 and 1440). Calls did not do it. The neu look has no Done on the docked card at those sizes, so nothing to press. This is the D1 bug in two more screens, and the branch does not fix it.
- **"Set status" at the last rung** and **double Done** passed (see D1 row).

## Regression names (15 specs, desktop and mobile, `--retries=0`)

On clean `origin/neu-preview` (`a4fa372ad`): 136 passed, 47 skipped, 27 failed (23 failed, 4 timed out). On the merge: the same 136, 47, 27, and the same failing set, nothing added and nothing removed. **Confirmed red on clean preview, 12 names:**

1. `aFinishedSectionGoesToTheNext` lines 93, 104, 171, 189, 226 (desktop, 20 of the 27)
2. `everyPartSaysWhy` line 57 at 1194 and at 390 (desktop)
3. `everySheetKeepsTheCohesionRules` line 160, mobile (an opened vendor, with its status picker)
4. `theNavigationPackage` line 158 (desktop)
5. `theNewShellKeepsEveryFeature` line 191 (desktop)
6. `theSweepHoldsTheShell` line 128, light and dark at 1194x834 (desktop)

The builder's "27 failures, 12 distinct names, same on base" is right for the clean preview. Names on the known-live list that are not in my 15 specs were not run: noSmallCapitalsOnTheBoard, typeParity, neuOpensAndAnswer, moneyHasOneOwner, theStoreHeaderAndTheCart, theDepthLookIsAccessible, theDesktopNextStep, theHostChoosesTheInvite, nothingIsUnreadableInLight, nothingIsLostToTheAccountRefresh. `aFinishedSectionGoesToTheNext` (5 lines), `everyPartSaysWhy` (2) and `everySheetKeepsTheCohesionRules:160` are red on live and not on the known list: add them to it.

## The disabled controls

Of the 11 controls D5 wires (cohost Invite, Read this paste, Save venue, own-budget Use it, Ask key, Ask, dial Earlier, dial Later, Read this link, Add this fare, Save the flights): 8 draw a visible reason; 3 (the two dial keys and the neu Ask key, all `quiet`) carry the reason for screen readers only, so "visible reason" is true for 8. I drove only Ask. The rest I read in code, not in a browser.

Still disabled with no reason, from the audit's 8.9 list, checked by reading source (no `whyOff` in these files): the Calendar "N steps done" chip, "One table fewer" (`SeatingPartPage.jsx:64`, `NeuSeats.jsx:93`), the budget dial's choice keys (`NeuBudgetDial.jsx`), "Preview what guests see", the lodging "The rooms are held" and "That's the plan, not booked", and hiring's "Read this link" if it is a separate control. About 230 `disabled=` sites exist in `src`; the census I scripted (every rail door at load) timed out at 1440 and showed one disabled control at 390, so it gives no count. The audit's 15 stand as the best number; 11 of 26 pairs are addressed, not a measured 15 to 4.

Leaders (read in this run, not recalled): the WAI-ARIA dialog pattern says focus moves into the dialog, Tab never leaves a modal, Escape closes, and focus returns to the invoker; GOV.UK's button guidance says to avoid disabled buttons (poor contrast, confusing) and use them only when research shows they help. Apple HIG and Material guidance on completed rows and disabled reasons I could not retrieve (the search returned only a third-party note that a row that does nothing should not look tappable), so those are uncited. Against these: D4 meets "focus in, Escape, focus back", misses Tab containment (Messages at 390). D5 follows "tell me why" but leans on a visible line, which 3 of 11 lack, and GOV.UK's stronger answer (avoid the disabled state) is an owner decision (b).

## Ranked fix list

1. **(a) Done on a hand-opened Checklist or Risks card at 1180 and up bounces on the first press.** Extend `closeSheet`'s `leadShut` rule to any card opened from a part page at the widths where `auto` is on (not only `kind === 'vendors'`). Machine check: a spec per screen (Checklist, Risks, Calls) at 1180x820 and 1440x900, default look, open a row by hand, Done once, expect zero `sheet`. Red-proof: revert the rule, watch Checklist and Risks fail. I have the failing reproduction in `deadControlsScore3`.
2. **(a) Tab containment for Messages (and every kit dialog).** Check: Tab 14 times, focus stays in the dialog, at 390 and 1180. Red-proof: remove the trap.
3. **(b) Owner: calendar Done at 1024+ costs 56 px of the two plates.** Options: Done goes in the plate header (no height cost), or a Back in the sidebar, or accept the cut. Then (a): a geometry check that the "+ 5 more" line and the day heading stay visible.
4. **(a) A test per `whyOff` control, not one.** The spec covers Ask only. Add one per control (venue Save, Use it, flights, cohost, dial). Red-proof each by dropping its `whyOff`.
5. **(a) Reasons for the 15 still open** (Calendar chip, One table fewer in both files, budget dial keys, Preview what guests see, hiring Read this link) using `whyOff`; lodging's two wait for `neu-lodging-fixes`. Check: a crawler over every door that fails on any `:disabled` with no title or described text.
6. **(b) Owner: the three `quiet` keys.** Visible line, or leave the reason screen-reader-only. And which disabled controls should disappear instead of being disabled (GOV.UK).
7. **(a) Make D3's depth check stronger:** the "one step open" test passes with the fault in. Add the record row assertion there.
8. **(c) Real people:** a screen reader (VoiceOver) pass for the plain rows, the Escape-closes-the-menu path and focus return; a real iPad rotation. Nothing here used a device.

## Not verified

- The default look's vendor flow (no "Hire" button on that page; the pill and Done were driven in the neu look only), and the vendor row reopening after Done (my row selector found nothing; `rowFound` 0).
- 820x1180 in the default look: the rail is tucked behind a menu and my door failed on both builds; I fixed the helper and the re-run could not start (a port in use on the slot), so those cells were not seen. The D6 turns at 820/1180 were run, not as default-look doors at 820.
- Messages at 1024 and up (opens beside Your plan, skipped), the Day dial's own disabled Earlier/Later, cohost, venue, budget and flights disabled states (read in code only), light theme for D4 and D6 dialogs beyond neu-light D6, the phone rotation, WebKit, real iPad, VoiceOver, signed-in screens.
- Names on the known-live list outside the 15 regression specs were not run.

# Receipt fixes and the Food price chain: independent re-score (December 13, 2026)

Scored from `origin/neu-preview` at `208f8d45f` (branch `score-receipts-food`). I built none of this. Everything below was run in a real browser (Playwright, headless Chromium, reader and photo routes mocked, nothing real called) or in vitest and jest. Screenshots, the probe specs, and the raw PROBE output are in `hostv2/review-artifacts/score-receipts-food/` (probes under `probes/`; the specs are stored as `.txt` so they do not run in CI).

Bar: 10+, no "almost ready".

## Scores

| Build | Score | Verdict |
|---|---|---|
| 1. Photo receipt fixes | **8.0** | Not blessed. The prior rule break is closed. Two holes in "nothing is read without a tap" remain, and the fix introduced one false label. |
| 2. Food: portion meter and price line chain | **6.5** | Not blessed. The price line prints arithmetic that is false (4.99 a lb x 3 lb = $15), a found price drifts after changing the amount and back, and the opened line shows three different per-guest figures. |

## What I ran

| Run | Result |
|---|---|
| `neuPhotoReceipt.spec.mjs`, all 7 projects, built bundle (`AUTH_BYPASS=false npm run e2e:build`) | 175 passed, 0 failed (7.7 min) |
| `neuFoodPriceChain` + `neuFoodParity`, all projects (landscape project is 860x430) | 321 passed, 36 skipped (phone-only tests skip off the mobile project), 0 failed (10.3 min) |
| vitest `aClashingReadingIsNotPutInABlankTotal`, `aPhotoGoesToTheReaderOnlyWhereTheScreenSays`, `aPhotoReceiptIsOnlyADraft`, `aReceiptPhotoKeepsOneNumberAndOneWeek`, `aSkippedLineIsNotBought` | 37 passed |
| `thePriceLineChain.test.js` (react-scripts test; plain `jest` cannot parse it) | 9 passed |
| My probes: `zzScoreReceipt` (9 tests, desktop) and `zzScoreFood` (7 tests, desktop; F6 fails on a harness-visible fact, see F-12), plus two small follow-ups (R-H, R-I, F8) | all printed; results below |
| Backend `test_receipt_photos.py`, full jest, canvas pixel comparison | NOT RUN |

## Red-proofs (fault put back, guard watched failing, restored by copy; `git status` clean after)

| Fault | Guard | Result |
|---|---|---|
| Replace photo calls `choose('read')` | `aPhotoGoesToTheReaderOnlyWhereTheScreenSays` | FAILED 2 tests (good) |
| A clashing reading is allowed to prefill a blank total | `aClashingReadingIsNotPutInABlankTotal` | FAILED 1 test (good) |
| An effect calls `readAgain()` when the photo URL arrives | same file as row 1, and `aPhotoReceiptIsOnlyADraft` | FAILED 2 tests (good; the prior review found only e2e guarded this) |
| `!i.skipped` removed from the bought count at `playbooks/index.js` 7144 | `aSkippedLineIsNotBought` | FAILED (good) |
| "Sends the photo to Anthropic's AI again." deleted from the Read again note | vitest `aPhotoGoesToTheReaderOnlyWhereTheScreenSays` | **stayed green (8 of 8).** Only the e2e RP3 spec asserts that sentence. The vitest guard checks the structure of the source, not that Read again says it sends. |

Weakness worth knowing: the vitest reader guards are regexes over the JSX source. They caught the three faults above, but they would not see a send that is reached by another route (see F-2).

## Build 1: receipts, per finding

Status: CLOSED = I ran it and the fault is gone. OPEN = I reproduced it. NOT VERIFIED = I did not run it.

| # | Finding (prior review) | Status | Evidence |
|---|---|---|---|
| R-1 | Replace photo read the photo with only "Swaps in a new photo" | CLOSED | Probe R-B: Replace photo, then choose a file: reader calls 0, new file kept (posts 2), old file deleted. Note reads "Swaps in a new photo. Not read. The old one is deleted." Red-proof row 1. |
| R-2 | Send disclosure hideable ("Hide photo details") | CLOSED | Probe R-A at 390, 820, 1440: with details hidden, "Read from a photo" still has "Sends the photo to Anthropic's AI" beside it, and Read again still says it sends. "Try another photo" has its own line (builder spec :151, passed). |
| R-3 | A clashing reading is pre-filled into a blank total | CLOSED | Probe R-A: blank field plus clash gives field "" and Save disabled at all three widths; "Keep mine" with a blank field shows "Type the total to keep yours" and stays disabled; "Use the photo's total" fills 55.40 and enables Save. Red-proof row 2. |
| R-4 | "Keep mine" is a dead button | CLOSED | Probe: tapping it sets the pressed state or the hint; builder spec RP5 types over it. |
| R-5 | Read again wording | CLOSED | The note says it sends the photo, replaces only the total it filled, and (with a clash open) clears Keep mine. |
| R-6 | Photo visibility line untrue | CLOSED as copy, OPEN as a ruling | Reads "The people hosting this plan and your studio's members can see it." That matches the backend `_assert_event_studio_read` (studio members plus co-hosts). Whether a studio member may see a receipt photo is still the owner's call (b). |
| R-7 | Disabled-Save hint collides with Save, off the phone screen | CLOSED | Hint top/bottom vs Save: 390: 810-828 vs 756-802 (viewport 844); 820: 936-954 vs 882-928; 1440: 806-824 vs 752-798. No overlap, inside the viewport. |
| R-8 | Retention paragraph hidden under Save at 1440 | CLOSED | Retention bottom 607 vs Save top 778 (1440); 697 vs 908 (820). |
| R-9 | Clash card begins at the Save bar on a phone | CLOSED for the clash card | 390: card top 19 after scroll-into-view, Save top 688 (blank) or 782 (kept, card 349-697). The failed-read card at 390 I did not measure myself; the builder's spec asserts it and passed. |
| R-10 | Heading overlaps the note by 4px | CLOSED | Measured -4 (no overlap) at 390, 820, 1440. |
| R-11 | Keep and Read buttons misaligned at 1440 | CLOSED | Both top 264, height 44. |
| R-12 | Saved card shows no photo mark | CLOSED | Card text: "Butcher $55.40 ... Photo kept Edit Delete". "Photo kept" is a button and opens the viewer (probe R-E, `[data-photo-viewer]` count 1). |
| R-13 | Match line said "the total you typed" when the read filled it | CLOSED by builder spec only | Code at `ReceiptSheet.jsx` 371 uses `fromRead`; I did not re-probe the string. |
| R-14 | Cancel beside Save on wide sheets | CLOSED | Screenshot `rcpt-1440-3-kept.png`: Cancel beside Save. |
| R-15 | Draft tag says "Draft, not saved" on a saved receipt | **CHANGED, now wrong in a new way (see F-3)** | Saved receipts now say "Read from the photo, check it" even when there is no photo. |
| R-16 | RP6b: 22 of 24 failure messages never opened by a spec | OPEN (not re-run) | I did not feed the other messages through. |
| R-17 | CORS and CSP of Read again's signed-URL fetch | NOT VERIFIED | Unchanged from the prior report. The e2e mock supplies its own CORS header. |
| R-18 | Empty first look: no hero, privacy wall, Draft tag unexplained, two controls for "keep" | OPEN | Screenshot `rcpt-390-1-empty.png` is unchanged in structure: three equal buttons, a 5-line paragraph before the first action, a disabled Save as the only lit key. All (b) rulings. |

### New findings on Build 1

| # | Finding | Status | Evidence |
|---|---|---|---|
| F-1 | **A double-tap on "Read again" sends the photo twice.** `readAgain` is async (fetches the signed URL) and only then sets `reading`, so the second tap gets through. | OPEN | Probe R-G: reader calls went from 1 to 3 after one double-click. Both taps are explicit, but one intent costs two sends to Anthropic. "Read from a photo" double-click: 1 call (the file chooser absorbs it). |
| F-2 | **The hidden file input reads when activated directly.** `modeRef` starts as `'read'`, and the input is exposed (aria-label "Choose a photo of the receipt", 1px, `visibility:visible`). Anything that activates it without a button (a screen reader, voice control, a spec) sends the photo with no button that says so. | OPEN | Probe R-I: set a file on the bare input of a fresh sheet: reader calls 1. This is also how every existing spec drives it, so the specs cannot see the hole. |
| F-3 | **"Read from the photo, check it" is shown on any saved receipt, including a typed one with no photo.** | OPEN | Probe R-H: a typed $40 receipt, reopened with Edit, tag reads "Read from the photo, check it", photo row count 0, reader calls 0. Code: `draftTag = draft.receiptId ? ... : 'Draft, not saved'`. Screenshot `rcpt-390-R-H-typed-edit.png`. |
| F-4 | A read already in flight still applies after "Remove photo". | OPEN, minor | Probe R-C: Remove tapped while the read was pending; the read then filled 55.40 and showed "What the photo showed" for a photo that is gone. The draft is still unsaved (0 receipts), so no rule is broken, but the screen says it read a photo she removed. |
| F-5 | Default (non-neu) look: the "Read from a photo" button has no send text beside it; the send is disclosed only in the paragraph. | OPEN, (b) | Probe R-F. Nothing is read unasked (0 calls idle). This is the shipping look when `?neu=1` is off; the fix only reached the depth look. |

### Owner rules, tried to break

| Rule | Result |
|---|---|
| Nothing is read without a tap on a button that says so | **Not fully held.** Idle never reads (probes: 0 calls idle in every state, 1.5 s waits; Replace, Keep only, reopening a saved receipt: 0 calls). But F-1 (double-tap sends twice) and F-2 (the bare input reads). |
| A photo is a draft until confirmed | Held. Probe R-B and R-E: a read fills the field only; saving stores the field value; Done leaves `foodReceipts` empty. A clashing reading is not put in a blank total. |
| Never invent a number | Held. A blank clash stays blank; nothing is filled from the lines. |
| Remove photo keeps the receipt | Held (builder spec RP7 and the saved-card flow; the file is left to the sweep, copy says so). |
| Offline | Held. Probe R-D: Read again offline says "Reading needs a connection. Photos aren't read later, so type the total now."; photo stays kept; typing 50 and saving works offline. |
| A second photo | Held for Replace (old file deleted, posts 2). Try another photo replaces the kept one. |
| Retention copy vs backend | Held. Screen: "deleted at least 7 days after the plan's last edit"; `RECEIPT_PHOTO_GRACE_HOURS` 168 = `SWEEP_GRACE_HOURS` 168; migration 043 requires both `p.created_at` and `e.updated_at` older than 168 hours and the receipt no longer naming the photo, so "at least 7 days after the plan's last edit" is accurate. Plan deleted: due at once (matches "next nightly sweep"). Account delete removes files (`account.py` 88-93). Not proven: that migration 043 is applied in production. |

## Build 2: food, per finding

| # | Finding | Status | Evidence |
|---|---|---|---|
| FD-1 | Chain order amount, meter, ONE price line | CLOSED | Builder spec passed; screenshot `food-F1-found-390.png` shows amount, meter, then one line with a tag. |
| FD-2 | Paid replaces estimate; paid line "$42.50 paid · about $4.25 a lb" | CLOSED | Probe F3, screenshot `food-F3-paid-mismatch-390.png`. |
| FD-3 | Changing the amount after paid must not rescale paid | CLOSED, with a hole (FD-7) | Probe F3: paid 42.50 at 10 lb, amount 12: still $42.50, note "The amount no longer matches what was paid.", stored `foodLocked` 42.5. Survives reload and a second change (14); clears at 10. `foodPaidQty` is persisted. |
| FD-4 | Meter never shows money or moves with price | CLOSED | Builder spec; no `$` in the meter text. |
| FD-5 | Per-unit only for weight units | CLOSED for lb, oz, kg, g | Probe F7: 13 non-weight lines show estimate ranges only. Grammar: "$1.25 a oz" ("an oz"), minor. |
| FD-6 | **The price line prints arithmetic that is false.** The found form rounds to whole dollars, and the line then prints per x amount = total. | **OPEN, new** | Probe F1 (stored total is `Math.round(per * qty)`): "$4.99 a lb × 3 lb = $15" (14.97), "$4.50 a lb × 7 lb = $32" (31.50), "$4.50 a lb × 11 lb = $50" (49.50), "$3.33 a lb × 9 lb = $30" (29.97). All tagged "found", with no "about". Screenshot `food-F1-found-390.png` shows "$3.33 a lb × 9 lb = $30". The builder's own spec asserts `Math.round(4.5*qty)`, so it enshrines the false equation for odd amounts. |
| FD-7 | **Found price drifts silently when the amount changes and changes back.** | **OPEN, new** | Probe F2: found $4.50 x 10 = $45; amount 7 gives $32 (rescale rounds); amount back to 10 gives "about $4.60 a lb × 10 lb = $46", tagged "typed". The price she typed (4.50) is gone and the total moved by $1 with no word. Same family as FD-6: the total is whole dollars while the unit price has cents. |
| FD-8 | Per-unit price not kept across reload (builder admission) | CONFIRMED, honest | Probe F4: found $4.50 x 10, reload: "about $4.50 a lb × 10 lb = $45", tagged "typed". The user sees "about" and loses the "found" tag and the price field empties. No wrong number, but a found price becomes a typed one. |
| FD-9 | Receipt-paid lines have no `foodPaidQty`, so the amount can change with no note and the derived per-unit silently recomputes. | OPEN at the lib level, not driven in the UI | `priceLine(lb({qty:12, locked:42.5}), {real:true})` gives "$42.50 paid · about $3.54 a lb" with no note (was $4.25 at 10 lb). Output in `probes/priceLine-edge.mjs.txt`. The builder's own comment says a receipt-paid line has none. I did not drive a receipt through the UI to see it. |
| FD-10 | Zero amount | OPEN, minor | Probe F2: amount 0 accepted ("0 lbs"); the meter vanishes; the line falls back to "$46" with no per-unit part. No crash. |
| FD-11 | Huge amount | Held | 99,999,999 lb: "$4.50 a lb × 99999999 lb = $449999996", no overflow (sheet and page scroll width 0). |
| FD-12 | Bad price input | Held | "-3" and "abc": the found form shows its error and leaves the line unchanged. A price of 0 is accepted ("$0.00 a lb × 10 lb = $0"). |
| FD-13 | Double-tap "Use it" | Held | One write ($45). |
| FD-14 | Undo | OPEN, minor | Probe F8, all 7 projects: the toast's Undo is `inert` while the item sheet is open (the sheet is modal), so it cannot be tapped there. After closing the sheet, Undo works (stored `foodLocked` `{}`). |
| FD-15 | Unit switch lb to oz | NOT DRIVEN | No unit switch exists in the opened line. At the lib level a 10 oz line prints "$4.50 a oz × 10 oz = $45". |
| FD-16 | **W15 head count: three per-guest figures in one panel.** | **OPEN** | Screenshot `food-F1-found-390.png` (9 lb): the head says "1 lb a guest · 14 guests", the sentence says "About ¾ lb a guest. The aim is 1.17 lb a guest for 12", while the plan is for 12. The meter sentence was changed to say 12; the head was not. The builder's spec only asserts the sentence does not contain "14". Board W15 draws one figure (½ lb a guest for 12). |
| FD-17 | W15 sentence versus board | PARTLY | Board: "About ⅘ lb a guest. The aim is ½ lb for 12 — so plenty, and leftovers likely. That's yours to keep: you set it." Built: "...for 12, so it may run short. That's yours to keep: you set it." Comma for the em dash and a different aim figure. The board's own numbers do not agree with each other (aim "5.4 lbs" against ½ lb x 12 = 6), so I judge fidelity by structure: fill, notch, sentence, "Back to N" link all present. The board's second line ("Chicken 4.9 lbs · no per-guest aim for this one yet") is `noAimLine`, not seen in any line I opened: every line I opened has a meter (probe F7, `none` 0 on 13 lines). Notch contrast 3:1 asserted by the builder spec, which passed; I did not measure it. |
| FD-18 | C24 footnote, "Tell the N bringers", "Noted" | CLOSED on phone, as the spec says | Builder specs passed on the mobile project: footnote, 44px keys, one lit key, Noted clears the card, no bringers means no Tell key. Copy deviates from the board without a mention: board "Her words, as she wrote them, stay on this page", built "Their words, as they wrote them" (generalized for more than one person; reasonable, undeclared). Phone only: other widths keep the step card's own key. |
| FD-19 | W3 reachable at 860x430 | CLOSED | Landscape project (860x430) passed the hit-test spec: every option of every menu call is what a tap lands on. |
| FD-20 | W9: skipped lines not counted as bought | CLOSED | Guard exists and fails when the fault is put back (red-proof above); builder spec at `neuFoodParity` 435 passed. |

## Ranked fix list

(a) Code, with the machine check and the red-proof fault. My probe is the check; it currently shows the fault.

1. **FD-6 and FD-7, false and drifting price line.** Keep the found total in cents (do not round to whole dollars) or, if whole dollars is intended, print "about" and drop the equals sign when per x amount is not the total. Check: for per in 4.99, 4.50 and amount in 3, 7, 9, 11, parse the line and assert per x amount equals the total to half a cent, or the text starts "about"; and amount 10, 7, 10 returns the same total. Red-proof: current code (probe F1, F2 fail). Fix the builder spec that asserts `Math.round(4.5*qty)`.
2. **F-2, bare file input reads.** Start `modeRef` as `null` and ignore a file when no button set it, or default to `'keep'`. Check: a spec that sets a file on the input with no button tapped and asserts the reader was not called. Red-proof: restore the `'read'` default; probe R-I shows 1 call.
3. **F-1, double-tap Read again sends twice.** Set a guard (a ref or `reading`) before the first `await` in `readAgain`. Check: double-click Read again, reader calls go from 1 to 2, not 3. Red-proof: current code gives 3.
4. **F-3, wrong tag on a saved receipt.** Say "Read from the photo, check it" only when the draft has a read; otherwise nothing or "Saved receipt". Check: typed receipt, Edit, tag does not contain "photo". Red-proof: probe R-H.
5. **FD-16, one per-guest figure.** Make the head line use the same planned head count as the sentence, or drop the "1 lb a guest · 14 guests" part when the meter is on. Check: in the opened line, every "a guest" figure and every "for N" uses the planned head count. Red-proof: current screenshot.
6. **FD-9, receipt-paid lines.** Write `foodPaidQty` in `receiptSave` too, or do not derive a per-unit price when the amount is unknown. Check: pay via a receipt, change the amount, the note appears.
7. **F-4.** Cancel the in-flight read when Remove photo is tapped, or drop its result.
8. **FD-14.** Make the toast's Undo reachable above a modal sheet, or put Undo inside the sheet.
9. Guard weakness: add a vitest or e2e that fails when Read again's note loses "Sends the photo"; the vitest guards are source regexes.
10. R-16: table-driven spec for all 24 reader messages. FD-10: reject or flag an amount of 0.

(b) Owner ruling

1. Whether studio members, not only co-hosts, may see a receipt photo (R-6). The screen now says so honestly.
2. The empty first look: one hero ("Read from a photo" lit, Save quiet until there is a total) or accept none; whether to keep both "Keep a photo only" and the "Keep the photo with this receipt" switch; whether "Draft, not saved" stays (R-18).
3. Toast number: receipt total or party share (RP7), and the non-neu look.
4. Whether the default (non-neu) "Read from a photo" button needs the send line beside it (F-5).
5. W15: which per-guest figure is the host's number (FD-16), and whether the sentence keeps the board's em dash and its numbers.
6. C24 "Their words" versus the board's "Her words".
7. Whether a found price should be stored in cents, or whole dollars is intended (decides FD-6's fix).

(c) Real players

1. One real receipt through a real signed URL on the live profile (CORS, CSP, five-minute expiry), including Read again.
2. A first-timer and a skeptic reading the empty sheet cold: do they understand "Keep a photo only", the Draft tag, and what "Anthropic's AI" means before the first tap.
3. A host splitting a real bill with the price line: do they trust "$4.99 a lb × 3 lb = $15", and do they notice the head line and the meter sentence disagree.
4. A screen-reader or voice-control user on the receipt sheet (F-2).
5. A co-host and a studio member who is not a co-host on a second device.

## What I could not verify

- Backend tests, full jest, and the receipt reader against a real model or real receipts were not run.
- CORS and CSP of the signed-URL fetch; a real Safari or iPad; one-handed reach.
- Pixel fidelity to the boards: I read W15, C24, W3 and W9 as text and structure only and did not render them beside the build. W15's notch contrast, C24's lit-key count, and the W3 hit test are the builder's specs, which passed; I did not independently measure them.
- The failed-read card position at 390 and the "Matches the photo's total." string I took from the builder's passing spec, not from my own probe.
- The 22 untested failure messages (R-16).
- FD-9 through the UI (receipt-paid line with an amount change): shown only at the lib level.
- Unit switching (no control found); undo of a paid price (my F6 test timed out on the inert Undo before reaching it).
- My probes ran on the desktop project (the F8 follow-up ran on all 7); phone-specific layout behavior outside the builder specs was not probed.
- That migration 043 is applied in production.

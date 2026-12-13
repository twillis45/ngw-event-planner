# Photo-receipt depth look: independent design score against the leaders

Date: December 13, 2026. Build scored: `origin/neu-preview` at `051b769b4`, `?neu=1`, `AUTH_BYPASS=false npm run e2e:build`, rendered in headless Chromium with the reader, status and photo routes mocked (nothing real was called). Boards: canvas `Xs2NMYKQ9LpKQv4iwF2nUv`, page food-flow, RP1 to RP8b, RP-D, RP-IP (RP* files only). The reviewer did not draw or build these screens and changed no app code.

Harness: `hostv2/review-artifacts/receipts-score/score.spec.mjs` (throwaway; copied into `e2e/` to run, the copy and the local port edit to `playwright.config.mjs` were removed before commit). Screenshots and per-state `measure-*.json` / `geom-*.json` sit beside it. 22 of 24 first-run tests passed; the two failures (viewer at 820 and 1440) were a harness fault (it clicked a hidden thumbnail), fixed and re-run green. Widths 390x844, 820x1180, 1440x900.

## Verdict

**No state reaches 10 against the leaders.** Best are the wide kept-photo layout (about 8) and the figures-disagree card (about 7.5). The lowest is the empty first look (about 5.5).

Why the best do not reach 10: at rest, the wide layout hides its retention paragraph under the pinned Save bar at 1440 (measured), and the clash card on a phone starts exactly where Save begins (card top 788, Save top 789), so the strongest screen is mostly out of sight until she scrolls. The empty state has no hero action: the only lit key on screen is the disabled Save. The saved receipt in Your money shows no sign a photo is kept, which every leader's saved record does. "Draft, not saved" appears unexplained, and also on an already-saved receipt. And a 10 includes what only people at a table can award (first-timer comprehension, one-handed use, the skeptic's trust), which no script awards. Those are listed as category (c) below, not claimed.

Where the build is ahead of the leaders: the privacy line sits at the point of action ("Sends the photo to Anthropic's AI"), the hosts-only rule is stated, the typed total beats the read total, and a clash is named with both numbers. The leaders I could open disclose little or nothing at the point of capture.

## Leaders scanned first (before scoring)

| Leader | What I opened | What it shows | Status |
|---|---|---|---|
| Expensify SmartScan | Mobbin iOS "Confirm details" screens ([one](https://mobbin.com/screens/c2129ebe-e9d2-4169-bcef-57fa1ae0f294), [two](https://mobbin.com/screens/b4304d47-df30-4453-b09f-ccec8ae29cdb)); [help: Troubleshoot SmartScan](https://help.expensify.com/articles/new-expensify/reports-and-expenses/Troubleshoot-SmartScan-Issues); [product page](https://use.expensify.com/receipt-scanning-app) | Receipt image as a large block above the fields; amount, merchant, category, date as rows each marked "Required" until filled; one full-width "Create $10.00 expense" CTA that carries the amount. A scan that cannot find date and total fails, tells you to enter manually, and the photo can be replaced. | Screens and help text read. Privacy: no official retention period found; the subprocessor list mentions long-term encrypted storage of receipt images. No per-screen privacy line seen. |
| Dext | [Help: duplicate documents](https://help.dext.com/en/articles/216124-how-does-dext-handle-duplicate-documents) | A suspected duplicate is held as "To review" with an amber dot, nothing deleted until a person decides; the recommended setting is Review. | **Help article only. No Dext app screens opened (unverified).** |
| Splitwise | Mobbin iOS: [add-expense sheet](https://mobbin.com/screens/80642174-05d9-4c9c-b05f-bf22778e8f5c) ("Take a picture / Choose from Library / Scan receipt"), [Confirm items](https://mobbin.com/screens/9a5af576-4e42-476a-b512-75855c6baef9) screens | Receipt thumbnail beside Subtotal / Tax / Grand total, then the item list with "Add, delete, or modify" and one "Next" button. | Confirm and add-expense screens read. **No figures-don't-add-up warning found** (a web search found no official article; unverified whether one exists). |
| Fetch | Mobbin iOS [receipt result](https://mobbin.com/screens/50e35911-d5d1-4aca-9b4d-d72f07c932b9); [help: Why was my receipt not accepted](https://help.fetch.com/hc/en-us/articles/360046855734) | Saved result shows store, date, total, the line, and "You can update this receipt for 3 more days"; "Snap another" and "Continue". A rejected receipt is explained in checkable terms: store name, date and total must be sharp and in frame; "Correct receipt" fixes it. | Read. |
| Other (context only) | Mobbin: Airwallex "Uploading receipts" ("Receipts will match with card expenses using AI") | One line of AI disclosure on the upload screen. | Seen. |

Not opened: any leader's in-app privacy or retention screen for a kept receipt photo; any leader's "failed read" screen as a rendered screen (only their help text).

### Structural properties the leaders share (the scoring columns)

- **C1 Evidence beside the fields.** The photo and the numbers are on one screen (Expensify image above the rows; Splitwise thumbnail beside Subtotal, Tax, Grand total).
- **C2 Read values are pre-filled, editable, and one action dominates.** No separate "draft" tag; the fields are the draft. Missing values are labeled "Required", and a single bottom CTA (carrying the amount in Expensify) is the one hero.
- **C3 A failed or doubtful read names the cause in checkable terms and offers fix-the-photo or type.** Fetch: store, date, total sharp and in frame. Expensify: date and total unreadable, enter manually or replace. Dext: hold for review, never silently delete.
- **C4 The saved record keeps the photo visible, with a bounded edit window.** Fetch "update for 3 more days"; Expensify detail with the receipt; Splitwise thumbnail on the record.
- Plus, scored for this product's own rules: first-timer comprehension, trust and privacy clarity, fidelity to its board.

## Scores (1 to 10)

Phone = 390. Wide = 820 and 1440. "-" = the column does not apply to that state. Fidelity is judged from the board's text and structure against the built DOM; I did not render the boards for a pixel comparison (unverified).

| State (board) | C1 evidence | C2 hero and prefilled | C3 failure/doubt | C4 saved photo | First-timer | Trust/privacy | Fidelity | Overall |
|---|---|---|---|---|---|---|---|---|
| S1 Empty sheet (RP1) | - | 4 | - | - | 5 | 8 | 6 | **5.5** |
| S2 Reading (RP2, RP2b) | 6 | 6 | - | - | 7 | 8 | 7 | **6.5** |
| S3 Draft read (RP3) phone | 6 | 7 | - | - | 5 | 8 | 7 | **6.5** |
| S4 Kept photo row (RP3, RP4) phone | 6 | 7 | - | 6 | 6 | 8 | 8 | **6.8** |
| S5 Figures disagree (RP5) phone | 6 | 6 | 8 | - | 6 | 8 | 7 | **6.8** |
| S5 Figures disagree wide | 9 | 7 | 8 | - | 7 | 8 | 7 | **7.7** |
| S6 Failed read (RP6, RP6b) | 6 | 6 | 8 | - | 7 | 8 | 7 | **7.0** |
| S7 Saved, photo removal pending (RP8) | - | 6 | - | 6 | 5 | 7 | 8 | **6.3** |
| S8 Saved card in Your money (RP7) | - | - | - | 4 | 7 | 7 | 9 | **6.8** |
| S9 Viewer (RP8b) | 8 | - | - | 7 | 8 | 7 | 9 | **7.8** |
| S10 Wide kept layout 820 / 1440 (RP-IP / RP-D) | 9 | 7 | - | 7 | 7 | 8 | 6 | **7.5** |

Reasons, with evidence (each from a screenshot I read, plus measurement):

- **S1.** Three equal buttons ("Read from a photo", "Keep a photo only", "Hide photo details"); the only lit key my probe found on screen is the disabled "Save receipt". The Total field is auto-focused with a "63" placeholder, which reads like a value. "Draft, not saved" is shown but never explained. At 1440, "Keep a photo only" is not aligned with "Read from a photo" (about 10px lower and taller). The privacy paragraph is a 16px wall of text before the first action.
- **S3/S4.** After a read, the line says "Total on the photo $55.40 · Matches the total you typed." when she typed nothing; the read filled it. The board has this same string, so it is faithful and wrong. The kept photo at 390 is a tiny thumbnail (about 64px) that needs a tap to verify against the numbers; at 1440 it is 444x630 beside the fields.
- **S5.** The strongest warning on any screen: both numbers named, hers kept, one tap for the photo's. But on the phone the card is 348px tall, starts at the pinned Save bar (card top 788, Save top 789), and the same figure appears three times (the plain "doesn't match" note, then Mine/Photo's columns repeating the total, the party line and the item line). At 820 the card is entirely below the bar at rest.
- **S6.** Cause plus two fixes (type, or try another photo); the photo stays kept. At 390 the "Try another photo" button is cut by the bottom edge at rest, and the "Enter the total to save" hint collides with Save.
- **S7.** Editing a saved receipt still says "Draft, not saved" in the title, which is false for a receipt that is saved. "Deleted at least 7 days after the plan's last edit, so Undo works until then" is accurate and hard to parse for a first-timer.
- **S8.** Contrast and tap targets pass (Edit and Delete both 44px+). The card shows $55.40, the party split and "Covered 1 item", with no thumbnail, paperclip, or "Photo kept" mark, and no way to open the photo from the card. All three leaders show the receipt image on the saved record. RP7 does not show one either, so fidelity is high and the leader column is low.
- **S9.** Full-bleed image, Close at 44px high (75px wide). No store, date or total in the viewer. Pinch zoom not tested (unverified).
- **S10.** The photo is large beside the fields as the boards ask. At 1440 the retention paragraph bottom is 803 and Save top is 780: hidden under the bar at rest (measured). The board RP-D has Cancel beside Save; the build has Done only. At 820 the sheet is about 730px tall in a 1180px window and the clash note is clipped under Save.

## Measurements

All numbers are from the page, per state, at 390 / 820 / 1440 (files in `hostv2/review-artifacts/receipts-score/`).

**Tap targets (need 44px), every button, input, switch and tab inside the sheet:** zero controls under 44px at any width, in all 8 sheet states and the saved card (Edit, Delete). The one 1x1 hit is the visually hidden file input ("Choose a photo of the receipt"), which is not a visible control.

**Horizontal overflow:** none. `scrollWidth <= innerWidth` in every state at all three widths.

**Contrast (WCAG AA 4.5:1 small text), computed with the repo's `contrastOf`:**

| Element | Ratio | Size |
|---|---|---|
| Draft tag "Draft, not saved" | 10.21 | 13px |
| "Sends the photo to Anthropic's AI" | 10.21 | 13.5px |
| Disabled Save hint "Enter the total to save" | 10.21 | 16px |
| Retention line (wide) | 10.21 | 16px |
| Photo details paragraph | 10.21 | 16px |
| Reading Cancel note | 10.21 | 13.5px |
| Error card text and title | 13.53 | 13.5px / 16px |
| Pending-removal card | 13.53 | 16px |
| Clash card | 13.53 | 16px |
| Kept-photo actions, kept row | 13.53 | 16px |
| "Not matched to shopping lines yet." | 10.21 | 16px |

Every measured text element clears 4.5:1 (minimum 10.21). The disabled "Save receipt" label itself was not in the measured set (the label is dimmed by design; unmeasured, noted).

**One hero (attention system).** neuAudit R6 passes everywhere: one lit key (Save receipt). Distinct text colors on the sheet: 3 on S1, S2, S6; 2 on S3 to S5, S7. The largest text is the 22px total once a total exists ($55.40, $60, $45.40), so a hero exists once there is a number. On S1 and S2 nothing dominates (largest text is the 16px title) and the single lit key is disabled.

**Collisions and clipping (geometry probes, `geom-*.json`):**

| Probe | 390 | 820 | 1440 |
|---|---|---|---|
| Disabled-Save hint overlaps the Save button | 8px; hint bottom 852 > viewport 844 | 8px | 8px |
| Clash card top vs Save top (card visible at rest if smaller) | 788 vs 789 (card starts at the bar) | 922 vs 915 (below it) | 624 vs 781 (visible) |
| Clash card height | 348px | 520px | 314px |
| Retention text bottom vs Save top | n/a (not shown) | 848 vs 915 (clear) | **803 vs 780 (hidden under Save)** |
| "Your split, by your estimates" heading overlaps "Not matched to shopping lines yet." | 4px | 4px | 4px |
| Kept photo size | about 64px thumbnail | 271x406 | 444x630 |

**neuAudit R7 (controls whose center is covered, at the scrolled-to-top state):** flagged "Store on the receipt", two buttons, and "Total on the receipt" at 820 in S3 to S6; "Not for the party" at 390 in S7. These sit under the pinned Save bar and are reachable by scrolling, so I treat them as the same clipping finding, not as unreachable controls. The "Choose a photo" flag is the hidden file input and is a false positive.

## Lenses (as lenses, not impersonations; nothing below is what a real person said)

- **A first-timer who shuts the laptop when confused.** Would stall on "Draft, not saved" (never defined, and it shows even on a saved receipt), "Keep a photo only" next to a switch labeled "Keep the photo with this receipt" (two controls for one idea), and "Use the photo's total" (clear only after the clash card's first line). Would understand what happens to the photo only after reading a 4-line paragraph; the buttons themselves carry no consequence except "Sends the photo to Anthropic's AI".
- **A hosting practitioner splitting a bill after a party, on a phone, one-handed.** Gets a good result when the read works (22px total, one Save). Loses time at the fold: the hint under Save is partly off-screen, the clash card begins at the Save bar, the failed-read button is cut, and the 64px thumbnail forces a tap to check the receipt. Edit and Delete on the card are 44px+ and reachable.
- **A skeptic about sending a receipt photo to an AI.** Gets the strongest point in the category: the consequence is stated on the very button that sends it, hosts-only is stated, Remove photo keeps the receipt, and Cancel says what stays kept. Would still want the retention rule at the moment of choosing Keep (it appears only on the wide layout and in the pending-removal card, not before the first save on a phone), and "Anthropic, the company behind the reader" explained once, not on every look.

## Ranked fix list

Tags: (a) code with a named machine check and the red-proof fault; (b) owner ruling or taste call; (c) real players.

1. **(a) The disabled-Save hint collides with Save and falls off the phone screen.** Check: `receiptsHintClear` asserts at 390, 820 and 1440 that `[data-neu-rs-hint]`'s rect does not intersect Save's rect and its bottom is at most `innerHeight`. Red-proof: put back the current CSS, which measures a 8px overlap and bottom 852 against 844, and the check fails.
2. **(a) The wide retention paragraph is hidden under Save at rest at 1440; the clash note is clipped at 820.** Check: assert that at rest, every `[data-neu-rs-retention]` rect bottom is at most Save's top (or the side column scrolls and says so). Red-proof: current build is 803 vs 780.
3. **(a) The clash card and the failed-read button start at or under the pinned Save bar on a phone.** Check: on appearance, the clash card or error card top is at least 120px above Save's top, e.g. scrolled into view. Red-proof: current 788 vs 789 at 390.
4. **(a) A saved receipt that has a photo shows a visible "photo kept" mark and opens the viewer from the card.** Check: for a receipt with a photo, `[data-receipt-card]` contains a thumbnail or labeled control; for one without, it does not. Red-proof: remove the marker and the first assertion fails. (This is the biggest gap against C4.)
5. **(a) Truthful source in the match line.** When the total came from the read, the line must not say "the total you typed". Check: fill from the read with nothing typed, assert the text does not contain "you typed". Red-proof: the current string "Matches the total you typed." fails it.
6. **(a) Heading and note overlap by 4px in the split section.** Check: previous sibling's bottom is at most the note's top. Red-proof: current build overlaps by 4px at all widths.
7. **(a) "Keep a photo only" is not aligned with "Read from a photo" at 1440.** Check: both buttons share a baseline and height within 2px. Red-proof: current is about 10px off.
8. **(b) Owner: what does "Draft, not saved" mean, and does it appear on a saved receipt?** Options: keep on new receipts only and show "Editing saved receipt" on edit; or drop the tag, as the leaders do, and let the fields be the draft. This is a ruling because the tag is a board-level choice and the hosts-only, draft-until-confirmed rule leans on it.
9. **(b) Owner: one hero on the empty sheet.** Make "Read from a photo" the lit key and Save quiet until there is a total, or accept that the empty state has no hero. The attention system says one hero; today the hero is a disabled button.
10. **(b) Owner: one control or two for keeping a photo.** "Keep a photo only" plus a "Keep the photo with this receipt" switch say the same thing twice. Also: collapse the privacy paragraph after the first read, and drop the plain "doesn't match" note when the clash card shows (one explanation, not two; the test already hides the older check note).
11. **(b) Owner: Cancel on desktop.** RP-D shows Cancel beside Save; the build has Done only. Confirm the build is the intent.
12. **(b) Owner: the board's wording `Matches the total you typed` and "at least 7 days after the plan's last edit"** are the board's strings; fix #5 above departs from RP3, so the board needs the same change.
13. **(c) Real players.** First-timers read aloud what "Draft, not saved", "Use the photo's total" and "deleted at least 7 days after the plan's last edit" mean and what they expect happens to the photo; a one-handed host splits a real bill on a phone and times the fold problems above; skeptics judge whether "Anthropic's AI" at the button is enough or retention needs to precede the first tap; real devices and real receipts (the reader's output on glare, crumples and long receipts).

## What I could not verify

- Dext in-app screens (help-center article only).
- Splitwise's behavior when scanned figures do not add up (no official source found), so C3's leader baseline for "doubtful figures" comes from Dext's duplicate review and Fetch's/Expensify's failure rules, not a like-for-like screen.
- Any leader's per-screen privacy or retention disclosure for a kept photo.
- Board pixel fidelity (I compared board text and structure to the DOM, not rendered boards).
- Pinch-zoom in the viewer; real iOS Safari or an iPad (headless Chromium at those widths only); the real reader on real receipts; one-handed reach.
- The disabled Save label's own contrast (dimmed by design, not in the measured set).
- Whether `neuAudit` R7 flags at rest are only scroll reachability: I read them that way from the screenshots, but did not scroll-and-recheck each one.

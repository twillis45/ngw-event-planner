# Independent re-score: splash, lodging, flights, money (rescore-misc)

Scorer: independent, built none of this. Branch `rescore-misc` (fast-forward only). Previous score: `2026-12-15_SCORE_MISC.md` on `score-misc-splash-lodging-flights-money` (scored `bafab878a`). AFTER scored here: `6322a30bf` (`origin/neu-preview`). Owner bar this go-round: 8.0 ships to preview; the gap to 10+ is recorded, not chased; safety, correctness, dead controls and false claims fail regardless. Method per the owner's side-by-side rule: BOARD (canvas Xs2NMYKQ9LpKQv4iwF2nUv, dark only) next to BUILT, same viewport and theme, composites by `hostv2/review-artifacts/rescore-misc/composite.mjs`; every composite named below was opened and read.

## STATE (read this first)

| Part | State |
|---|---|
| Build `6322a30bf`, 80-cell capture (splash, lodging, flights, money; 0 `.err`), composites | DONE |
| Lodging rulings driven in a browser (`rescoreMiscRulings.spec.mjs`) | DONE |
| Crispness numbers on the Money plate and the Flights plate (`rescoreCrispness.spec.mjs`) | SEE "Edge crispness" (status line there) |
| `flightsTopOfScreen` x5 (iPad portrait flake count) | SEE "Flake count" |
| Named suites vs the known-red list | SEE "Runs" |

Reused, not re-derived (coordinator, 12/15): the plan-plate crispness numbers on `rescore-plan` and the corner measurement on `corner-radius`; see "Edge crispness".

## Scores (AFTER `6322a30bf`)

Boards exist for lodging step 2 (LD1, LD3, phone only), flights (FD1, FD2, FD8, FD9) and money (MN-D, MN-IL, MN7, YP1-D, YP1-IP). Splash has none (WL1 is the welcome, not the splash). No iPad-portrait money board.

| Item | Board | PREVIOUS | NOW | Bless at 8.0 |
|---|---|---|---|---|
| 1 Splash, wide screens | none | 6.5 | **6.5** | FAIL (card pinned at y 20; owner call on centering is open, not marked down twice) |
| 2 Lodging (step 2, booked stage) | LD1, LD3 | 5.0 | **5.0** | FAIL (step 2 untouched; `neu-lodging-find` NOT merged) |
| 3 Flights (desktop, iPad, phone) | FD1, FD2, FD8, FD9 | 8.1 | **8.1** | PASS, flake count below |
| 4 Money (desktop, iPad, phone) | MN-D, MN-IL, MN7, YP1-D, YP1-IP | 7.8 | **7.8** | FAIL (narrow) |

Nothing built for these four since `bafab878a`: the commits since are plan tiles, legend, dot dome, rim fan, plate sections and shell headings (`git diff bafab878a..6322a30bf -- hostv2/src` touches no splash, lodging, flights or money file; `NeuDeskPlan.jsx`, `planDoors.js` and `statusLegend.js` are the only name matches). So the four scores hold; what changed is verified below.

### 1 Splash (6.5, unchanged)
Capture cells re-run at 390, 1440, 1920, 2560, both themes, reduced motion: frame and mark size identical to `bafab878a` in every cell (frame y 20; 1280 wide; mark 154 px; 0 running animations under reduced motion). Card center y 470 against viewport center 540 at 1920x1080 and 720 at 2560x1440 (70 and 250 px high); horizontally centered. Composite `prevnow-splash-1920x1080-dark-rm.png` read: identical halves. The returning-visitor quick cut was left as is (owner). Wide-screen centering is an OPEN OWNER CALL.

### 2 Lodging (5.0, unchanged)
- `neu-lodging-find` is NOT merged into `neu-preview` (`git merge-base --is-ancestor` false at `6322a30bf`). Not scored.
- Step 2 text byte-identical to the first score at all 12 cells; 15 controls under 44 px at 1440, 1180 and 820, 2 at 390; booked stage 4 under 44 (1 at 390). Composite `sidebyside-board-LD1-dark-390x844.png` read: board is title, one raised card, three door keys, one primary key; built is a flat page with the venue warning and a seven-row checklist first.
- The typed-field label mis-pairing on the booked stage is STILL OPEN (read in `ruling-occasion-after-copy.png`: "Each person's share is due by" sits beside the deposit input, its date input wraps to the next line).
- 12/14 rulings, driven in a real browser this time (`rescoreMiscRulings.spec.mjs`, 3 passed, `shots/rescore-rulings.json`, six screenshots read or listed):

| Ruling | Result |
|---|---|
| "Is anyone traveling in?" row on create | PASS: a Bachelor weekend with no town shows `Travel | Is anyone traveling in?` (`ruling-create-0-ask.png`, row 298x46); one tap gives "Destination event", the next "Local event". Not confirmed by me: that a typed town answers it (my spec had answered "no" first; `lodgingFixesL8Travel` covers it, run below) |
| Copyable occasion note, copy button | PASS: "Copy the wording" (162x46) copied exactly the shown text (clipboard stubbed): "We're celebrating our anniversary: if possible, a late check-out or a quiet room. Thank you."; caveat "A request, not guaranteed. The front desk decides."; 0 send buttons |
| Typed share and deposit only, nothing collected | PASS: inputs "Deposit each person puts down" and "Each person's share is due by"; "You collect these yourself, through your own payment app. This app does not take or track payments."; no payment words. The ruling said "link out to the host's own payment app": there is text only, no link-out control (open question for the owner, not a defect) |
| No lodging lookup | PASS on the booked stage: the only outside request on load was Google Fonts. The looking stage's paste-unfurl lookup predates the ruling and was not exercised |

### 3 Flights (8.1, unchanged)
Capture cells: 0 controls under 44 px in all 24 cells; no sideways scroll; first fare row y 223 at 1440 and 1180, 245 at 820, 511 on the phone; text identical to the first score except the drafts view (a time string). Composites read: `FD1` desktop, `FD8` iPad portrait. Still departs from the board: extra "Booked so far 0 of 2" and "Four found" lines, four boxed sort cells where the board draws a flat strip, bright underlined 16-17 px "Remove" and "Type another total" links, and on iPad portrait the chosen-fare panel in flow where the board pins a bottom sheet. Prices all match ($683, $655, $703, $729; for two $1,366, $1,310, $1,406, $1,458).

### 4 Money (7.8, unchanged; every prior finding still open)
Capture cells re-run at 1440, 1180, 820, 390, both themes: the money figures are identical to the first score in every cell (`agree` and `moneyHits` equal). Seeded plan: page headline $623 = $2,000 - $1,377; well $1,377 expected; legend 204 + 231 + 250 + 292 + 400 = $1,377; spent $300; $1,077 still to pay; owed to vendors $350; phone hero "$623 left, $1,377 expected, $727 of it est., $300 spent". 0 controls under 44 px in the money card in all 8 cells; well 118x360 as the board; no sideways scroll. The dot dome and rim fan did not break the money plates (plates, rows and sidebar tile dots read in `sidebyside-board-MN-D-dark-1440x900.png`, `MN-IL`, `MN7`).

## Prior findings: CLOSED / STILL OPEN / NEW

| # | Prior finding | Status | Evidence |
|---|---|---|---|
| S1 | Splash card top-pinned, not centered at 1920/2560 | STILL OPEN (owner call) | frame y 20, center 470 vs 540 and 720 |
| S2 | Mark 154 px, leaders 40-60 px | STILL OPEN (brand choice) | markPx 154 all sizes |
| L1 | Step 2 "Go find some places" is a checklist, not LD1 | STILL OPEN | text equal; `neu-lodging-find` not merged |
| L2 | 15 controls under 44 px at 820 and up; bare 12 px links; caps kicker; "The party:" copy | STILL OPEN | JSON small=15; LD1 composite |
| L3 | Typed-field labels mis-pair at 1440 | STILL OPEN | `ruling-occasion-after-copy.png` |
| L4 | Booked-stage label wrap | not reproduced, as before | |
| L5 | Rulings unverified in a browser | CLOSED for three, one question (no link-out control) | table above |
| F1 | Flights 8.1, `flightsTopOfScreen:235` flake | see "Flake count" | |
| M1 | Rotated budget label hits the legend | STILL OPEN | MN-D, MN-IL, MN7 composites |
| M2 | Phone sticky key covers "Log a payment" | STILL OPEN | MN7 composite |
| M3 | No money figure on Your plan tile or hero at 820+ | STILL OPEN | Your plan yields only the $39 pass price; Next step 0 |
| M4 | Dot dome or rim fan broke money? | NO | composites |
| N1 | Dark right and top-right hairline soft (owner 15:26) | NEW, report only | "Edge crispness" |

## Edge crispness: dark vs light (report only; another builder is fixing it)

PENDING-RUN-MARKER

## Flake count (`flightsTopOfScreen`, iPad portrait Compare keyboard order)

PENDING-RUN-MARKER

## Runs

PENDING-RUN-MARKER

## Corrections to claims

| Claim | Verdict |
|---|---|
| The rim fan and dot dome left money untouched | confirmed by composites and equal numbers |
| Lodging rounds done and "rulings honored" | rulings confirmed in a browser; step 2 and the label pairing unchanged |
| Splash "fits wide screens" | still narrowed: holds at 1440 only |

## Ranked fix list

1. (a) Money: the rotated budget label must not touch the legend; the phone sticky key must not cover a row at rest. Check: label box and legend box disjoint at 4 sizes; "Log a payment" fully visible at 390 scroll 0. Red-proof: restore the label offset.
2. (a) Lodging step 2: doors and the paste action in the first viewport (LD1). Check: Airbnb and paste controls above y 844 at 390, above y 700 at 1440. Red-proof: reinsert the checklist above them. (Owner route: `neu-lodging-find`.)
3. (a) Lodging typed fields: label and input are one unit. Check: label above or beside on its own line for every `lc` field. Red-proof: restore the inline wrapping.
4. (a) Lodging: 44 px for 12-px links and 32-px chips. Check: no control under 44 px on step 2 and the booked stage. Red-proof: shrink one chip.
5. (a) Money: a figure on the Your plan Money tile and the desktop hero at 820+ (or record that they carry none) with a one-number spec. Red-proof: change the tile's source.
6. (a) Dark edges: hairline contrast on the right and top-right edges, dark within 1.5x of light. Red-proof: restore today's dark rim weights.
7. (b) Owner: splash centering at 1920 and up; mark size; a splash board and a desktop lodging board do not exist; "link out to the host's own payment app" (text only today).
8. (c) Device: splash motion film, real touch on the money keys, iPad Safari.

## Not verified
Real devices, WebKit, the splash motion film, light-theme boards (boards are dark only), a typed town answering "Is anyone traveling in?" in my own browser run, the looking-stage paste lookup, the guest invite page.

Files: `hostv2/review-artifacts/rescore-misc/` (`composite.mjs`, `sidebyside-board-*.png`), `hostv2/e2e/rescoreMiscRulings.spec.mjs`, `rescoreCrispness.spec.mjs`, `scoreMiscShots.spec.mjs` (copied unchanged from the first score), boards in `hostv2/review-artifacts/score-misc/boards/`.

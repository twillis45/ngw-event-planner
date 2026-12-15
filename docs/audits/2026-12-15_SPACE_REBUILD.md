# Space, seats & helpers: rebuilt, not reskinned (12/15/2026)

Builder record, branch `neu-space-rebuild` (from `neu-preview` at e8fcf2305). Owner request: "i believe this is a reskin" about the
Space, seats & helpers sheet in the depth look (desktop 1440, dark, the Brunch plan). Standing rule: parity work rebuilds a reskinned
screen by default. The scorer is independent; nothing here is a score.

## 1. The canvas finding

A board exists. Canvas artifact `Xs2NMYKQ9LpKQv4iwF2nUv`, boards `SS1` ("Space, seats & helpers", phone 390x844) and `BX-space-D` /
`BX-space-IL` (desktop and iPad landscape, two panes). Read by targeted `read_file` of those three paths only. What the board specifies:

- Head: a small label "Space, seats & helpers" over ONE figure (38px / 800) that is the answer ("7 seats"); one quiet line under it.
- One row for the one open job: "What to bring" with a light, a status ("5 still needed") and a chevron. The whole row is the door.
- "Who's helping · 2" as people (avatar, name, job, status word "Confirmed" / "Not confirmed"); on desktop a second pane with the
  people as rows, one lit key ("Confirm Rae"), then two door rows ("Add a helper", "Draft helper messages").
- "Borrowed · 0 of 2 back": rows with a light, a name, "from Aunt Dee" and a "Mark returned" action.
- No prose-as-label rows, no bold repeating sentence, no pill that only decorates. Secondary text is steel; one accent.

The board has no place-check rows (Venue, Guest arrival, Parking, Rain): those live on the Venue board (VN1-VN7). The app's sheet
still carries them (and indoors/outside, destination, dates, seating), and the brief says keep every capability, so they are rebuilt
in the same grammar rather than dropped. That is a design decision this record makes, not something the board shows.

## 2. Leaders (scanned before drawing) and the four properties

Mobbin, one intent per query, images looked at. NOT individually reviewed: Zola/The Knot seating, Airbnb Experiences host setup,
Eventbrite organizer venue step, Partiful, Things/Linear. The Mobbin searches below stood in for them; the Airbnb row is the Airbnb
app's stepper, not Experiences host setup.

| Intent | Screens |
|---|---|
| A checklist of setup steps with a status on each row | [CVS Health](https://mobbin.com/screens/5367bf1b-68be-434d-825e-33fa368bfd42), [Deel](https://mobbin.com/screens/5be52423-2173-4e4d-bb94-a9eeb2067daa), [Chime](https://mobbin.com/screens/5964d1f6-e082-4612-a968-568b09e2cc8a) |
| A count with plus and minus | [Airbnb](https://mobbin.com/screens/7118c3af-eea2-4cc0-8677-512ef60c3045), [Skyscanner](https://mobbin.com/screens/fda330ad-b233-4f17-8484-4a7f15403a10), [Places](https://mobbin.com/screens/e21d2cfd-bf36-408a-9d90-58a8761985d2) |
| People with a role each and an invite when empty | [Lex](https://mobbin.com/screens/40013534-b416-4c87-8d57-fd925db4c0c8), [Beside](https://mobbin.com/screens/057aeaa2-6c2e-45fa-9b9c-3119ef851875), [Mercury](https://mobbin.com/screens/485a04ca-c7a6-409c-abc2-bcb56c6641ff), [Savee](https://mobbin.com/screens/763c9eb1-34ab-4926-bef7-210ab30445d4) |
| A host setup checklist, complete or not (web) | [Navan](https://mobbin.com/screens/e73510c9-1252-4a05-b5b4-730d99f2c91a), [Time2book](https://mobbin.com/screens/2e6265e9-a171-4d31-b7f7-fe0433cfe5c0), [Nextdoor](https://mobbin.com/screens/e3866f6f-4a88-4e2c-bacd-112b06ce2e55), [Uxcel](https://mobbin.com/screens/e364eaf2-50f2-4c3f-8a48-a83d31d0ab34) |

Properties taken:

1. **One status is the hero and it names the one next action.** Deel and Navan lead with a progress figure ("1 of 4", "1/4 tasks
   completed") and the next step; Chime says "1 of 4" over the steps.
2. **Every open item is one row; the WHOLE row is the door**, with a short name, one line under it, a state word and a chevron
   (Deel's DONE / NOT STARTED rows, Chime's rows with a chevron, Nextdoor's checked and chevron rows).
3. **A count is a stepper with its result beside it**, the math visible (Airbnb "Guests - 2 +", Skyscanner "Rooms - 1 +").
4. **People are rows with their role at the right, and an empty list says what to do** (Lex, Beside, Mercury: name, role, an Invite door).

## 3. Decision per element

| Old element | Decision | Reason |
|---|---|---|
| "Decor, cleanup and rentals · on your shopping list ›" link line | Rebuilt as a row ("Decor, cleanup and rentals", "On your shopping list") | A sentence-link became a door row with the same target |
| "The place" kicker + "2 of 4 set" + "Still open: ..." | Kept as the one hero; added the ONE next action key ("Next: Parking & access") | The hero was a status with no action; the leaders pair them |
| Bold prose "271 Whitaker Road ... is set — arrival, parking, and the rain plan live here." | Removed | It repeated the rows under it |
| "indoors or outside:" + three pills | Rebuilt as a row with a segmented control (3 keys, 44px, aria-pressed, 3px left bar when chosen) | A lowercase prose label and pills that looked like decoration; same field and same toggle-off behavior |
| "Looks like it's outside - ..." + "Yes, outside" | Kept (same inference, one tap, nothing stored until tapped) | Capability |
| "Destination event - guests traveling to a lodging/venue combo" + "no" pill | Rebuilt as a switch row (role=switch, Yes / No state word) | A label with a pill was not a control that said what it did |
| "Dates · Sat, Dec 26" + Change key | Rebuilt as a door row (the date is its sub line, "Set"); opens Date & time, which still owns the write | One door, not a label plus a key |
| Span-recognition sentence | Kept, as the sub line under Dates | Capability |
| "Your days" row | Kept as a door row | Capability |
| Four place rows "Venue / location › — Set: ..." (label, chevron and prose in one sentence) | Rebuilt: short name, detail as the sub line, "Set" / "Open" state word, whole row the door; each opens the same editor as before (Clear beside Save), Rain opens If it rains | The label was a sentence; state was colored text only |
| "Seating" paragraph + two bare keys | Rebuilt: result line "25 guests · tables of 8 · 4 tables" between a - and + stepper; the line is the math; the basis is one short note | The math was a sentence; the keys said nothing at one table |
| Tables of N size | NOT changeable: the data model stores only a table COUNT (seatingPlan: no per-table capacity). The line says "tables of 8" while the count is the standard one, and "about N a table" once the host sets a number. | Brief: do not invent data |
| Buffet note | Kept as "N guests · a seat each, no tables" plus one note | Capability |
| Once Who sits where is open | Kept: the line plus the "Change the tables / Who sits where" door, no stepper | One door to the tables (cohesion #18) |
| What to bring | Kept: the existing rows and editors (you have, helper brings, games, retail links) under a section heading | Editors reused, no data logic rewritten |
| Borrowed | Kept: the existing list and form under a section heading | Same |
| Helpers label + form + chip rows | Rebuilt: people rows (name, job, state word), the row is the confirm control; "Add a helper" door opens the same form; "Draft helper messages" door; an honest empty state ("No one's helping yet. Add a name and the job; ...") with the form open | The chip was the only control and 33px; the empty state was a form with no sentence |
| Done / Escape | Kept (the shell's own sheet chrome); added: Done returns focus to the part page's More key when the menu row that opened the sheet is gone | Focus was dropped on the body on phone and iPad portrait |

Section titles are the sheet's own `.shelf-label` heading (20/600, ruled) and the hero and each group are `.panel` plates that sit directly under the sheet body, which the light-panel and section-title specs require.

Every write is the shell's own and was not rewritten: `patchEvent`, the place editors (`typedPlaceEdit`, `addressPickFields`),
`confirmHelper`, `addHelper`, `startHelperMessages`, the What to bring `setHave`. New file `hostv2/src/NeuSpaceSheet.jsx` renders and
calls back; `hostv2/src/space-sheet.css` is tokens only (no hex) and serves both looks (default and depth).

No dead controls: the `-` at one table is `aria-disabled`, and a tap says "One table is the fewest." through the toast.
`src/whyOff.jsx`, the shared helper named in the brief, does not exist in this tree (searched the whole worktree), so the toast was
used. Not verified against a helper that was not found.

## 4. Measured hierarchy, before and after

From computed styles of the visible text in the sheet body (title row excluded), `e2e/zzSpaceShots.spec.mjs` on both builds
(not committed; its numbers are quoted here).

| | hero | next tier | hero / next | sizes under the hero | weights |
|---|---|---|---|---|---|
| Before (phone, iPad portrait) | 44px | 20px | 2.2 | 7: 20, 16, 15.5, 15, 14, 13.5, 13 | 3: 700, 600, 400 |
| Before (iPad landscape, desktop) | 52px | 20px | 2.6 | same 7 | same 3 |
| After (phone, iPad portrait) | 44px | 20px | 2.2 | 3: 20, 16, 13.5 | 2: 600, 400 |
| After (iPad landscape, desktop) | 52px | 20px | 2.6 | same 3 | same 2 |

Identical in dark and light. The hero was already large; the defect was seven sizes and three weights below it, and a hierarchy with
no second tier. The cap (3 sizes, 2 weights) is the measured form of "reskin".

## 5. Tests: red, then green

`hostv2/e2e/spaceSheetIsRebuilt.spec.mjs` (23 tests; 15 structure/hierarchy/behavior across five viewports x depth dark, depth light,
default look; 7 capabilities; 1 rotation). Viewports 320x568, 390x844, 820x1180, 1180x820, 1440x900.

- **Red on the old sheet** (build of e8fcf2305, `space-old` worktree): 21 failed, 2 passed. All 15 structural tests fail on "no
  [data-space-sheet]: the old sheet is still what renders". The 6 capability tests fail because the old sheet has none of the new
  selectors, which proves they target the new sheet, NOT that a capability was lost (the capabilities were exercised by the old specs,
  see section 6). The old sheet measured 7 sizes and 3 weights (section 4), which is what the hierarchy assertions would also report.
- **Red-proofed per assertion on the new build** (violations reintroduced, phone dark, then reverted): a row named by a sentence
  ("Guest arrival — Address entered — guests…" fails the 60-character rule, 4 rows); a state word removed (all four place rows "shows its
  state"); row height 30px ("row height" fails 4 times); keys under 44px; the `+` key made inert ("the stepper wrote the count" /
  the seat result no longer follows); hero shrunk to 24px ("hero 24px over next tier 20px"); an 11px size ("font sizes under the hero: 20.0, 16.0,
  13.5, 11.0") and a 700 weight ("font weights under the hero: 600, 400, 700").
- **Green on the rebuilt sheet**: 23 passed (3 runs of the final build). Things the spec found and the build fixed on the way: What to
  bring rows were 42px tall; Done dropped focus on the body when the opener had gone (and `document.body` counted as an opener).

Capabilities asserted: indoors / outside / both and a second tap clears; destination on and off; Dates opens Date & time; a place row's
field saves and clears and the row turns Set; `+` and `-` change the table count and it survives a reload, and at one table the key
answers with a toast; What to bring opens an item and stores what you have; a helper is added, shows as a person row, is confirmed, and
the empty state goes. Rotation (iPad portrait to landscape and back): the open field, what was typed in it, focus and the sheet are kept,
and nothing is saved that the host did not save.

## 6. Regression

Method: the 49 spec files that mention the sheet or its rows (grep of `Space, seats`, `rain backup`, `Parking & access`, `data-seat-check`,
`helper-confirm`, `Who's helping`, `data-space`, `Borrowed`, plus `everySheetKeepsTheCohesionRules` and `theSweepHoldsTheShell`) were run
on the rebuilt build (desktop project): 61 failed, 63 skipped, 372 passed. The 19 files that failed were then run on a build of the
unchanged base (e8fcf2305, worktree `space-old`): 47 failed there. Names were compared one to one.

- Fail on the base AND on the rebuild (so not caused by it; the bulk match your known-red list): aFinishedSectionGoesToTheNext (x22), the
  theOverBudgetPanelNamesItsFigures group, typeParity 1194 (x4), theSweepHoldsTheShell:128 (c) dark and light, doneLooksDone D1 and D3,
  theNewShellKeepsEveryFeature:191, neuMessages SD1, aSettledValueIsGreen, aHelperGetsTheirJobByLink:291, seatingAndRainBaseline:167 and
  :219 (the If it rains sheet, not this one), sheetSectionsStandOut:78 "What to bring: every total stays on one line" (the base fails it
  too: five totals break across two rows), and the rest of those 47. Several of these are NOT on your list (aFinishedSectionGoesToTheNext's
  1194 and 390 cases beyond what you named, theOverBudgetPanelNamesItsFigures, doneLooksDone, neuMessages SD1, aSettledValueIsGreen,
  aHelperGetsTheirJobByLink:291, seatingAndRainBaseline x2, sheetSectionsStandOut:78): they are red on the untouched base too, so they are
  unrelated to this change, but they are new names against your list and are reported as such.
- Fail on the rebuild and NOT on the base (14 names, all caused by this change): everySheetHasAGrabberAndDone:91 x2, lightSectionsSitOnPanels:167,
  oneDoorToTheTablesAndOneMoneyWidth:44, runTwoScreensTellOneStory R2-10, sheetSectionsStandOut:66, tablesSeatPeople:46,
  theDinnerInsideTheTrip:229 and :269, theSpaceSheetLeadsWithThePlace:56, aMultiDayTripIsHeardAtCreation x4.
  Fixed in this branch and re-run green: two were real rules the rebuild broke and the sheet now keeps (a hero and groups that sit on
  panels in light; section titles that are the sheet's ruled `.shelf-label` heading), the other twelve asserted removed prose or the
  removed Change key and now read the same fact from the rebuilt row (text changed deliberately, listed in the commit). The
  tablesSeatPeople:46 buffet check is on the Who sits where page, not this sheet, and was restored to its original text.
- The two you asked for by name: `everySheetKeepsTheCohesionRules` PASSES on the rebuilt sheet (run on the final build, 0 failures; the one
  known mobile failure at :160 did not appear in the files run here). `theSweepHoldsTheShell` fails only at :128 (c) dark and light at
  1194x834, which is on your known list and fails identically on the base; every other case in the file passes, including this sheet.
- Not re-run after the final two edits (hero as a panel, Fragment instead of the wrapper): the full 49-file set. After them, these ran green:
  spaceSheetIsRebuilt (23), sheetSectionsStandOut, lightSectionsSitOnPanels, everySheetKeepsTheCohesionRules, aMultiDayTripIsHeardAtCreation, and
  earlier theDinnerInsideTheTrip, oneDoor..., runTwoScreens..., theSpaceSheetLeadsWithThePlace, everySheetHasAGrabberAndDone, tablesSeatPeople.


## 7. What is NOT verified

- Real devices (an iPad turned in hand, a phone), Safari/WebKit (Chromium only), VoiceOver and TalkBack, the signed-in state.
- The default look was measured in dark only (the spec's third look); the default look in light was not.
- Tab order was checked as position order plus one real Tab press from the first key, not a full traversal of every key.
- "Done returns focus to the opener" is verified as "focus lands on something visible", not on the exact opener: on phone and
  iPad portrait the opener (a row of the More menu) has closed, so focus goes to the More key by design.
- Zola, The Knot, Eventbrite, Partiful, Things and Linear were not reviewed (section 2).
- Table size is not editable (no data for it), so the brief's "tables-of-n size changeable" is not built, by design.
- The contrast of the new state words was not run through the neu audit (R5-R7) separately; the existing sheet specs were run.
- Screenshots: see `hostv2/review-artifacts/space-rebuild/` (before-* and after-*, phone 390x844, iPad 820x1180 and 1180x820,
  desktop 1440x900, dark and light).

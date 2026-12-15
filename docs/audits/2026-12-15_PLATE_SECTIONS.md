# Plate sections: every door's right plate lists its page's real sections (Your plan, 1440x900 and 1180x820)

Builder record, branch `neu-plate-sections`, December 15, 2026, from `origin/neu-preview`. I built it and I do not score it.

Owner request (12:54 PM): "for the right panel, do we have the right filling with the sections listed for if it rains, messages, split etc like we do for food, money, hiring etc? otherwise we are talking about an extra click of the door when we could use the space available." Answer, from `2026-12-15_DOOR_PLATES.md`: doors with a Start to finish path (`partPathFor`) already filled the plate; the doors without one showed one line, the Open key and a blank panel. This fills them.

## How it works (one source)

- `hostv2/src/plateSections.js` is the one function the plate reads for a step-less door: `plateSectionsFor(door, inputs)` returns `{ title: "On this page", rows: [{ k, label, sub }] }`. The shell hands it state it already holds; it reads nothing itself.
- Each page draws its headings from the SAME labels or section function the plate reads, so they cannot drift: `src/guestsKit/updatesSections.js` (Messages page), `SPLIT_LABEL` / `splitSections` in `CostSplitSheet.jsx`, `FAMILY_LABEL` / `familySections` in `FamilyLinkSheet.jsx`, `RAIN_LABEL` / `rainSizedLabel` (the If it rains sheet), `STUCK_LABEL` in `NeuStuck.jsx`, `daysPlanLabel` / `DAYS_LABEL`, the one `settingsKeySubs()` and `stuckModel()` in the shell (the sheet and the plate both call them). Where a page hard-coded a heading it now imports the constant (listed in the handoff).
- The plate draws the rows with the same `NeuStartToFinish` list, titled "On this page" and with NO done mark (these pages have no ordered path, so a mark would be invented). Rows are non-interactive text: there is no scroll-to-section mechanism for these sheets, and I added none; the lit Open key is the one door.
- The plate is now as tall as its content (up to the column; it scrolls past that). It was the whole column's height, so a short list showed a blank panel. This is the one CSS rule added to `neu-dp.css`; it applies to every plate, path doors too.

## The door table (Brunch and Couples Trip seeds, `e2e/plateSeeds.mjs`)

| Door | Page the Open key opens | Rows on the plate (seed state) | Source of each row | State source | Tappable |
|---|---|---|---|---|---|
| Messages | Updates and questions (Guests kit, the default path; the old Messages sheet is `?parts=old`) | synced plan: Post an update, Questions, Everything that went out, Send the day's details. Unsynced: Everything that went out only | `updatesSections(event)`, the page's own headings (`UPDATES_LABEL`) | whether the plan has synced (`getLastSyncTime`), the same test the page makes | no |
| Split the costs | Split the costs sheet | Who's splitting, What people paid, Who pays whom (the last two only once people and spending exist) | `splitSections`, the sheet's `SPLIT_LABEL` | `readSplit` + `settle` (people, expenses, payments), same as the sheet | no |
| If it rains | If it rains sheet | Your backup, A note to guests about the weather, Watch the sky for me, Sized to your N (when the weather gives tips) | `rainSections`, `RAIN_LABEL` | `event.rainPlan`, `wx`, `rainTipsOf()` | no |
| Share with family | Share with family sheet | The family link, They'll see, They won't see, The link (signed in with the link on) | `familySections`, `FAMILY_LABEL`, `familyHeadline` | `event.familyCode`, signed in | no |
| Co-hosts | Co-hosts sheet | Who plans with you (one row) | `cohostsHeadline` label | none shown (the count loads from the server) | no |
| Feeling stuck? | Feeling stuck? sheet | Next move, How No Guesswork works, Still to set up | `STUCK_LABEL` | `stuckModel()`: the hero's next move, the foundations still open | no |
| You & settings | Settings index | the eight keys: Your account ... Help improve the app | `NEU_SET_KEYS` | the same `settingsKeySubs()` the index draws | no |
| Your days (trip) | Your days sheet | meals block (when the destination toolkit is open) and The trip plan / The weekend plan | `daysSections`, `DAYS_LABEL`, `daysPlanLabel` | trip meals model; `guestItinerary` | no |
| Your checklist | Checklist page | Start to finish: the phases (already a path door once the plan has steps; one empty plan shows the plain line) | `partPathFor` (unchanged) | the page's path | no |
| Calendar | Calendar | its own rail picture (unchanged) | n/a | n/a | the picture's own |
| Your money | Money | its well (unchanged) | n/a | n/a | n/a |
| Ask No Guesswork | Ask sheet | none: one question box and its answer. The plate keeps its one line | n/a | n/a | n/a |
| The One-Event Pass | Pass sheet | none: one panel that changes with the account. The plate keeps its one line | n/a | n/a | n/a |
| Travel & where you are staying (trip) | the lodging cockpit page (leaves the app, `?demo=lodging`) | none: its sections are the cockpit's own | n/a | n/a | n/a |
| Getting here, Getting around, The crab order, Who pays for what | not on these seeds | NOT BUILT into the plate (they need a travel roster, a crab order, or cost sharing) and not run | n/a | n/a | n/a |

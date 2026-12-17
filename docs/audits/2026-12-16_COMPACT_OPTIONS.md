# Compact options: a long pick-several list is one row, not a wall of keys (12/16/2026)

Owner, 12/16 03:04, with a 1440 screenshot of Who's going (Cancun Couples Trip, `?neu=1&demo=1`): "wasted space with all of the options listed this way." Branch `neu-compact-options`, builder record, not scored by the builder.

**STATUS AT THE FREEZE (coordinator, 12/16 03:20): the static work and the code change are done and unit-tested. EVERY browser step is NOT RUN** (the Playwright queue was about 20 deep and the builder's tickets never reached a slot). Nothing below is a measured pixel unless it says "measured"; no number in this file is measured. The before and after heights, the crops, the guard spec's green run and the neighbor specs are open work, listed at the end.

## A. Static census (read from source; `hostv2/scripts/compactOptionsCensus.mjs`, base `origin/neu-preview` 1c2141beb)

Threshold: **more than 6 options is compact, 6 or fewer stay inline.** Derived from the data, not from a board (no board draws these pickers, section D): the lists in the app fall into two clusters, 2 to 5 options (meals 4, access needs 2, diet rules 5, playbook choices 2 to 3, flights bands and sort modes 3 to 6) and 7 to 9 (weekdays 7, event types 7, allergens 9, the traveler allergies 8 and diets 8, stays 9). Six is the largest list that fits on one wrapped row at 390 beside its label; seven and up wrapped to two rows at 390 in the owner's screenshot (8 options, 2 rows each). Owner decision below.

| Group | file:line | Options | Model | Rendered | Recipe |
|---|---|---|---|---|---|
| Traveler allergies | `PairTravelers.jsx` (was :44) via `TRAVELER_ALLERGIES` = `ALLERGY_OPTIONS` (`lib/dietOptions.js:19`) | 8 | multi | always open, per traveler (x2) | **compact now** |
| Traveler diets | `PairTravelers.jsx` (was :46) `TRAVELER_DIETS` (`lib/travelers.js:9`) | 8 | multi | always open, per traveler (x2) | **compact now** |
| Guest-sheet allergies | `InviteV2.jsx:1544` `ALLERGENS` (`lib/dietOptions.js`) | 9 | multi | behind the "Add dietary or access needs" disclosure (`needsOpen`), so already folded; the census counts it, baseline 1 | not touched (guests/invite off limits) |
| Guest-sheet diet, meal, access | `InviteV2.jsx:1386, 1517, 1549, 1554` `MEALS` 4, `DIET_RULES` 5, `ACCESS_NEEDS` 2 | 2 to 5 | single and multi | inline | short, stay inline |
| Legacy guest RSVP needs | `src/App.js:2493, 31519` `RSVP_ALLERGY_OPTIONS` | 7 | multi | inline | outside `hostv2/src`; not touched; consumer of the recipe later |
| Playbook food decisions (Meal types, Other diets, Allergies) | `HostShellV2.jsx:26407` (`groupOpts`), `:19172` (`opts.options`), `:3563` (`decopt`) from `lib/playbooks/data/*.js` (`ALLERGY_OPTIONS` x8 in babyShower, birthday, bridalShower, brunch, crabFeast, dinnerParty; `dietary` 7 in brunch and dinnerParty) | 7 to 8 | multi (dietary) | always open when the decision is open | DATA-DRIVEN, source text cannot count them; consumers once the recipe lands. HostShellV2 is a 26k-line shared file, not touched |
| Event types | `CreatePage.jsx:111` `QUICK_TYPES` (7); `HostShellV2.jsx:2393` | 7 | single | inline chips | consumer (single-pick, a different recipe) |
| Stay types | `STAY_TYPES` in `lib/stayTypes.js` and `HostShellV2.jsx:19664` on `origin/neu-playbooks-r1` only (not in this base) | 9 | single | `OptionList`, always open | owned by `neu-playbooks-r1`; consumer once it lands |
| Service styles | `SERVICE_STYLES` in `lib/playbooks/serviceStyles.js` on `origin/neu-playbooks-r1` only | 14 | single | not found as chips in this base; where it is drawn on that branch is not verified | owned by `neu-playbooks-r1`; consumer |
| Weekday header, hour keys | `NeuDatePage.jsx:118, 163` | 7, 12 | header; single | calendar/clock, not an option group | not a candidate |
| Airlines | `FlightsCockpit.jsx:387`, `TripFlights.jsx:125` `AIRLINES` | 8 | single | a `<select>`, not chips (census false positive) | not a candidate |
| Money categories, digit keys | `NeuMoneySheets.jsx:37, 54` | 12 | single | keys/radios | not a candidate here |
| Invite design foils, finishes, swatches | `NeuInviteDesign.jsx:451-493`, `InviteDesignSheet.jsx` | dynamic | single | inline | off limits (invite) |

Census output on the base: 9 sites in 8 files with the helper heuristic loosened, **3 multi-select always-rendered sites**: `PairTravelers.jsx` 2, `InviteV2.jsx` 1. The ratchet (`test/compactOptionsCensus.test.mjs`, `test/compactOptionsBaseline.json`) counts only multi-select long lists; baseline after the fix `{ InviteV2.jsx: 1 }`. Limits: it reads text, so data-driven lists (the playbook decisions) and lists whose helper name does not contain chip, pill, option, pick or choice are invisible to it; it cannot tell a disclosure-gated list (InviteV2) from an always-open one.

## B. Browser measurement: NOT RUN
Planned and written (`e2e/compactOptionsMeasure.spec.mjs`, CO_MEASURE=1, writes JSON per seed, size and theme and a crop of the card): per group height, wrapped rows, share of the card, card height, card width, input width, at 1440, 820 and 390, dark and light, on the Cancun seed and a seed with picks saved. Before-build (`dist` of the unchanged base) was built; the run never got a slot. The only before-numbers on record are the owner's: card about 1,100px at 1440, inputs about 500px of about 1,050px, two rows per group.

## C. Width at 1440 (read from source, not measured)
`App.js:1651-1676` `measureFor`: the 2026-06-11 board ruling collapsed the tiers to `standard` (1200, 1280 wide) and `wide` (1360, 1480); "reading" now aliases to `standard` with the note "a form's narrowness is a property of its fields, not its page". So a form page takes the Content measure and keeps its fields narrow. That supports the fix: the plate fills the page's measure and the short fields sit side by side, rather than one narrow column in a wide card. The saved memory's "Reading 760" is the older tiering; the code in `lib/viewport.js:158` and `App.js` is the later ruling. Not verified against the rendered page.

## D. Canvas boards (artifact Xs2NMYKQ9LpKQv4iwF2nUv; dark only)
Indexed `docs/audits/2026-12-12_CANVAS_CODE_PARITY.json` by title and note; read in full only C29, W4, W5 (copy text stripped from the HTML; F5 and GI1 were fetched but not read). **No board draws the Who's going traveler card, the traveler form, or an allergy or diet picker**: no row titled going, traveler, passport, birthday or couples-pair exists (nearest titles: GI1 "Who's coming?", TR4 "Care pairs", CS1 "Who pays"). What the food boards draw is a summary, not a picker: C29 "Dietary needs", "From replies so far: Nut allergy 1, Vegetarian 2", "Haven't said yet 11 of 23"; W5 sunken tokens per guest with counts ("7 Standard, 1 Vegetarian, 1 Nut allergy, + Other"), and "That's everyone, noted". So the boards' stance is a counted summary with the picker out of sight, which is the recipe's stance. Two columns for short fields: no board draws it; this is a builder call (owner decision 2).

## E. What changed (code, in this commit)
- `hostv2/src/CompactOptions.jsx` (new, one recipe): row "Allergies: None" / "Allergies: Nut, Shellfish" with one 44px `neu-key` (Add, Change, Done while open); disclosure in place (aria-expanded, aria-controls); the list draws every option once as `aria-pressed` toggles in a `role=group`; Escape closes and returns focus to the key. No new component beside it; the app's `SettledRow` is a chevron row for one value and `OptionList` a pick-one radio list, neither fits pick-several with a key, so the in-place disclosure is the existing "fold behind Change" idea (`parity/askKit.jsx`) with the owner's named key.
- `PairTravelers.jsx`: uses it for allergies (summary strips a trailing " allergy" so "Nut allergy" reads "Nut") and diets; the safety note ("Ask about ingredients at every meal and read the labels") moved into the open list. Option lists still come from `lib/travelers` and `lib/dietOptions` (single source, unchanged). Saved data and the food-plan patch are untouched.
- `neu-travelers.css`: from 768px (a tablet; was 1024 until the 820 guard measured 561 vs 494) the plate is a six-column grid: Name, Birthday, Passport share a row; Allergies and Diets share a row; Access and Emergency share a row. One column below 768. Orphaned chip rules removed.
- `neu-compact-options.css`: tokens only (type tokens `--t-chip`, `--t-note`; radius `--neu-r-keypad`); the chip keeps the page's existing carved-in selected look. **The 3px blue bar selected recipe is not applied**: `neu-one-selected` was not on origin when this was built.
- `e2e/pairTravelers.spec.mjs` (neighbor, edited): opens the Allergies and Diets lists before ticking. Not run.

## F. Verified so far (unit, no browser)
- `test/compactOptionsCensus.test.mjs`: 4 tests. Red against the base's `PairTravelers.jsx` (2 failed, naming `hostv2/src/PairTravelers.jsx 0 -> 2`); green on the fix (4 passed). Red-proof: a scratch file mapping `TRAVELER_DIETS` into buttons failed it naming `hostv2/src/ZzProof.jsx 0 -> 1`; removed, green again.
- `test/singleSourceRatchets.test.mjs` 11 passed after the CSS used type tokens (it had failed on 3 raw `font-size:px` declarations in the first draft of `neu-compact-options.css`); `theStatusWordsHaveOneSource` and `tripScreenCensus` passed in the same run.

## G. Owner decisions
1. Threshold 6 (7 and up compacts). Changing it moves the playbook decisions and stay types in or out; the ratchet constant is `LONG_OVER`.
2. Two columns at 768 and up (builder call, no board; 1024 left the 820 tablet at 561px against a 494 limit). One column below.
3. Summary shortens "Nut allergy" to "Nut". Say if the full word should show.

## H. Open (not run)
Build `AUTH_BYPASS=false npm run e2e:build` on the committed tree; fill `BEFORE_CARD_H` in `e2e/compactOptions.spec.mjs` (zeros now, so the "35 percent shorter" assertion cannot pass until the before numbers are measured from the base build); run `e2e/compactOptionsMeasure.spec.mjs` on the base (CO_TAG=before) and the fix (CO_TAG=after); run `e2e/compactOptions.spec.mjs` red on the base, green on the fix; red-proof by restoring the inline chips; neighbors (`pairTravelers.spec.mjs`, `planListsMatch.spec.mjs`, `everyStatusDotIsADome.spec.mjs`, `theStatusWordsHaveOneSource.test.mjs`); crops via `scripts/compactOptionsSideBySide.py`; light and dark contrast of the new key and summary; 44px on the chips in the open list at 390.

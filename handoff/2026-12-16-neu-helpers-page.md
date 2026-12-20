## Helpers page (Space, seats & helpers): branch `neu-helpers-page`, 12/16/2026

Owner question 02:53: "does this make sense to host?" Evidence: docs/audits/2026-12-16_HELPERS_PAGE.md.

**What changed.** One grouping by person (`helperPeople`, src/lib/helperResponsibility.js) feeds the strip, the list, the count, the headline
(`spaceHeadline`, src/lib/partPathsB.js), the row words (`helperRowWords`, `helperWord`) and the confirm key (`confirmHelpersKey`). Seven
dishes for one cook is "1 helper, 7 items", one card, status said once; several people who stand the same say it once at the list; a person
whose items differ names each item's word. "All covered" only when what to bring is covered, loans are back and every helper is confirmed.
The key says who and how many ("Confirm Vida Hanyes's 7 items", "Confirm 3 helpers") and writes every item in one patch (`confirmHelpers`
in HostShellV2; `confirmHelper` toggles one id and would race itself). The path's helper action reads the same key.

**Data model.** A person is the job's `helperId`: the guest id when the typed name matches a guest, else the lower-cased name. Assumed: two
different people with the same typed name and no guest record merge into one. No seed change (owner 02:56: same person on many items is valid).

**Verified.** Unit spec test/theHelpersPageCountsPeople.test.mjs 15/15, red-proofed two ways (headline ignoring helpers: 5 red; grouping by job: 7 red).
E2E spec e2e/theHelpersPageMakesSense.spec.mjs red against the old build (91 of 105 runs; "All covered" received in 42 of 42). singleSourceRatchets,
theStatusWordsHaveOneSource, theGuestsKitStaysInHostv2 pass; jest groupBHasItsPaths, helperResponsibility, whoIsConfirmed, aPartIsHandedOff pass.

**Not verified.** The e2e spec GREEN run (queued behind 13 others on the one slot; `--project=landscape`, log scratchpad/hp-green.log), neighbor
Playwright specs, the side-by-side crops (scripts/helpersPageSideBySide.mjs is written, not run), light/dark and 820/390 contrast of the new page,
the tile label wrap (read from a capture, not measured). Run the e2e spec before merging; if it is red, the page, not the spec, is the first suspect for strip/list selectors.

**Open / owner decisions.**
1. NeuSpaceSheet still says "Covered" for a confirmed helper (spaceSheetIsRebuilt asserts it); the Space page now says "Confirmed". Pick one.
2. The day-before key word "7 to ask" (HostShellV2 beforeDayNeeds) still counts jobs; should be people, plan-key code not mine.
3. `neu-row-words` was not pushed; when its shared empty-state rule lands, `helperRowWords` should read it.
4. The canvas BX-space board draws the strip and the list and a bare count (the same fault); the board needs the same correction.
5. Known red on this base, not mine: auditsIndexCheck (duplicate rows, a missing DARK_EDGES file).

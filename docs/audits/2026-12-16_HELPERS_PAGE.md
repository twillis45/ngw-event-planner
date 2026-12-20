# The helpers page: does it make sense to host? (12/16/2026)

Builder record, branch `neu-helpers-page` (from `origin/neu-preview` 1c2141beb). Owner question 02:53 with a 1440 screenshot of the
Winter Cookout, plan part "Space, seats & helpers". Owner correction 02:56: one person carrying seven items is valid data, not a seed
defect; the page must show it properly. A builder never scores its own work: this records evidence and the change; it gives no verdict.

## Phase 1: evidence

### Where each thing on the page comes from

At 1440 (`useBxWide`) the page is `NeuBxSpace` (hostv2/src/NeuBxB.jsx); below 1100 it is `SpacePartPage` (hostv2/src/SpacePartPage.jsx).
Both read one state, `spacePathState` (src/lib/partPathsB.js), built in `partPathFor('space')` from `a.helpers`, which is
`deriveHelperResponsibilities(event).responsibilities` (src/lib/helperResponsibility.js): **one row per job, not per person**.
A job is a dish a name is bringing (`foodOwner`), a task `owner`, a run-of-show cue owner, a supply in `capacityHelpers`, or an
informal vendor. The same module already builds a deduped `helpers` list of people (key: guest id when the typed name matches a guest,
else the lower-cased name); the page never read it.

| Point | Finding (before) | Source |
|---|---|---|
| 1 Headline "All covered" | Derived from `s.bring` only: `left ? left + ' still to get' : 'All covered'` (SpacePartPage.jsx hero, twice; NeuBxB.jsx `BxHead figure={hero.figure}`). The helpers step of the same page's path (`SPACE_PART`, "Helpers confirmed") was not read. Confirmed by code and by the render below. | SpacePartPage `heroFig` |
| 2 Twice | The strip of avatars (`[data-bx-faces]`, one button per **job**) and the right pane (`[data-bx-helpers]`, one row per job) draw the same list. "Who's helping · N" is the strip's label; the pane's own title is "Who's helping" with a bare figure. Confirmed. The board draws the same two forms (see below). | NeuBxSpace |
| 3 Bare 7 | `BxHead figure={String(helpers.length)}`: no unit. It counts jobs, labelled as helpers. Confirmed. | NeuBxSpace |
| 4 Seven "Not confirmed" | Each row ends in a word typed at three sites: SpacePartPage `helperVal` ("Covered"), NeuBxB ("Confirmed") and NeuSpaceSheet ("Covered"), so one status has two words depending on the surface. Confirmed. The row-words branch (`neu-row-words`) had not been pushed when this was written: `git fetch` shows no such branch, so there was no shared empty-state rule to reuse; see "Owner decisions". | three literals |
| 5 Seven Vida Hanyes | Not a seed defect. `demoSeed.js` has one helper (Renee Carter, one job); no sample has duplicate names. The data was one person with seven jobs; the page drew seven people. The missing thing is grouping by person. Owner ruled the same at 02:56. | helperResponsibility |
| 6 "Confirm Vida Hanyes" | `next = helpers.find(!isOk)`: the **first open job's** helper, confirming that one job (`a.confirmHelper(next.itemId)`), with the key naming only the person. The page text did not say it confirms one of seven; after the tap the key moved to the next job and named the same person again. Confirmed by code. | NeuBxSpace `next` |
| 7 Tile label | Not touched (tile CSS belongs to `neu-rail-scroll`); measured below. | |

### Every surface that states helper count or status

| Surface | Says | Counts |
|---|---|---|
| Space page headline (both widths) | "All covered" when what to bring is covered | what to bring only |
| Space page, right pane / list | "7" (bare), seven rows | jobs |
| Space page, strip | seven avatars | jobs |
| Rail tile dot for Space | open (path has an undone "Helpers confirmed" step) | path, so it disagreed with the headline |
| Your plan row for Space (HostShellV2 `space` row sub) | "1 person helping" | **people** (`helperPeople.length`) |
| Day-before key word on Space (HostShellV2 `beforeDayNeeds`, only inside the 0 to 2 day window) | "7 to ask" | **jobs** still assigned, no unit for what is counted |
| Next-step hero / board rows (surfaceRegistry) | one row per assigned job, "Confirm X is still bringing Y" | jobs, each named |
| Day page | no helper count; the helper brief draft | n/a |

So before this change the page said 7 helpers, the plan row said 1 person, the headline said all covered, and the tile said open: four
answers to one question. The day-before key word ("7 to ask") still counts jobs; it lives in the plan key code another builder owns and
is recorded under open items.

### What the canvas draws (boards dark only; canvas Xs2NMYKQ9LpKQv4iwF2nUv; BX-space-D read in full, SS1 by its summary row)

* Headline: not "All covered". The board's big figure is the buffet's seat count ("7 seats"), then a **What to bring** row ("5 still needed",
  lit) and nothing that claims the whole page is covered.
* Helper list: it draws the strip ("Who's helping · 2": avatars with "Jordan · grill", "Rae · drinks") **and** a second pane titled "Who's helping" with a bare
  "2" and two rows (name, job line, "Confirmed" / "Not confirmed"). So the board itself draws one list twice and a bare count: the built page copied
  the board here, and the owner's question is a fair challenge to the board. The board's two helpers have different statuses and different names;
  it never shows one person with many items.
* Confirm key: "Confirm Rae" (names the one who is open), one lit key in the pane.
* Parity row (docs/audits/2026-12-12_CANVAS_CODE_PARITY.json): BX-space-D/IL "unknown, low"; SS1 "partly".

### Measured on the built page before the change

Plan: Winter Cookout, 12 guests, what to bring covered, one person (Vida Hanyes) owning seven dishes, none confirmed. Built from
`origin/neu-preview`, driven by `e2e/theHelpersPageMakesSense.spec.mjs` (written first, run red against that build; 91 of 105 runs failed,
14 passed: the ALLOK cases, where "All covered" is true). The 1440 dark capture reproduces the owner's screenshot.

| Measure | Before | Wanted |
|---|---|---|
| Headline, 1440/820/390, dark and light | "All covered" in 42 of 42 runs of the one-person plan | never "covered" while a helper is open |
| People drawn in the strip / in the list | 7 / 7 (the same person) | 1 / 1 |
| Bare numbers with no unit (1440) | "7" | none |
| Trailing status words in the list | seven copies of "Not confirmed" | said once |
| Confirm key | "Confirm Vida Hanyes" (one of seven jobs; the label does not say so) | who and how many |
| Space tile dot (rail) | grey, open | agrees with the headline |
| Tile label "Space & helpers" | wraps to two lines at the word break; read from the capture, not measured (tile CSS is `neu-rail-scroll`'s) | no mid-word break |

The 1440 capture also shows the strip drawing seven identical "VH" circles.

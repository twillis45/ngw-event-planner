# Hero honesty audit, December 14, 2026

Independent audit. Read-only on product code (nothing under `hostv2/src` or `src` changed). Branch `neu-hero-honesty-audit`, cut from `origin/neu-preview`, local e2e build only (`AUTH_BYPASS=false npm run e2e:build`). Every number below came from a script that computes the expected value from the seeded plan, never from the DOM it is checking.

Owner requirement under test: **"the hero has to be honest with the rest of screen."**

## Verdict

**Not currently true.** Of the 96 hero states I drove (six plan types x states x viewports, default and `?neu=1`), **18 contain a hero-versus-screen contradiction I can show with a screenshot and a measurement (19%)**. 78 of 96 did not trip any check that I trust. Two caveats, stated plainly:

1. "78 honest" means "no trusted check failed," not "proven honest." Several check families did not run to a trustworthy result (see section e). A third of the claims in the brief (freshness after a budget answer, the Later promise, signed-in hosts, wedding rotation) are **unverified**, not passed.
2. The contradictions cluster in two root causes (R1, R2 below) plus one layout defect (R3). The numbers, dates, names, days, per-head figures, guest counts, money headline math, flights totals and Pass-held facts all matched the plan data in every state I drove.

Run record: 162 result cells, 1,481 checks, 1,304 passed, 177 failed. Of those 177, 33 are confirmed findings (R1 in 14 cells, R2 in 17 cells, R3 in 2 cells); the rest are harness or expectation errors, or unreached checks, which I list in section e so nobody mistakes them for app defects. Raw cells: `hostv2/review-artifacts/hero-honesty-audit/results/*.json`; full Playwright run: `results-run.json`.

## a. Coverage table (driven vs not)

Plan types: couples, wedding, birthday, elopement, group, cookout (seeded). Team retreat: **not driven** (the typed sentence never produced a retreat-type plan in four tries; the creation fell to "Day Party"; 8 cells timed out). Viewports: D 1440x900, IL 1180x820 touch, IP 820x1180 touch, P 390x844 touch, PL 844x390 touch.

| State | Plan types driven | Viewports driven | Cells | Notes |
|---|---|---|---|---|
| ask (new plan, budget is next) | cookout, couples, wedding, birthday, elopement, group | cookout all 5; couples and wedding D, P, IL, IP, PL; others D, P | 28 | calm entry and Next step both read |
| budget set (mid-plan) | all six | D, P (cookout D, P) | 12 | |
| far (more than a month out) | cookout, couples, wedding | D, P | 4 | |
| today (day of) | cookout, couples, wedding | D, P | 4 | lands on The Day, not Next step; see section e |
| past | all six | cookout all 5; others D, P | 15 | lands on After ("How it landed"); verified by screenshot, not a defect |
| no date | all six | D, P | 12 | |
| over budget | cookout, couples, wedding | D (cookout also P) | 5 | |
| under budget | cookout | D, P | 2 | |
| no guests | cookout | D, P | 2 | |
| all done | cookout, couples, wedding | D, P | 4 | |
| calm (quiet until the day) | cookout | all 5 | 6 (5 viewports + light theme) | the one state where calm is honest |
| calm with overdue item | cookout | D, P | 2 | |
| default look (no `?neu=1`) | 7 plans | D | read only | the Next-step hero is the same component |
| light theme | cookout | D | 3 | |
| money headline (under, over, tight, none, empty) | cookout seeds | P dark and light (all pass); **D not read** (see e) | 16 | |
| flights counter, rows, "Flights in Your money" panel | trip fixture | D, P | 2 cells | |
| Pass held and Pass needed | passgate bundle, mocked server | D, P, briefed and clean | 5 | |
| hero action landing and halo | all six | D, P | 12 | |
| storage edits (date moved, guests removed) | cookout | D, P | 2 | edits made in storage, not through the date picker UI |
| rotation (P to PL and back, IP to IL and back) | cookout, couples (wedding timed out) | 4 pair-runs | 6 cells | |
| "See what's below" | cookout, neu and default | D, P | 4 | all passed |

Driven: 96 hero-state cells plus 66 other cells. Not driven: team retreat entirely; signed-in; any real iPad or WebKit; date picker and guest-delete UI; every state for retreat. Coverage against my own planned matrix: 171 tests planned, 160 produced a result cell (**94 percent**); 11 timed out (team retreat x 9, wedding rotation x 2). Against the brief's full envelope (8 states x 6 plan types x 5 viewports, plus signed-in) it is much lower: most types were driven at D and P only, and the planned matrix itself already left out signed-in and real devices. I do not have a defensible single percent for the full envelope.

## b. Contradiction table (deduped by root cause)

| # | Screen and state | Hero says | The same screen says | Measure | Screenshot | States affected |
|---|---|---|---|---|---|---|
| R1 | Calm entry, desktop-width (the "Then, in order" aside is visible), any plan with a late row that is not the lead | "Everything else can wait." | "Then, in order" lists "Resolve 6 decisions, 10 days late" (cookout), "Resolve 6 decisions, 17 days late" (birthday), "Confirm the ground-transport plan, 41 days late" (couples, elopement), "6 key vendors are still not booked, late" (wedding) | check C3: a late row inside the same entry as the wait promise; 14 of 27 cells that show the aside. The 6 cells where the late row IS the lead ("Book the tent rental, 10 days late") are not counted (the hero is honest there) | `cookout-ask-1440x900.png`, `wedding-ask-1440x900.png` | 14 cells: cookout x4, wedding x6, couples x2, birthday x2 (overlaps with R2) |
| R2 | Next step rail and tiles, any state with a late row | "Today's session 0 · nothing due today" / "nothing due today" | the row directly below is "N days late" | check L1: 17 of 17 cells where the tile reads 0 AND a late row exists fail; includes P, IP, IL and PL, not only desktop | `cookout-ask-1440x900.png`, `cookout-ask-844x390_touch.png` | 17 cells |
| R3 | Sideways phone (844x390), Next step, budget ask | action "Plan with $400" (cookout) or "Save it" (couples) | action bottom edge is **628 px (cookout) and 371 px (couples) below the 390 px fold** at first paint; reachable by scrolling, then fully visible | check R4, measured as `key.belowFold` | `cookout-ask-844x390_touch.png`, `rot-couples-ask-P-PL` JSON | 2 of 2 PL ask cells measured; the brief's 225 to 366 px figure is a different state, mine is worse |
| R4 | Wedding, any state at D | "One thing first: how much do you want to spend?" | "6 key vendors are still not booked, late" sits first in "Then, in order"; hero reason says "unblocks 1 more step" | not a separate defect: the same row as R1; recorded because the hero names an ask that ranks below a late item the same screen lists first | `wedding-ask-1440x900.png` | counted inside R1 |

Matched, in every state I drove (these are "claim equals data" passes, listed so the reader knows what was checked): calm ring day count and date label (K1, K2, K3: 59 of 59); the days and date lines (D1: 91 of 91); calm ask equals hero ask (A1: 53 of 53); per-head figures equal amount divided by guest count (G2: 89 of 89); "Waiting on others" equals the count of Pending guests (G1: 15 of 15); lateness equals seed (L2: 6 of 6); no sideways scroll (V1) and no page errors (V2) in 77 of 77; hero action saves the budget and the hero moves on (X1, X2: 10 of 10); money headline sign, denominator, delta and legend sum (M1 to M6) in every phone cell, all passing; flights step counter, kept-fare rows, panel total and "Prices can change before booking" (FL0 to FL7, FL9); Pass held panel facts (PS1 to PS5: purchase date, amount, 14-day refund window, vendor-details caveat) and Pass needed ($39 price) in all 5 cells; date moved to Dec 24 shows 10 days and "Thu, Dec 24" (E1, E2) and per-head follows 9 guests (E4), at D and P.

## c. Ranked fix list

Tags: (a) code, (b) owner decision, (c) real people.

1. **R2, "nothing due today" over a late row. (a)**
   Fix: the rail and tile say "N late" (or the tile counts late rows) whenever any row is late; "nothing due today" only when there are no late rows either.
   Machine check: my check L1 (`zzHeroHonestyA.spec.mjs`), which asserts that no "nothing due today" string coexists with a row whose text matches `/\d+ days? late/`.
   Red-proof: **it is red on today's build** in 17 of 17 applicable cells (the fault is present); it passes in the calm cells (`cookout-calm-*`, 6 of 6) where no row is late, so it can pass. I did not make the fix, so the green side is not demonstrated.
2. **R1, "Everything else can wait." over a late row. (b then a)**
   Owner decision: either the line drops whenever the aside lists a late row, or the aside drops late rows from the calm entry. The copy is the owner's. Machine check: C3. Red-proof: red in 14 cells, green in the 6 cells where the late row is the lead and in the calm cells.
3. **R3, sideways phone action below the fold. (a)**
   Fix: at heights under 500 px, lay the budget answer so the primary key sits above the fold (or pin it). Machine check: R4 (`key.belowFold == 0` at 844x390). Red-proof: red now at 628 px and 371 px. Already tracked as a known open item in `2026-12-13_FIELD_JUMP_SWEEP.md`; this audit puts a number on it for two states.
4. **Harness gaps I could not close (c).** Freshness after a budget answer, Later, wedding rotation and the retreat type need a second pass by someone who can drive them; see section e.
5. **Stale test selector (a), not hero honesty.** `moneyHasOneOwner.spec.mjs:90`, see section d2.

## d. Verbs in hero copy, checked against code

| Copy | Code path | Check | Result |
|---|---|---|---|
| "Plan with $X" / "Go with ..." | writes `event.totalBudget` / the chosen option | X1 (10 of 10): saved value equals the number on the key | holds |
| "Set your budget" (lit key) | opens the budget field with focus and halo | the existing `everyCtaLandsOnItsFieldWithTheHalo` spec (run: passes except two declared OWNER ITEM `test.fail()` cases); my own X3 and X4 landing checks did not run to a trusted result (X0 found no key in 8 cells, X4 word-overlap matcher failed in 6) | existing spec holds; mine unverified |
| "Open the plan" | `goShellTab('plan')` | B0 to B2 "See what's below" goes somewhere and shows the plan sections (4 of 4) | holds |
| "See what's below" | switches to Your plan (neu shell) or scrolls | B0 to B2 | holds |
| "Everything else can wait." | no code path checks late rows | C3 | **false in 14 cells (R1)** |
| "nothing due today" | counts rows due today only | L1 | **false in 17 cells (R2)** |
| "unblocks N more step(s)" | `actionReason.js` from `action.unlocks` / `gateHolder` | read only; I did not verify the engine's dependency graph | unverified |
| "Later" / "Set aside, it'll come back <date>" | saves `event.snoozed` | Z0, Z1 did not run to a result | unverified |
| "Prices can change before booking" | static copy on flights | FL7 | present, true by construction |
| Pass held: refund window, receipt | server answer wins over `passPurchased` | PS1 to PS5 | holds |
| "payment reminders stop" (toast, not a hero) | reminder system exists for signed-in and push | not checked | unverified |

### d2. The four existing specs

- `theDesktopNextStep.spec.mjs:221` fails on the local build: expected the footer link to sit under 30 px from the card foot, received 62 px ("Feeling stuck?" sits 62 px above the sidebar foot). A sidebar spacing failure. **Not a hero-honesty defect.** I did not root-cause the 62 px.
- `moneyHasOneOwner.spec.mjs:90` fails on desktop and mobile: `getByText('Hearthstone Catering Co. marked paid in full')` matches two elements (the visible receipt `<p role="status">` and the new `#neu-ax-live` region). A strict-mode selector miss that needs `.first()`. **Not a money defect.** The assertions after it never ran, so the contract-total claim in that test is unverified here; my money cells cover headline math separately.
- `neuOpensAndAnswer` GA10: a tap target measured 43.99999 against 44. Rounding-level target size, not hero honesty.
- `everyCtaLandsOnItsFieldWithTheHalo`: two declared OWNER ITEM cases failed as declared (light-theme halo 2.02:1; no tile and no rail row at 1180x820 for plan parts).

## e. What I did NOT verify

- **Team retreat.** Not driven at all. Eight cells and one default-look cell timed out waiting for a retreat-type plan.
- **Freshness after a budget answer (F0 to F8)** recorded zero checks (the cell ran but never reached its asserts); **Later (Z0, Z1)** failed to set the step aside, which I believe is a harness focus problem, not an app defect, but I did not prove it. So the brief's FRESH rule is verified only for the date and guest edits (E1 to E4, done in storage, not through the pickers) and not for the hero reacting to a budget answer after reload and Back.
- **Rotation.** P to PL and IP to IL measured for cookout and couples only. The wedding rotation cells timed out. The calm-entry rotation (Q0) never showed the calm entry, so it is unverified. R6 ("key covered by another element") and R8 ("focus stays on the key") failed in cells where focus was not on the key before the rotation or the hit-test landed on the key's own child; I treat both as harness errors, not app defects.
- **Desktop money headline.** M0 could not locate the headline at 1440 (it sits in the master/detail pane), so money math is verified at the phone width only (all cells pass) and not at desktop.
- **S2** (budget question's plan cost versus the Your money expected cost) compares a rounded-up key ($1,400) with a raw total ($1,327); my expected value was naive. Unverified.
- **Checks that failed because my expectation was wrong, not the app:** H1 (my primary-action selector found nothing; the buttons exist); P1 on wedding (my parser counted the "You said this" notes as plan parts; the headline "1 of 6" equals the six real parts); N0 on past plans and K0 on the day of the event (the app lands on After and on The Day, which is correct for those states). I report them here so they are not read as defects.
- FL8 ("Compare says Chosen on Delta only") failed in both flights cells; not triaged.
- Signed-in hosts (no credentials by instruction), real iPad or WebKit (Chromium emulation only), the date picker and guest-delete UI, Stripe or any payment call (mocked only), the engine's "unblocks" counts, the 62 px sidebar gap.
- Another auditor is crawling dead ends; I tripped none that I did not already record above.

## Method and files

- Specs: `hostv2/e2e/zzHeroHonesty{A,B,C}.spec.mjs` plus `zzHeroHonestyKit.mjs`, copied to `hostv2/review-artifacts/hero-honesty-audit/scripts/` along with `zzHeroHonestyReport.mjs`, which prints the coverage counts and every failed check grouped by id.
- Run through the shared Playwright lock; the local preview bundles on ports 5233, 5244, 5266, 5277, 5288 untouched.
- Expected values: days from the pinned clock and seeded date; per-head from amount divided by seeded guests; waiting from seeded Pending guests; money from seeded vendors and budget; Pass from the mocked server answer.

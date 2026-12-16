## 12/15/2026: neu-demo-trips (demo bar Seed makes the Retirement Party plus two trips)

Owner: "inject a sample that will show lodging and trips." Branch `neu-demo-trips` from `neu-preview`. Builder record: `docs/audits/2026-12-15_DEMO_TRIPS.md`. Not scored.

- Seed (`?demo=1`, **Seed / reset**) now makes three `demoqa-` samples: Retirement Party (unchanged), Couples Trip "Anniversary in Charleston" (lodging at Go look; flights, rental, train, cover) and Group Trip "Nashville Weekend" (8 people; stay on the books with a typed $3,200 total, $100 deposit each; flights, shuttle, train, cover). The host lands on the Couples Trip; the others are in the switcher.
- Only Delta, Frontier and Amtrak show phones (the verified table); all else shows "Add a phone". No lookup, nothing collected.
- Seed, re-Seed and Remove cannot touch a real event: `removed` is built only from `demoqa-` ids. Unit test red-proofed (remover matching everything fails 5 of 18).
- Two existing e2e specs (`theDemoResetsToTheSamePlace`, `theDemoShowsWhatItSays`) changed: Seed lands on the Couples Trip now, so the Retirement Party beat opens it through `ngw-hostv2-last-event`.
- Trap: the lodging door navigates to the cockpit page; a reload there stays on the cockpit, so a spec must `goto` the planner URL to get back to Your plan.

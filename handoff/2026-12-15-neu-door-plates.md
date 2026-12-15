## December 15, 2026: every Your plan door has a plate at 1440x900 and 1180x820 (branch `neu-door-plates`)

Owner, 10:44 AM: Messages, Split, Make it yours and the rest should open on the right column "like here" (the Space, seats & helpers plate). Full record: `docs/audits/2026-12-15_DOOR_PLATES.md`.

- **Finding.** No door navigated away on the first tap; every door already had a plate (`deskKeys` in `HostShellV2.jsx`). Two defects: the placeholder "Nothing to track here yet" was drawn under the one-line plates of the doors with no step path, and the Pass tile was never marked selected.
- **Change.** `NeuDeskPlan.jsx` draws the placeholder only with no steps and no line; the Pass tile reads `selK` like the others. No second step list: steps from `shellPagePath` -> `partPathFor`, the kicker from `shellRowState`, the line from the same steps or the shared list's own `sub`.
- **Spec.** `hostv2/e2e/everyDoorHasAPlate.spec.mjs` (8 cells: Brunch and Couples Trip, 1440x900 and 1180x820, dark and light). Red on preview before (8 of 8), green after.
- **Owner call.** Doors with no multi-step path show one line and no kicker (Messages, Split, Family, Co-hosts, Ask, Stuck?, Settings, Pass, Your days, Travel...). Live lines (for example "3 sent") need new readers. See the doc.
- **Not verified.** If it rains, Getting here, Getting around and Crab order (not on these seeds); phone and 820 upright (unchanged by design, not re-run); WebKit and real devices.

## 2026-12-15 · neu-merge-fixes (preview only, not on main)

- Fix: the address ask's "Type the place first." reason now sits under the row (it squeezed the field) and is not drawn on a phone turned sideways, so "I'll sort this" stays in the slot at 740x360 and 667x375 (`HostShellV2` `renderVenueCapture`, `neu-vp-shell.css`).
- Test: `aHandOpenedCardClosesOnTheFirstDone` seeds its plan as made in October 2026. Preview never dates a trip step before its plan was made (lodging audit), so the old seed (made 51 days out) had no February row. Not a merge regression and not the real clock.
- Record: `docs/audits/2026-12-15_MERGE_FIXES.md`.

# Live check 916415ce (#369 type parity + #370 sheet frame) vs a9f3c59b — 2026-11-29, EST

hostv2 + hostv4, all five sizes. Signed out, every write aborted.

## Regressions
None.

## Sheets (#370)
- **sheets-esc:** 13 BAD, the same 13 lines as a9f3c59b. Not worse.
- **kit-keys and kit-floors:** identical.
- **swipe-360:** 12/12. **hostv4-swipe:** identical.
- **calback:** Back from "+ Add a date" closes only the sheet, still in Calendar, at 390 and 1194.
- **section-check Guests (both apps):** identical.
- **Old Guests sheet (`?guests=old`), 1194:** the probe pressed 38 controls, down from 40.
  - "Kids welcome" and "Adults only" are still there (32px tall at 1194, 46px at 390).
  - They sit further down (y≈2476) and fall past the probe's press limit. That's not a site change.

## Type (#369), typescale-369 with every --t token, 7 screens at 390 and 1194
- **ALL-CAPS headings: 0 on every screen.** On 957c3707 they were on every screen ("THEN, IN ORDER", "YOUR EVENT", "GUESTS"…).
- Every heading and label is on the scale: title 28/800, section 20/700, card title 19/750, label 15/600, display 36 at 390 and 52 at 1194.
- **Nit:** on the 1194 HOME screen, "How much do you want to spend?" is 42/800. The same question is 52 on every other 1194 screen.

## Other
- run.cjs: 0 failing steps. e2e (both apps): reach focuses Phone, 0 page errors. calics: ok.
- **parts-367 Food: litPastOpen true.** Expected: the fix (#372, 9b5ae836) has merged but isn't live yet.
- wn is BAD only because no expected headline was given. The newest entry is still "Your calendar reminds you at 9 AM".

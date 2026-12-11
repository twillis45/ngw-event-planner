## 2026-12-11 · neu-bring-lands — a "who's bringing" step always lands on rows

- Owner report (04:59, Ryan's watch party, light): "Name who brings each dish" on Next step "doesn't take user to the step".
- Cause: steps with `target: 'bringing'` open Food at `[data-food-section="bringing"]`, but that section returned null when no list item was guest-brought yet, so she landed at the top of Food with nothing to do.
- Fix (`HostShellV2.jsx`): opened from a step (`sheet.kind === 'bringing'`), the section renders the host's own lines to hand off, drinks first and open, so naming who brings one is one tap. `stepTarget.js` label is now "Name who’s bringing what" (it serves drinks, sides and dishes steps).
- Check: `hostv2/test/aBringingStepLandsOnRows.test.mjs`.
- Not yet seen at runtime on a plan with zero guest-brought rows (a fresh watch party already has one); next: reproduce with a seeded plan.

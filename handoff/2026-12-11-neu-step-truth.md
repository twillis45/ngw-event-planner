## 2026-12-11 · neu-step-truth

- A step that is done stays done (owner's phone 6:09, Food: "4 of 5 done" over "Bought · 10 of 10", with "Buy beer · 2 days late" under it). `partPath` no longer lets a board action relight a step whose own `done()` holds; `EngineBlock` drops a lead whose step the page's path shows done. Every part page reads both, so the rule holds for all of them.
- One range, one rule: `src/lib/moneyRange.js`; "$205–$205" reads "$205" on the Food headline, the food rows and Space.
- Test: `src/lib/__tests__/aDoneStepStaysDone.test.js` (4; two fail on the old rule). Path suites unchanged (same pass counts).
- Open: why the board still held "Buy beer" when the beer was brought. Not reproduced on the merged preview (no buy steps once every host line is bought); watch for it after the brought-not-bought deploy.

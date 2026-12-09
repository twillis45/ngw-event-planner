## 2026-12-09 · neu-warm-words

Food hands over when it's done (behind `?neu=1`; owner 12/9: "get the host from A to Z … make it evident", and
warmth as words, a quiet finishing moment and names, not colour). New `hostv2/src/partDone.js` builds the words from
the plan's own state only: who is bringing what (event.foodOwner via bringingRows, three names then "and N more"),
whether the list is all bought, and the engine's lead as "Next". PartsKitV2's FoodPage shows it as the page's guide
when every step is done; one lit key, "Back to your next step". neu.css: raised card, the dot blooms once (360ms after
a .5s beat), still under reduced motion. Test: hostv2/test/aPartHandsOver.test.mjs. Canvas: WM1, WM5.
Venue ("That’s the place.") and Money ("That’s the money.") take the same card (DoneCard), each saying only what it holds. Next: Guests; the WM5 wording pass on Next step.

## 2026-12-11 · neu-hr-polish (preview only, not on main)

- ✨ Polish on the vendor "Send … the details" card (`NeuHiring.jsx`), through `/api/ai/feature` `message` (signed-in hosts; server rate + daily caps). `src/lib/polishMessage.js` keeps a result only if every number in it was in the draft, every number in the draft is still in it, the vendor, host and event names survive, and it adds no link; otherwise the draft stays and the card says why. ↺ Undo polish restores the template.
- The card shows the whole message, including the closing sentence, with a "their link" spot. What's sent is the polished words + `detailsLinkSentence(url)`.
- Role line: "You’re booked as our pitmaster / BBQ caterer." for person categories (-er/-or/-ist/master); acronyms keep their capitals.
- `aiProxy.AI_FEATURES` gains `message`.
- Fix: `normalizeCategory` import restored (neu-hr-page dropped it; opening a vendor crashed the preview).
- Tests: polishMessage 9/9, vendorDetailsMessage 23/23.

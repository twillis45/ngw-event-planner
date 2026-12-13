## 2026-12-09 · neu-lit-brighter — the lit key is brighter and breathes visibly (?neu=1)

Owner screenshot 12/9 7:51 PM ("not bright enough · no pulse", light theme, "Open the list").

- The lit key carries the canvas's blue LED before its words ("● Open the plan"), breathing with the glow (2.4s); under reduced motion it fades in place (opacity only), so Samsung's Remove animations still shows it.
- The glow under the key is wider and brighter (.45→1); the reduced-motion fade runs .35→1. The shell key uses the stronger lit recipe (--neu-lit-hi).
- Only the first, enabled, non-soft key lights.
- Test: `theDepthLookKeepsWorking.test.mjs`.
- Owner screenshot 7:52 PM: the rename key still sat low and apart from search; it lives inside .tt-title-row, so the selector is now a descendant one (.tt-head .tt-nameit.neu-rename) and the key sits level with search, one key-width to its left.
- Owner 7:59 PM ("needs tokenized changes"): the lit key's numbers live in neuTokens.json `lit` (LED size and glow, glow opacity/blur/height/inset/drop, reduced-motion opacity range) and motion.dur.litBreath (2400ms); theme.js sets --neu-lit-breath, --neu-led-*, --neu-glow-*, --neu-rm-op-*; neu.css reads only those.

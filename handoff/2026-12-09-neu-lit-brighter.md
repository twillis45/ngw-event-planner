## 2026-12-09 · neu-lit-brighter — the lit key is brighter and breathes visibly (?neu=1)

Owner screenshot 12/9 7:51 PM ("not bright enough · no pulse", light theme, "Open the list").

- The lit key carries the canvas's blue LED before its words ("● Open the plan"), breathing with the glow (2.4s); under reduced motion it fades in place (opacity only), so Samsung's Remove animations still shows it.
- The glow under the key is wider and brighter (.45→1); the reduced-motion fade runs .35→1. The shell key uses the stronger lit recipe (--neu-lit-hi).
- Only the first, enabled, non-soft key lights.
- Test: `theDepthLookKeepsWorking.test.mjs`.
- Owner screenshot 7:52 PM: the rename key still sat low and apart from search; it lives inside .tt-title-row, so the selector is now a descendant one (.tt-head .tt-nameit.neu-rename) and the key sits level with search, one key-width to its left.

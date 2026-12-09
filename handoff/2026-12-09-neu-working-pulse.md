## 2026-12-09 · neu-working-pulse — the lit key and the working dot breathe on Samsung (?neu=1)

Owner screenshots 12/9 10:58 ("CTA not pulsing") and 13:13 ("doesn't pulse on Samsung", the "Checking 45 prices…" line). Samsung's "Remove animations" and power saving turn on reduced motion, which stopped both.

- `neu.css`: under reduced motion the lit key's glow and a working dot fade in place (opacity only, slower): nothing moves, grows or flashes. Full motion keeps the original breath.
- A working line (`.store-busy`) is a carved well with a green LED dot, not a tinted box.
- Test: `hostv2/test/theDepthLookKeepsWorking.test.mjs`.

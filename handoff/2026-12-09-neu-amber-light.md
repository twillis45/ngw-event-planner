## 2026-12-09 · neu-amber-light · amber reads amber in light (?neu=1)

- Owner (8:27 PM): bring amber back to light, but it must read amber. Picked B and C (8:29 PM).
- Rule, in `neuTokens.json` `$light`: in light, amber is never the colour of words (any amber dark enough for 4.5:1 reads brown). It is (B) a full-amber light, `warnLight` #F0A12E ringed in new `warnRing` #B06400, or (C) a fill under ink words.
- First screen only (owner's one-screen, before/after process): the over-budget panel. `.bop-head::before` gets the ring; new `.bop-over` fills the bar from the budget tick to where expected ends (hidden outside the depth look).
- Test: `hostv2/test/amberReadsAmberInLight.test.mjs`.
- Next: owner checks the panel on `/hostv2-next/?neu=1`; then the next screen with an amber chip gets (C).
- Separately decided 8:24 PM: the app's depth look goes back to coloured status (green done, blue next) one screen at a time; the canvas one-light sweep is cancelled.

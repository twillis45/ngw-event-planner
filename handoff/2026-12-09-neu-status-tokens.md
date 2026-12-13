## 2026-12-09 · neu-status-tokens · Status is one set of tokens (?neu=1)

- Owner 8:24 PM: keep the "before" (coloured status) in the app; 9:52 PM: "make sure we tokenized status, I don't see done and amber updates everywhere".
- `neuTokens.status` {done: ok, needs: warnLight, now: accent, tintPct 16} → theme.js `--neu-status-done/needs/now` and `-tint`. Every LED in neu.css now reads `--neu-status-*` (was `--neu-c-led-ok/warn`); `--ok-tint`/`--warn-tint` are status washes again (were ink 7%), `--seg-done`/`--seg-now` too.
- Restored colour where the one-light pass made it ink: over-budget bought bar (green), Done status words carry a green light, an amber mini carries an amber light (words stay ink in light), late calendar glyph amber.
- Test: `hostv2/test/statusIsOneSetOfTokens.test.mjs`. Built on #584.

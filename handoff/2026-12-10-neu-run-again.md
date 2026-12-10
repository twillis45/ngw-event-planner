## 2026-12-10 — Run it again, round 2 (neu-run-again, canvas WM4)
- Behind ?neu=1, a plan made by Run it again opens on its own welcome (`NeuRoundTwo.jsx`): last time's headcount and food spend (each line left out when the original never recorded it), what comes with it, the host's own after-note, and the date as the one lit key (opens the existing date sheet). Facts are frozen on the copy as `event.roundTwo` by `src/lib/roundTwo.js`.
- The after-note (`event.lessons`, one string, no part recorded) is shown at the top of Your plan as a quiet raised note, not placed in Food; the board's "It's on Food" line needs a part field first.
- Tests: `src/lib/__tests__/roundTwo.test.js` (data logic), `hostv2/test/theRoundTwoWelcome.test.mjs` (source).

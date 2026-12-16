## neu-done-mark (12/15 to 12/16): the done check is the done dome; one dot recipe everywhere

- Done check: `.neu-vp-mark.is-done > svg` (and `.neu-af-donemark`, `.neu-af-tick`, Day done rows, `.done-fold .done-ck`) is the done dome from `neu-dot.css`; size/stroke `neuTokens.dot.check`; ink `--neu-dot-check-ink` (page tone). Part list keeps its well.
- 75 dot rules are repainted by `neu-dot.css` (needs/done/now). Legacy declarations remain as dead fallbacks on purpose (10 source-text tests grep them); follow-up: strip them and retarget those tests.
- Census: new fact `dotColorDeclarations` (baseline 7); the ratchet only falls.
- Specs: `e2e/theDoneMarkIsADome.spec.mjs`, `e2e/everyDotIsTheOneDot.spec.mjs` (surfaces: `e2e/dotSurfaces.mjs`), `planListsMatch` done-check updated. Side by side: `node scripts/doneMarkSideBySide.mjs --before <dist> --after <dist>`.
- Open: phone walk reaches Venue only; 820 not run; lodging/flights/toasts/asks/sheets/invite/demo bar not inventoried; the strip's amber and grey crops are mis-framed. Known red: doneLooksDone D1/D3, nothingIsUnreadableInLight (light).

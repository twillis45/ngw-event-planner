## 12/16/2026 — neu-wx-pill: the rain pill off the content, lit when it needs you

Branch `neu-wx-pill` (from `neu-preview`). Audit: `docs/audits/2026-12-16_WX_PILL.md`. Spec: `hostv2/e2e/theRainPillIsNotOnTheContent.spec.mjs`.

- Owner report (1440): the weather pill sat at the bottom, over the plan, and was easy to miss. Measured before: 5,236 to 18,826 px squared of plan text and the question's Yes / No keys under it; fill 1.08 to 1.16 : 1 against the ground; no signal.
- Fix: beside the sidebar the pill is an in-flow `.wx-band` above the board; with no rain plan it wears the status light and ring (STATUS.needs, existing tokens), a 24 px glyph, a raised "Make the plan" key (never lit) and an "Open" word instead of the chevron; with a plan it quiets (no light, no ring, no action key). Copy comes from `weather.js` only: "Rain risk Saturday. Pick your rain plan." and "Your rain plan is set."
- Phone and tall iPad: unchanged except the shorter copy.
- Tests: spec green 18/18 (`--project=desktop`); `weatherImpact.test.js` updated (the old headline carried "timing isn't available yet"; that caveat now lives in the open state, keyed on `confidence === 'daily'`); new cases in `rainPlanReadiness.test.js`; `singleSourceRatchets` green.
- Red-proof: `WXPILL_REDPROOF=1` injects the old fixed capsule; the spec fails 18 of 18.
- Capture: `e2e/_wxpillCapture.spec.mjs` (skips unless `WXPILL_TAG` is set); composites in `hostv2/review-artifacts/wx-pill/` (gitignored).
- Open (owner): "rain plan" here versus "rain backup" on six other surfaces; whether the phone line should wear the light; the raised key reads faint on the neutral plate (same recipe as other raised keys).

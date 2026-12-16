## 2026-12-15 — neu-wide-canvas: the surface fills the viewport (builder, not scored)
- Owner: "extra large are missing some background canvas on edges." Cause: `body{background:var(--field)}` at 1024+ shows beside the 1680-capped stage in the depth look.
- Fix: one rule in `hostv2/src/neu.css` (`html:has([data-neu])` and its body take `--neu-c-page`). Content measures and rail unchanged.
- Spec `hostv2/e2e/wideCanvasEdges.spec.mjs` (+ `wideEdgeKit.mjs`): red 12/12 before, green 56/56 after. Composites in `hostv2/review-artifacts/wide-canvas/`.
- Open, a design decision: the splash and welcome card sits 70px above center at 1920 (frame is a fixed 1280x900 card, top-aligned). Not changed.
- Not verified: real ultrawide monitor, DPR 2, browser zoom, Seats/Lodging/Flights, sheets, toasts, invite designer, demo bar.
- Record: `docs/audits/2026-12-15_WIDE_CANVAS.md`.

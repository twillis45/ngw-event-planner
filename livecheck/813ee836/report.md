# v2026.12.05.14 (813ee836) — #497 gray text 7:1 — live check, hostv2

Live 3:40 PM EST; tag v2026.12.05.14 confirmed. Read-only, signed out, every non-GET aborted, 0 app sends. Light run (flows skipped).

| Check | Result |
|---|---|
| Build stamp | 813ee83, "Version 2026.12.05.14 (813ee83)" |
| Gray text ≥7:1 — light 390 / 1194 | PASS — 57 / 63 gray nodes, 0 below 7:1 (was 17 / 22 below on .13) |
| Gray text ≥7:1 — dark 390 / 1194 | PASS after adjudication — 52 / 59 gray nodes; 3 flagged, none real (below) (was 23 / 43 below on .13) |
| Tokens | PASS — light --muted #4C463E, --ink-soft #2F4251; dark --muted #BDBFC2, --ink-soft #BBCCDD; Guests --ink-2 = color-mix(ink 84%, bg) (was 74%) |
| --steel / CTA gradient | unchanged vs .13 (#4c6675; linear-gradient rgb(87,112,126)→rgb(78,104,119)→rgb(68,96,111)) |
| Status chips | still distinct: dark "Calls to make" amber rgb(236,161,63), "Food" rgb(177,194,203), "Budget" rgb(187,204,221) vs gray rgb(189,191,194); light amber rgb(72,43,5) vs gray rgb(76,70,62) |
| What's New | top entry "Gray text is easier to read in light and dark" (Dec 5, 3:37 PM EST), 108 entries |
| E | 0 page errors, 0 app sends |

Dark flags, adjudicated:
- "Go with family-style", "Sign in to save" — near-white CTA labels (#eef0f4) on the steel gradient, 4.57:1, identical to .13. Not gray text (they matched only because dark --ink-2 resolves near-white); the CTA is unchanged by design.
- "Family-style is the default…" (.decopt-why, --muted) — the script composited the selected card's translucent steel tint (rgba(76,102,117,.16)) over the lightest page-gradient stop → 6.33. Pixel sampling of the live render (probe497-pixels.cjs, decopt-why-dark-390.png) shows the real background rgb(28,33,39) → **8.79:1**. Script over-pessimism, not an app fault.

Script note: b497 measures each gradient's worst stop; that can overstate when the lighter stop isn't behind the node. Flags near 7:1 should be pixel-checked (as here).

Regressions: none. PASS.

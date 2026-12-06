# v2026.12.05.17 (bbb86127) — #500 "Your money adds up on every screen" — live check vs .16 (009fc2b5)

AFTER build bbb8612770a7 (live 10:25 PM EST, tag v2026.12.05.17 confirmed); BEFORE build 009fc2b5 (v2026.12.05.16). 390 dark, 1194 dark, 1194 light. Signed out, local E2E_TEST_ plans (seeds/plans.json), every non-GET aborted (Sentry + challenges.cloudflare.com only), 0 sends, 0 page errors both runs.

| # | Item | Result | Key facts |
|---|---|---|---|
| 1 | One money figure on every screen | PASS (notes) | mid: left $90, expected $510, spent $141.50 identical on hero, lead, steps, sheet, bar (parts $510.50 vs $510 — within the PR's 50¢ rounding allowance). over: $268 / $200 / $68 agree on Next step panel, hero, lead, sheet, bar. fresh: "Covers your plan's $268" and "expected to cost about $268". Notes: money sheet Food row "$85 est." includes the $41.50 receipt; money sheet per-head still "≈ $6–$8 a head across 16 guests" while the food sheet says 15; mid's Next step shows no money. |
| 2 | Food sheet per-head line | PASS on the sheet; **NEW DISAGREEMENT on the food page** | Sheet: no replies "$20–$36 a head · 0–6 guests"; replied (5 Yes incl. 2 kids, 1 No) "$17–$31 a head · 7 guests"; partial "5–7 guests"; host count "$12–$23 a head · 15 guests" (B: 13–16). Food PAGE for both roster plans now "$19–$36 a head · 6 guests" vs the sheet's 7 / 5–7 (on .16 both said 7) — the page divides by the 6 rows, ignoring kids and replies. |
| 3 | Budget question tier notes | PASS | Lit Mid-range "Covers your plan's $424"; Lean "Less than your plan's $424". Word diff BEFORE→AFTER: only those notes added, nothing removed (fresh: "Less than your plan's $268" on Lean/Mid, All-out "Covers your plan" → "Covers your plan's $268"). |
| 4 | Row named "Drinks" | PASS | Money part + sheet "Drinks From your shopping list $26 est."; "Bar / Beverage" 63× before, 0× after. |
| 5 | Store price on one line | PASS one line; **FAIL layout at 390** | "about $44 ($18–$70) est." is one line (20px, nowrap). At 390 the unwrappable 200px price squeezes the name column: "Turkey" gets a 9px box and is drawn over the price ("Tuabout $44…"), "18 lbs" / "Not pescatarian" wrap word by word. 1194 fine. Shots: after/5-turkey-after-390.png vs before/5-turkey-before-390.png (verified by eye). |
| 6 | What's New | PASS | "Your money adds up on every screen" (Dec 5, 10:22 PM EST). |
| E | errors / sends | PASS | 0 / 0 |

Moved figures (unchanged plans): spent $142→$141.50 (step, bar); left $90.50/$91→$90; expected $509.50→$510; estimated $218→$219; still to pay $368→$369; Food row ~$84.50→$85 est.; bar "left" now budget−expected ($308 of $600→$90 left; $600 of $600→$295 left; over: "your budget $200 is the line"); "$250 spoken for" gone; leads now "expected against your budget"; host-count per-head $11–$22 · 13–16→$12–$23 · 15; roster food-page per-head $17–$31 · 7→$19–$36 · 6; turkey row $18–$70 est.→about $44 ($18–$70) est. Unchanged: row amounts, $150 owed, $41.50 receipt, over's figures, all budget-question amounts. Full per-viewport table: compare.md.

Findings: (1) 390 store-price row overlap (name drawn over price); (2) food page per-head divides by guest rows (6) while the food sheet uses people coming (7 / 5–7).
Note: dbgrun/ is a leftover debug run on .16 (not part of the result).

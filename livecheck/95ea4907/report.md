# v2026.12.06.1 (95ea4907) — #508 fix for the .17 findings (per-head count; Turkey row at 390) — live check, hostv2

Live 1:10 AM EST (Dec 6); tag **v2026.12.06.1** (date rolled over — the parent expected .05.20) → 95ea490. Read-only, signed out, b500 seed plans (local), every non-GET aborted, 0 app sends, 0 page errors. Dark, 390 + 1194 (identical).

Per-head guest count (food page / food sheet / money sheet):

| plan | .19 (before) | .20 / 12.06.1 (after) | result |
|---|---|---|---|
| hostCount | 15 / 15 / 16 | 15 / 15 / 15 ("≈ $5–$11 a head · 15 guests") | PASS |
| rosterSilent | 6 / 0–6 / 6 | 0–6 / 0–6 / 0–6 | PASS |
| rosterPartial | 6 / 5–7 / 7 | 5–7 / 5–7 / 5–7 | PASS |
| rosterReplied | 6 / 7 / 7 | 7 / 7 / 7 | PASS |

Page per-head ranges now match the sheet: $17–$31 (was $19–$36). Money sheet lines dropped "across N guests (your 15 plus a little extra)" for "· N guests" and moved: hostCount ≈ $5–$10 → $5–$11, rosters ≈ $7–$12 → $6–$11, silent ≈ $8–$14 → $8–$13.

Turkey row:
| | .19 | after | result |
|---|---|---|---|
| 390 | name box 9px, text 38px over the price (x 118), "18 lbs" on 2 lines | name box 129px, price starts x 238, 0 overlap, "18 lbs" 1 line; price wraps to "about $44" / "($18–$70) est." | PASS |
| 1194 | 551px, 0 overlap | unchanged | PASS |
Shot: b508-after/R-turkey-390.png (checked by eye).

What's New: "Every per-head figure names the same guest count" (Dec 6, 1:08 AM EST), version line "Version 2026.12.06.1 (95ea490)".
Regressions: none. Both .17 findings closed.

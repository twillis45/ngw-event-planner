# v2026.12.05.19 (8e9341cc) — #496 crab lines remember male or female; a re-added line gets its own id — live check, hostv2

Live 11:52 PM EST; tag v2026.12.05.19 confirmed. Read-only, signed out, the app's own sample crab feast edited in the test browser only, every non-GET aborted, 0 app sends. Dark, 390 + 1194.

| Item | 390 | 1194 | Facts |
|---|---|---|---|
| C1 male/female kept (+ after reload), totals | PASS | PASS | ["2× dozen large male", "1× half bushel large female"] before and after reload; "about 60 crabs", "about $289 from your prices". (.18: ["2× dozen large", "1× half bushel large"]) |
| C2 "Male or female" choice, Either default | PASS | PASS | Either aria-checked=true; ["1× bushel medium female", "1× dozen jumbo"]. (.18: no such choice) |
| C3 re-added line gets its own id | PASS | PASS | ids crabline-cl-mxbd8xej8g1k-… / crabline-cl-mxbd8y3ripm1-… (distinct); counts 10 / 12 stay their own. (.18: crabline-cl-1-large-dozen-count twice) |
| What's New | — | — | top entry "Crab orders count kids and remember male or female" (Dec 5, 11:50 PM EST), 113 entries |
| E | — | — | 0 page errors, 0 app sends |

Also: #505 baseline recorded on this build → b505-before/record.json (+ R1/R2 shots).
Regressions: none. PASS 6/6 + What's New + E.

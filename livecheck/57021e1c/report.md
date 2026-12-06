# v2026.12.06.2 (57021e1c) — #505 finished things look finished (reasons list) — live check, hostv2

Live 4:04 AM EST; tag v2026.12.06.2 confirmed. Read-only, signed out; crab feast (sample) + local E2E_TEST_ destination plan; every non-GET aborted; 0 app sends, 0 page errors (all runs).

| Check | Result | Facts (before → after) |
|---|---|---|
| R1 phone 390: "What's counted ▾" closed at rest, opens a list of parts with why | PASS | aria-expanded false at rest, true on tap (both plans). Opened list now leads with each part and its reason: crab "Date & time Start time not confirmed · ✓ Where it happens · ✓ Venue address · ✓ Guests · Food 6 menu choices left · Rain plan No backup yet · Budget $1,300 suggested"; dest "Date & time No start time yet · Venue address Venue not named yet · Food 2 menu choices left · diets · Where everyone stays Rooms not held yet · ✓ Budget". (.19: no per-part reasons above "What's counted".) |
| R2 iPad 1194: sidebar vs ribbon | PASS on state (notes) | Ribbon now carries the reasons (same text as R1). Sidebar states agree with the ribbon: "Date & time Open" ↔ ribbon "Date & time · Start time not confirmed" (open); "If it rains Open" ↔ "Rain plan · No backup yet"; "Travel & where everyone stays Open" ↔ "Where everyone stays · Rooms not held yet". Notes: names differ ("If it rains" vs "Rain plan"; "Travel & where everyone stays" vs "Where everyone stays"); "The crab order" has no status word in the sidebar and is not a ribbon part (unchanged from .19). |
| R3 upright iPad (default shell) 834×1194, 768×1024 | PASS | Reasons sit under each open part's label. Parts row height 46→57 (crab, both sizes), 46→73 (dest 834), 61→89 (dest 768). The fold "3 of 7 handled" moves down by the same amount (266→277; 319→346; 334→362), overlaps nothing; no fixed/tab bar on this layout. Shot b505-after/R3-dest-768x1024.png (checked by eye). |
| R4 old tall-iPad, fold vs [data-tt-bar] (CI method, ev-x-wanda) | PASS 10/10 — **watch 768** | 768×1024: fold 19→29px (dark) and 21→31px (light) past the bar top — within the 32px limit but light has 1px headroom left. Others still above the bar: 744 −92→−81/−90→−79, 810 −35→−24/−33→−22, 820 −90→−79/−56→−45, 834 −103→−92/−69→−58 (dark/light); fold 46px tall everywhere. |
| What's New | PASS | "Finished things look finished" (Dec 6, 4:01 AM EST), 115 entries |

Regressions: none. Watch item: R4 768 light at 31/32px — the next addition above the fold on that layout will cross the recorded limit.

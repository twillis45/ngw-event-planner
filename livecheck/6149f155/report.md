# v2026.12.05.5 (6149f155) — #487 receipts — live check, hostv2

Live 4:58 AM EST; tag v2026.12.05.5 confirmed. Read-only: local E2E_TEST_ plan, every non-GET aborted, 0 app sends.

| Check | Result |
|---|---|
| Build stamp | 6149f15, "Version 2026.12.05.5 (6149f15)" |
| b487 receipts (390 + 1194, dark) | PASS 9/9 |
| What's New | new top entry "Your store receipts are kept" (Dec 5, 4:56 AM EST), 101 entries; #489 entry next. (BAD line = placeholder expected title only.) |
| Flows 390/1194/1440 vs baseline-new-v2026.12.05.1 | NO CHANGE, 30/30 same |

b487 detail (both sizes):
- R1 Done at Butcher → quiet "Add the receipt total" (not lit, 46px)
- R2 "Butcher receipt": total focused, decimal pad, "Includes tax and any coupons.", Save off until a total; 60 with 12.40 not for the party → "For the party $47.60"; shares sum $47.60. Phone = dialog sheet; 1194 = side pane (role=region).
- R3 toast "Receipt $47.60 saved · 1 item" + Undo; fold "1 bought · receipt $47.60"; one receipt stored
- R4 Your money card "Butcher $60 … $47.60 for the party · Covered 1 item: Chicken wings" — same N as toast
- E 0 page errors, 0 app sends (2 Sentry posts aborted, listed)

Script fix: first run failed R2–R4 @1194 because the selector required role=dialog; on iPad the receipt is a pane. Selector widened to [data-receipt-sheet]. Not an app fault. Undo itself not exercised.

Regressions: none. Expected change: What's New entry for receipts. PASS 11/11.

# v2026.12.05.10 (eeddc120) — #481 test helper + data-app-failed — smoke check, hostv2

Live 9:58 AM EST; tag v2026.12.05.10 confirmed. Read-only, signed out. No visible change and no What's New entry expected; smoke only (flows skipped — shared machine overloaded).

| Check | Result |
|---|---|
| Build stamp | eeddc12 (built 2026-12-05T14:57:00Z) |
| b481 smoke (390 + 1194) | PASS 3/3 — app boots to the E2E_TEST_ plan, shell present, 0 [data-app-failed], 0 page/console errors, 0 app sends |

Script note: first run counted 2 console "Failed to load resource: net::ERR_FAILED" — one per size, 1:1 with the script's own aborted Sentry POSTs. Filtered as self-caused. Not an app fault.

Regressions: none. PASS 3/3.

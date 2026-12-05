# v2026.12.05.12 (7075265d) — #479 delete hostv4 — smoke check, hostv2

Live 11:38 AM EST; tag v2026.12.05.12 confirmed. Checked 2:01 PM EST (worker restart delayed the run). Read-only, signed out. No What's New entry expected.

| Check | Result |
|---|---|
| hostv2 smoke (390 + 1194) | PASS 3/3 — boots to the E2E_TEST_ plan, shell present, 0 [data-app-failed], 0 page/console errors, 0 app sends |
| /hostv4/ | **404**, GitHub Pages "Page not found" (9379 bytes, text/html). No redirect (no Location; 0 redirects). Not the SPA fallback. |
| /hostv4/index.html | 404, same page |
| /hostv4/assets/index-d6815c01.js (old bundle) | 404, same page |

Pre-#479 (ce3c2fdb): /hostv4/ was 200, 1432 bytes, serving its own bundle index-d6815c01.js. Unknown paths already returned this same 9379-byte 404, so /hostv4/ now behaves like any missing path.

Regressions: none. PASS 6/6.

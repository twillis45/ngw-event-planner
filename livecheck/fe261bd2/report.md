# v2026.12.05.18 (fe261bd2) — #503 a pasted email or phone saves apart from the name — live check, hostv2

Live 11:09 PM EST; tag v2026.12.05.18 confirmed. Read-only, signed out, local E2E_TEST_ plan (one seeded guest), every non-GET aborted, 0 app sends. Dark, 390 + 1194. Preview read before save; rows read after save (local plan only).

| Item | 390 | 1194 | Saved rows (both sizes) |
|---|---|---|---|
| P1 "Ada Pine ada@example.com" | PASS | PASS | name "Ada Pine", email ada@example.com |
| P2 "Bo Reed 555-0123" / "Bo Reed (555) 555-0123" | PASS | PASS | name "Bo Reed", phone "555-0123" (preview: "that number looks short; it needs 10 digits.") / name "Bo Reed", phone "(555) 555-0123" |
| P3 "Cy Lane cy@example.com 555-0145" | PASS | PASS | name "Cy Lane", email cy@example.com, phone 555-0145 |
| P4 "Ada Pine, ada@example.com" | PASS | PASS | name "Ada Pine", email ada@example.com |
| P5 "Mary Ann Lee" | PASS | PASS | name "Mary Ann Lee", no contact |
| What's New | — | — | "A pasted email or phone saves apart from the name, with or without a comma" (Dec 5, 11:06 PM EST), 112 entries |
| E | — | — | 0 page errors, 0 app sends |

Pre-fix record on .17 (bbb86127/b503-prefix): P1–P3 FAIL (contact saved inside the name, preview "no email or phone yet"); P4, P5 PASS. Closes the .15 b498 G2 finding.
Shots: b503/P*-preview-*.png.

Regressions: none. PASS 10/10 + What's New + E.

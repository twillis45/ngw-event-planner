# v2026.12.05.15 (624447ca) — #498 contact comes with the name — live check, hostv2

Live 4:24 PM EST; tag v2026.12.05.15 confirmed. Read-only, signed out, fresh local E2E_TEST_ plans, fake people, every non-GET aborted, 0 app sends.

| Check | Result |
|---|---|
| Build stamp | 624447c |
| G1 add box "Email or phone (optional)" under the name (light/dark × 390/1194) | PASS 4/4 — #addcontact shown, aria-label exact, 10px under the name |
| G2 paste "Ana Diaz ana@example.com" + "Ben Lee 555-0142" (space-separated, as the owner wrote them) | **FAIL 4/4 — FINDING** |
| G3 "Add email or phone" → opens on Phone right under Name | PASS 4/4 — Jo shows it, Pat (has email) doesn't; Phone focused, 99px under Name (was 562 on .14) |
| What's New | top entry "A guest’s email or phone goes in with their name" (Dec 5, 4:21 PM EST), 109 entries |
| E | 0 page errors, 0 app sends |

**Finding (G2):** with a SPACE between the name and the contact, the paste is not split. Preview reads "Ana Diaz ana@example.com · no email or phone yet" and "Ben Lee 555-0142 · no email or phone yet"; adding saves the contact INTO the name: ["Ana Diaz ana@example.com", email "", phone ""], ["Ben Lee 555-0142", "", ""]. Same at all 4 theme/size combos. Shots: b498/paste-preview-*.png.
**Control (b498-comma-control.cjs, dark 390):** the same lines with a COMMA split correctly — preview "Ana Diaz ana@example.com" / "Ben Lee 555-0142: that number looks short; it needs 10 digits."; saved ["Ana Diaz","ana@example.com",""], ["Ben Lee","","555-0142"]. The e2e spec only pastes comma/tab-separated lines (PASTE in contactComesWithTheName), so it doesn't cover this.

Harness note: the first G2 run timed out because the empty plan has no "Add names" sheet; G2 now seeds one existing guest (as the spec does).

Not covered live: the send sheet's "Can't reach yet" field (signed-in; e2e test 6).

Regressions: none. Result: 9/13 + What's New; 1 finding (space-separated contact not split).

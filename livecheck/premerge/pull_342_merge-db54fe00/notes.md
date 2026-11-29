# Pre-merge: #342 on pull/342/merge @ db54fe00 (shared kit Sheet + "an empty field closes on one Escape") — PASS

| Check | Live 2314e8e1 | #342 merged |
|---|---|---|
| Focus moves into the sheet (section-check, kit-keys) | 0–1 of 6–7 sheets | 6/6, both apps, 390 and 1194 |
| Tab stays inside | escapes | 0 escapes, every sheet |
| Focus returns to the opener | page body | opener (More → More, Add → Add names) |
| hostv2 Escape closes only the sheet | 4–6 of 7 | 5/6 (the 6th is "Who sits where", which opens another section — probe noise) |
| Empty "Add names" box, one Escape | sheet stayed (branch head) | closes |
| hostv4 Escape | 0 of 5 | 5 of 5 + guest sheet |
| hostv4 Back | leaves Guests | still leaves Guests (expected: hostv4 shell, paused) |
| hostv2 sheets-esc | — | only the guest at 1194 (probe limit: side panel, not a sheet) |
| Floors (names, 44px, 12px, contrast, sideways) | clean | clean |

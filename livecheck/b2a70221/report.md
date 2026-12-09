# b2a70221 · v2026.12.09.5 (batch #549, #550, #551; flag steps behind ?neu=1) — 7:34 AM EST 12/9
Signed out, read-only, 0 sends, 0 page errors. All PASS, no regressions.
- Stamp b2a70221, tag v2026.12.09.5. What's new "Version 2026.12.09.5 (b2a7022)"; newest entry "Call, text, email, website and directions look the same everywhere", 137 entries, no clipping at 390 or 1194.
- Regressions PASS: b481, b505-oldbar, b509, b512, b515, b517, b518, b519, b526, b527; b514 errs 0, sends 0.
- Flag OFF: unchanged (normal "Mark as paid" tap, 0 neu-* nodes).
- Flag ON (#550): the strip now reads "Plan parts 4 of 7" (was "Your plan 4/7"); hold still fills (0.51-0.55 at 0.6 s) and cancels on release with 0 writes; late light red; no horizontal scroll.
- Not checked: the batch's own changes (contact links, one-field email and phone, address wrapping, runway, co-host roles, plan status in the plan list); the "Get the supplies." Shopping step (#551); the full ?neu=1 spine.

## Follow-up: the unchecked batch items (owner approved) — 9:55 AM EST 12/9
Signed out, fake data, 0 network writes, 0 page errors. Scripts: batch-0912.cjs, batch2-0912.cjs, batch3-0912.cjs. Shots in batch/, batch2/, batch3/.
| Item | Result |
|---|---|
| Contact links, vendor (390, 1194) | PASS: Call, Text, Email, Website; real tel:/sms:/mailto:/https hrefs; 46 px high |
| Contact links, guest detail (390, 1194) | PASS: Call, Text, Email in one 3-up row, 44 px high, accessible names "Call <name>" |
| Directions link | NOT FOUND on the venue screen or its sheet with this seed (could not reach one) |
| Email + phone in one box (Add names) | PASS at 390 and 1194: "pat@example.com 555-010-0177" saved both email and phone on the guest; 0 network writes (the guest was saved only in the test browser's own storage) |
| Address on the invite preview | PASS for the three cases in the note: "VFW Post 3150 — Alexandria, VA" -> two lines; "42 Elm Ct, Springfield, VA 22150" -> "42 Elm Ct" / "Springfield, VA 22150"; name + street + town -> two lines. Both widths checked for case A. Observed: a contradictory seed (name with Alexandria, street in Springfield, city Alexandria) printed on one line and broke at "42 Elm / Ct"; probably an unrealistic mix, noted only |
| Runway (plan pulse) | PASS: at 390 "1 past its window · 2 this week · 12 later", opens the checklist, no horizontal scroll; absent at 1194 (phone only, as designed) |
| Plan list status (#545) | PASS: each plan shows "N of 7 handled" with a bar and "Open now", "in 40 days" or "3 days ago"; same with ?neu=1 |
| Co-host roles (C14) | NOT CHECKED: needs a signed-in co-host |
| #551 "Get the supplies." step | NOT REACHED: needs a plan whose open step is a supplies-only buy in the final week; unit test aSuppliesBuyIsShoppingNotFood covers it |

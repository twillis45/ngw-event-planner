# v2026.12.06.9 (c8e56add, #512): live check, built 12:22 PM EST, checked 12:24–12:40 PM EST

**Stamp:** hostv2 `ngw-build` reads c8e56add (2026-12-06T17:22:05Z). Tag v2026.12.06.9 points at c8e56add.

## Regressions
None.

## Expected change: #512, a guest's late allergy reopens Food. PASS 7/7 (before, on .06.8: 4 BAD)
Fixture: made-up "E2E_TEST_ Supper" (Thanksgiving, every food call settled). Dietary needs were already noted (`dietaryNoted: true`) and the host's own tally is **Shellfish 0**. Two guest replies came after: Robin Example `allergens: ["Shellfish"]` and Jamie Example `needs: "Celiac"`.
| | Before (bec5ac5f) | After (c8e56add) |
|---|---|---|
| Food → Start to finish → Dietary needs | **✓ Noted** (the shellfish reply ignored) | **open:** "New from a reply: gluten-free, shellfish · 1 shellfish · 1 gluten-free" |
| Host's Shellfish 0 against the guest's shellfish | erased | **Shellfish 1** (allergy can't be zeroed) |
| Celiac | not counted | **Gluten-free 1** |
| Dietary needs sheet | — | "Active — 2 guests: Gluten-free 1, Shellfish 1", with **That’s everyone — noted** and Draft a dietary note |
| Food row | Needs you | Needs you |
Same at 390 and 1194. **Screenshots for the owner:** b512-after/dietary-1194.png (the reopened sheet), path-1194.png and path-390.png (the step in Start to finish).

## Finding (layout, phone, pre-existing, now hits the new line)
At 390, Food → Start to finish rows put a long value over their label and past the right edge. "Cooking or potluck" overlaps "Host cooks the turkey and core dishes" (the same on .06.8). Now **"Dietary needs" overlaps "New from a reply: gluten-free, shellfish · 1 …"**, which is cut off at the screen edge, so on a phone the reopened step is hard to read. See b512-after/path-390.png and the before image bec5ac5f/b512-before/path-390.png. Suggest wrapping the value under the label at narrow widths.

## Sweep
- Smoke (b481): PASS.
- Old-layout bar: PASS 10/10. 768 is still 29 / 31 against a limit of 32.
- What's New: the top entry is "A guest’s allergy reopens Food, even after you finished it", Dec 6, 2026 · 12:22 PM EST, on Version 2026.12.06.9 (c8e56ad). The script's BAD line is its placeholder title.
- 0 sends, 0 page errors.

**Totals: PASS 20, FAIL 0** (b512 7, smoke 1, oldbar 10, What's New 2). There is 1 layout finding, pre-existing.

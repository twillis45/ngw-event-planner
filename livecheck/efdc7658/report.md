# v2026.12.07.4 (efdc7658, #518 one reader of a guest's allergies): live check, built 9:01 PM EST 12/7, checked 9:03–9:30 PM EST
**Stamp:** hostv2 `ngw-build` reads efdc7658 (2026-12-08T02:01:06Z). Tag v2026.12.07.4 points at efdc7658.

## Regressions
None.

## Expected change: #518. PASS
Made-up plans, all @example.com, dark, 390 and 1194. 0 sends, 0 page errors.
- **b512 (late allergy reopens Food): PASS 7/7**, same as the 753f88c7 reference: Dietary needs reopens with "New from a reply: gluten-free, shellfish"; "That's everyone — noted" is offered.
- **b518 (new, no before — this ships already, so each value is checked against the PR's rules): PASS 7/7.** Fixture: Ana (yes) allergen Peanut + a plus-one with "shellfish allergy"; Ben (yes) "severe nut allergy"; Cy (**no**) "severe nut allergy"; Dee (yes) "nutmeg in the pie"; Eli (yes) "celiac". Food → Dietary needs, "Active — 4 guests":
  - **Nut allergy 2** (Ana + Ben; Cy said no, so not counted; "nutmeg" tags nothing).
  - **Shellfish 1** (Ana's plus-one counted as a head).
  - **Gluten-free 1** (celiac).
  - Vegan 0, Vegetarian 0.
  Screenshots: b518-after/dietary-{390,1194}.png.
- **Not checked live:** the day-of alert (needs a booked caterer, as agreed), the dietary note draft and the caterer brief.

## Still open (not in this build)
- b515 (Start-to-finish rows at 390): still **BAD 2** — "Cooking or potluck" overlaps its value; "Dietary needs" runs to x=566 on a 390 screen. Unchanged from 753f88c7; #515 is not merged.

## Sweep and regressions
- Smoke (b481): PASS.
- Old-layout bar: PASS 10/10. 768 is still 29 / 31 against a limit of 32.
- #517 Venue (b517): PASS. #514 calendar (b514): unchanged (one cell height, no words, no ellipsis, done folded + struck).
- What's New: the top entry is "Every screen now reads a guest’s allergy the same way", Dec 7, 2026 · 9:01 PM EST, on Version 2026.12.07.4 (efdc765).

**Totals: PASS; FAIL 0** (the b515 overlap is the known open item, not a regression).

# #358 pre-merge (77bf5612, carries #355–#357): HOLD on one item

- **Sets run:** section:Calendar (both apps) and quick (v2kit, sheets-esc, kit-floors), plus the new `calback-358.cjs`.
- **FINDING: Back on "+ Add a date" (#357) closes two layers.**
  - Calendar is itself a sheet. With "Add a date" open on top, the phone's Back (page.goBack) closes BOTH and lands on the home screen, at 390 and 1194 (2 sheets → 0).
  - Escape closes only "Add a date" and stays in Calendar (section-check: esc sectionStays true, back sectionStays false).
  - Kit sheets close one layer per Back (sheets-esc hostv2 ok), so this is inconsistent. Anything typed in "Add a date" is lost.
  - Screenshots: calback/*-add-afterBack.jpg.
- **hostv4:** there's no Calendar plan row, so section-check can't reach Calendar there ("no plan row matches"). Compare with live 11ef7c2b before calling it new.
- **Calendar workflow (hostv2):** 0 questions; 8/7 controls at 390/1194; condensed. It's a view, not a question flow.
- **section-check hostv2:** pressing every control reported no errors. The Save on "Add a date" is off until it's filled (expected).
- **quick set:** v2kit ok, esc has the 13 known BAD lines, floors clean.

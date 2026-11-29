# #358 pre-merge (d931f3b1): the whole calendar stack (#355–#358) with main merged in — PASS

- **What I ran:** section:Calendar (section-check and workflow-check, both apps) plus calback-358.
- **Result:** every log matches de8e81a7, the run that passed, once timings and shas are stripped.
- **Back from "+ Add a date":** closes only the sheet and stays in Calendar, at 390 and 1194.
  - The calback log is byte-identical to de8e81a7.
  - The calback "step" case still can't find its selector. That gap is in the probe, not the site.
- **Unchanged from before:**
  - hostv4 has no Calendar plan row.
  - Calendar is not a one-question flow (0 questions).
  - The "Add a date" Cancel/Save buttons are 32px tall (nit).

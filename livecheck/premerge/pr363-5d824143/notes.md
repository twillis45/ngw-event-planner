# #363 pre-merge (5d824143, stacked on #362): Shell S2/S3, the iPad layout behind ?shell=new — PASS (Chromium only)

- **Probe:** `livecheck/shell-363.cjs`, with a seeded made-up plan; signed out, writes aborted. Also the quick set, and shell-362 at phone size.
- **1024x1366, 1194x834, 1440x900 (flag on):**
  - A 260px sidebar shows; the tab bar and old bar are gone.
  - ↓ from the page moves focus into the sidebar (Next step, then Your plan).
  - `/` opens Find with focus in its input, and Esc closes it.
  - All 27 sidebar rows open with Enter, and Back closes what they opened while staying in the app.
  - No sideways scroll, unnamed or under-44px controls; 0 page errors.
- **834x1194 (flag on):**
  - One pane; the "Show places" menu button is visible and the sidebar (300px) is off-screen and inert.
  - The menu slides it in, with focus on the current place (Next step); ↓ goes to Your plan.
  - Esc closes it (inert again) and returns focus to the menu button.
  - `/` opens Find and Esc closes it.
  - All 27 rows pass. The first run stalled because the "Search" row opens Find over the menu button. The probe now closes Find after that row; it wasn't a site problem.
- **Phone, 390 (shell-362 on this head):** the same as #362. Four tabs, 19 rows, Back fine, 0 errors.
- **Flag off at all four sizes:** no sidebar or menu button. 834 keeps the old bar, and the rest keep the rail layout. No floor problems, 0 errors.
  - `/` does nothing without the flag. That's the same as today, as far as I can tell.
- **quick set:** v2kit ok, esc has the 13 known BAD lines, floors clean.
- **Not covered:** WebKit (not installed in this container) and the iPad sign-in row (signed out only).

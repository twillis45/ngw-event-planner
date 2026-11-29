# #360 pre-merge: a kit sheet swipes down to close — PASS at f4e903d8

- **Probe.** `livecheck/swipe-360.cjs` drives real TOUCH events (CDP Input.dispatchTouchEvent) and the mouse.
  - Sizes: 390x844 (isMobile) and 1194x834, on hostv2's Guests › More sheet. Made-up plan, signed out.
  - hostv4 is not covered by the probe yet (it uses the same Sheet component).
- **c1d60456 (first head): touch failed.**
  - A long swipe from the grabber or the sheet head did not close the sheet at either size. Chrome fired pointercancel and took the drag as a scroll.
  - The mouse closed it. The PR's own e2e test used the mouse, so it passed.
- **f4e903d8 (touch-action:none on `.gk .grabber` and `.gk .sheethead`): 12/12.**
  - A long touch or mouse swipe from the grabber or head closes the sheet.
  - A short one springs back, with no transform left behind.
  - A long drag on the sheet body doesn't close it, and the body still scrolls (pointercancel fires there, as it should).
- **The sheets set matches live and c1d60456:**
  - sheets-esc: the same 13 known BAD lines.
  - kit-keys: the Nudge focus timeout, also on live.
  - kit-floors: no change.
  - section-check Guests in both apps: clean.

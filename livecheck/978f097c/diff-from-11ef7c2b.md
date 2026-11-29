# Live check 978f097c vs 11ef7c2b (2026-11-29, EST)

hostv2 + hostv4, 390x844 / 834x1194 / 1024x1366 / 1194x834 / 1440x900. Signed out, every write aborted.

## Regressions
None.

## Expected changes
- **#360 touch swipe (live):** all 12 swipe-360 cases pass at 390 and 1194 (hostv2 kit More sheet).
  - Long touch swipe on the grabber or header closes the sheet.
  - A short swipe springs back.
  - A long swipe on the body scrolls and does not close (1 pointercancel, as designed).
  - Mouse drag behaves the same.
- **What's new:** the newest entry is now "A calendar that opens on today" (27 entries, was 26). No clipping or sideways scroll.
  - Time shows as UTC only because the probe browser runs in UTC; real viewers see their own timezone.

## No change
- run.cjs: 0 failing steps; weather ok.
- Every other probe matches 11ef7c2b once timestamps and shas are stripped.
- sheets-esc is still at its 13-BAD baseline.
- The Calendar "Sign in" press differs only in how many Turnstile POSTs were aborted (3 → 2). That is noise; nothing was sent.

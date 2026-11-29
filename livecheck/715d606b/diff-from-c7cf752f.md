# Live 715d606b (#338 + #336), compared with c7cf752f (#335)

Live at 5:35 AM EST, Nov 29. Read-only and signed out; every write aborted. Covers hostv2 and hostv4 at 390x844, 834x1194, 1024x1366, 1194x834 and 1440x900.

## Regressions
None.

## Expected changes
- **Guests opens the new screen by default (#338).** It opens without `?guests=kit`.
  - At 390 and 1194, the Guests section and workflow checks pass in both apps. The workflow asks 5 questions, one at a time, and moves to the next on its own.
  - v2kit `no-flag-default` and `guests-old-flag` both pass.
- **The old Guests sheet still opens with `?guests=old`.** It opens in both apps (old-hostv2/old-hostv4).
  - Signed out, Share, Nudge and Send the details all say to sign in first, and nothing goes out.
- **What's new lists "A new Guests screen" (Nov 29) first**, with 3 bullets. Nothing is clipped and there is no sideways scroll at 390 or 1194.
  - The time beside the date is shown in the viewer's own time zone. The probe browser ran in UTC, so its log says "10:31 AM UTC". A host in New York sees EST.
- **run.cjs reported 41 failing steps.** This is the probe, not the site:
  - run.cjs expects Guests to open as a sheet. It is now a full page with "‹ Your plan", so the probe never left it, and every section after Guests timed out.
  - Fixes:
    - new probe `leave-kit-338.cjs`: open Guests, press "Your plan", then open "Your money". It passes 5/5 sizes on hostv2.
    - run.cjs takes `EXTRA_QS`.
  - Re-run with `EXTRA_QS='&guests=old'` (`_run-old.log`, `run-old/`): 0 failing steps, the same as c7cf752f.
  - Still to do: teach run.cjs's Guests step the new page, so it doesn't need the flag.
- **Guest sheet (guest-sheet-fe7b):** the top row (back and "Nudge the 2…") sits 1px lower at 1024/1194 and 21px lower at 1440. The buttons still don't overlap.
- **#336 (Updates details and photos):** I didn't check it before merge. Nothing in the signed-out probes changed because of it. The parts it adds that need a signed-in host go into the batched signed-in session.

## No change
These probes are the same as on c7cf752f:
- couples, lock, pane, rulings, invite (both apps), kit-keys, kit-floors, import-flow, import-esc, list-tags, replies, header, list2, reach, swipe, batch and signedout.
- sheets-esc has the same 13 known BAD lines (hostv4 Back after a sheet, and hostv2 1194 guest Escape). These are unchanged since earlier builds.

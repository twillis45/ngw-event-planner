# Live check 1d04af5b (#368 reach fix, #353 step alerts) vs bbf8c94b — 2026-11-29, EST

hostv2 + hostv4, all five sizes. Signed out, every write aborted. b269394d (#371, What's new only) went live at 16:38 EST, near the end of this pass.

## Regressions
None.

## Expected changes
- **"Add how to reach them" (#368):** it now opens Bo Reed, the first silent guest, with the cursor in Phone. Checked hostv2 and hostv4 at 390 and 1194, with 0 page errors.
  - On bbf8c94b it threw "reading 'id'". **Fixed.**
- **.ics step alerts (#353), calics, new probe:** PASS. Details are in targeted.md:
  - 9:00 AM alerts;
  - one alert per step on days with 1 or 2 steps;
  - days with 3 or more ring once, with the count;
  - no alert for a finished step;
  - the Apple/Google note shows.
- **What's new:** the newest entry is "Check things off on your calendar". The run wasn't marked BAD this time because the expected headline was set.
  - **On b269394d:** "Your calendar reminds you at 9 AM" (29 entries), no clipping.

## No change
- run.cjs: 0 failing steps.
- Every other probe matches bbf8c94b, in both apps and every size.
- sheets-esc is still at its 13-BAD baseline.
- palette-361: hostv2 is all ok. Its 12 BAD lines are hostv4, which this probe doesn't cover, the same as before.

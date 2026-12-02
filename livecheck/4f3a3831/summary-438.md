# #438 live check (batch 3): v2026.12.02.6 / 4f3a3831

Live at 7:28 AM EST (build stamp), and the watcher saw it at 7:30. Checked 7:31–7:50 AM EST. Signed out, every non-GET aborted, share, clipboard and window.open stubbed, TZ America/New_York. Plans are made-up `E2E_TEST_` plans plus the bundled "Dinner T-1, vendors" sample. Probe: `livecheck/batch-438.cjs`, ported from the PR's own specs. Before: `767d605a/batch438-before.log` (4/40 on .5, which reproduces the bugs). After: `4f3a3831/batch438.log`.

**Result: 38/40. Both misses are probe artifacts, so there are no app failures.** No page errors, and nothing was sent apart from Sentry and Cloudflare.

| Check | Before (.5) | After (.6) |
|---|---|---|
| #433 / #421 part-page bars, scrolled to the end: risks, calls, money × 1194/1440/1920 × `?parts=new` (± `?shell=new`) | Page text hit in the bar strip on every scrollable page ("Worth a plan", "7 open", call rows; on Your money "Expected over by $1,682" with "Start to finish" open). No band. | **16/16 scrollable pages clear.** Band present, opaque, page-coloured, 60px = the strip |
| Header strip has height, no double sticky offset | — | Strip 60px. On Your money (path open, scrolled) the sticky "Start to finish" column sits at **60px**, directly under the bar, not 120 |
| #421 Guests & invite bar, 390×560, 1024×600, 1194×640 (± `?shell=new`), scrolled 0/60/110/180 | At 1024/1194: "Guests", "Who's coming" and "12 guests" slid under "‹ Your plan" | **6/6.** Back link and action on top at every stop, no leaks, "12 guests", the "Who's coming" eyebrow is gone |
| #433 holiday price line | Dec 23: no line. Jan 5: "Covers your plan" twice | **4/4.** Dec 23: "Christmas week prices" at 390 and 1194. Jan 5: no line, "Covers your plan" once |
| #410 Esc then ⌘K | Passed (the race depends on timing) | **4/4.** Search stays open and focused; Esc closes it |
| #410 Esc from Ask's question field (empty and typed) | 0/4: Ask stayed open | **4/4.** Ask closes |
| Your plan panel (`?shell=new`) | Single column at 1440/1920 | **4/4.** At 1440 the column is 690, with a 320 panel 32px to its right, top-aligned within 4px. At 1920 the column is 760 and the panel 320. Both show "3 of 8 handled · 5 open", the bar fill equals 3/8, "Past its date" is shown, there are no part chips, and the label is 20px. At 1194 it's unchanged: one column, chips shown, panel-only rows hidden. The default shell at 1440 has no plan view and keeps its chips |
| #435 WebKit bump | — | Nothing visible to check here (Chromium only). No regressions in the above, and the standard set is running |

**The 2 misses:** Your money at 1920 (both shells). The page fits the screen (scroll max 0), so nothing can sit under the bar. The probe's sticky check then read the unscrolled "Start to finish" column at its natural 126px, which isn't a stuck offset. At 1194 and 1440, where the page scrolls, it's clear and sits at 60px.

## What's new
- The top entry is "Holiday prices explained, and a few rough edges smoothed", Dec 2, 2026 · 7:28 AM EST, `through` v2026.12.02.6. The version line reads 2026.12.02.6 (4f3a383). There are 43 entries. The .5, .4 and .3 times are unchanged (6:38, 5:27, 4:16 AM EST).
- The .6 bullets are the holiday line, Escape, and the payment title for a name that ends in a period. The bars fix and the Your plan panel aren't mentioned. That's for the record only.
- The .3 entry's first bullet now reads: 'Your schedule on the day reads "Behind · 5:00 PM" and "Next · 7:00 PM", never in capital letters.' This is from the live bundle. There's no "Commonly forgotten" claim.

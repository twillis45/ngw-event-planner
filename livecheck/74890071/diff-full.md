# Old-path standard set, v2026.12.04.5 (74890071, #466) → .6 (cd1d2937, #464) vs a0fb30e9

Read-only and signed out, on hostv2 and hostv4. Every hostv2 page got `&shell=old&parts=old` through oldpath-shim.cjs.
The run started on 74890071; .6 (cd1d2937) went live at 11:43 AM EST while it was running. Steps after that point ran on .6.
The run hit the 2-hour background limit during send401, which was then resumed (the runner skips finished steps). All steps reached ALLDONE.
The diff tool is livecheck/diffrun-old.cjs: per-step logs, normalized for sha, timestamps, durations, URLs and version.

## Regressions
None.

## Timeouts, rerun clean
In the main run, 4 steps hit page.goto / click timeouts spread over 11:04 AM–12:04 PM EST: gk (834, 1024), hostv4 (sample-next, sample-tabs), rulings-hostv4 (390, 1194), run.cjs at 1440 (the-day, name-straight-created).
I reran them on .6 at 1:11–1:17 PM EST (rerun/). Results: 0 timeouts, and the normalized logs are identical to a0fb30e9. These were network flakes.

## Expected changes
- What's New: the top entry is now "Send names the real reason, and you stay signed in" (.6, 11:43 AM EST); 85 entries, same count.
- sc-hostv2: one guests check caught the app's "An update is ready. Close the app and open it again" banner, because .6 deployed mid-run. It's the app's own update notice, not a fault.
- Steps added since a0fb30e9: b466, flows-new, flowscmp, wn466. Steps run only on a0fb30e9: b461, b461-3, wn461.

## Unchanged
Every other step matches a0fb30e9 after normalization: 42 of 49 shared step logs in the main run, plus the 4 reruns.

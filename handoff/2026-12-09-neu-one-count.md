## December 9, 2026: the step counts once under the depth look (branch `neu-one-count`)

Owner screenshot, 7:27 AM, `?neu=1` on the phone: "7 of 8 handled · What's counted" sat above the step and "Plan parts · 7 of 8" sat under it, so one count was printed twice. #550 had hidden only the segments.
- **Fix:** `[data-neu] .pp-prog-b{ display:none; }` in `neu.css`. The strip is the count. What's counted is still reachable from Your plan's "N of M · What's counted" line. The runway stays.
- **Test:** `theStepCountsOnce.test.mjs`. This PR is flag-only CSS and takes the short CI path.
- **Not changed, on purpose:** the empty space above "Open the list". The lit key is pinned above the tab bar by ruling (UX_12 §1.2, thumb zone). Moving it is the owner's call.
- **"Get the food." over the supplies kit in the same screenshot:** current main asks "Get the supplies." or "Do the shopping." here. The owner's phone was likely on a cached build from before #551. If it persists after a reload, it's a real bug.

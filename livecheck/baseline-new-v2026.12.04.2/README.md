# New-shell baseline, v2026.12.04.2 (a0fb30e9)

This is the baseline for the default path (new shell and part pages) after the #417 flip. Diff each new build against it with:
  node livecheck/flows-new.cjs livecheck/<sha8>/flows-new && node livecheck/flowscmp-new.cjs livecheck/baseline-new-v2026.12.04.2/run1/flows.json livecheck/<sha8>/flows-new/flows.json

The run is read-only: every non-GET is aborted, analytics are answered in the browser, and share, clipboard and window.open are stubbed. The plans are the app's own sample or an E2E_TEST_ seed. The sign-in block is recorded but never clicked.

There are 10 flows at 390 (tab bar) and 1194 (sidebar):
- create (first create screen)
- guests, food, money and settings (opened from Your plan or the sidebar)
- invite (?open=invite on a seed)
- The Day and After (tabs)
- search ("venue")
- sign-in (the block in You & settings)

Two runs back to back (run1, run2) gave **NO CHANGE**: 20/20 identical, with 0 errors and no sideways scroll. Headings and controls are recorded with digits masked as #, so changing counts and dates don't show as differences.

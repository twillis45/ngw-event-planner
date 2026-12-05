# v2026.12.05.9 (beb3f083) — #468 one phone Search button — live check, hostv2

Live 9:18 AM EST; tag v2026.12.05.9 confirmed. Read-only, signed out, every non-GET aborted, 0 app sends.

| Check | Result |
|---|---|
| Build stamp | beb3f08, "Version 2026.12.05.9 (beb3f08)" |
| b468 (390 + 1194) | 7/8 — 1 finding (nit) |
| What's New | new top entry "Search is one tap away on every phone screen" (Dec 5, 9:15 AM EST), 105 entries. (BAD line = placeholder expected title only.) |
| Flows 390/1194/1440 vs baseline-new-v2026.12.05.1 | 4 DIFF, all expected (#468), 26 same |

b468:
- PASS 2 own row above the title on all 4 tabs; titles 350px wide (long name full width)
- PASS 3 Your plan: no [data-yp-search], no "Search your plan", exactly 1 visible Search
- PASS 4 The Day: "The Day" 32px, title top 72 > button bottom 64; first card 107
- PASS 5 nothing interactive under the button on any tab; centre hits the button
- PASS 6 signed out: "Not saved yet." in the same .phone-search-slot, ends 318 < button 326, one line, Sign in to save 128x44, Dismiss 44x44
- PASS 7 1194: sidebar "Search ⌘K" opens Search; 0 phone buttons
- PASS E 0 errors, 0 sends
- FAIL 1 (nit) — otherwise all good (1 button per tab, 44x44, right 370, not lit, opens Search dialog + combobox, Escape closes, Ctrl+K opens the same). **Signed out, the button's y differs by tab**: 25 on Next step / Your plan (the 54px "Not saved yet" row shares the slot; the button centres in it) vs 20 on The Day / After (no ask). A 5px jump switching tabs. The spec's 4-tab position test uses a plan that never shows the ask, so it misses this. Shots: b468/tab-next-390.jpg vs b468/tab-day-390.jpg.

Flows diffs (all at 390, all #468):
- after, invite: +ctrl "Search" (the phone button)
- search: -"Search your plan" +"Search"
- the-day: +heading "The Day", +"Search"; "Food safety…" leaves the viewport-limited control list (count unchanged, 18) — pushed below the fold by the new title.

Pre-fix record on .8: 6 BAD as expected (no phone button, field present, no Day title); 1194 fine.

Regressions: none. Finding: 1 nit (signed-out 5px button jump). New baseline: livecheck/baseline-new-v2026.12.05.9.

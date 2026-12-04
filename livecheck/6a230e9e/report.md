# v2026.12.04.9 (6a230e9e: #471 iPad review truth) live check, 12/4/2026 EST

Live on hostv2 and hostv4 at 4:19 PM EST (build 4:16 PM EST); tag v2026.12.04.9 points at 6a230e9e. Read-only, 0 sends.

## Regressions
None.

## #471 checklist (b471.cjs, dark, E2E_TEST_ watch party for 13): PASS, 23/23
Sizes: 1024x768, 768x1024, 1194x834, 834x1194 (side list at all four).
- **Every part row matches its page:**
  - Venue: Open, page 2 of 4.
  - Food: Open, 1 of 5.
  - Money: "now", the page leads with its question.
  - People you're hiring: Open, 0 of 1.
  - Space: Open, 0 of 3.
  - Who sits where: Open, 0 of 2.
- Venue is not Done while its page has steps open.
- "Your plan · 1 of 12 handled" equals the rows that show a status.
- Hiring, space and seating carry a status. Calendar, messages, co-hosts, family and the pass carry none.
- **Space:** "Delivered coolers", "Rent folding chairs", "Have the second screen", "Rent folding table". No "Still to get:", and "What to bring" appears once.
- **People you're hiring:** "No one hired yet" once, with no repeated sentence.
- **Food:** "1 pescatarian · 3 guests haven't picked a meal"; never "unanswered".
- 0 console or page errors.

The same script on .8 reproduced all six findings (livecheck/b47b13eb/b471-pre/).

## What's New: ok at 390 and 1194
"Version 2026.12.04.9 (6a230e9)"; top "The side list says where each part really stands" (4:16 PM EST); 88 entries.

## New-shell flows at 390, 1194 and 1440 vs the .7 baseline
26 of 30 differ, all in status labels, by design. Same 4: create@390, invite@390, after@390, the-day@390.
- On the sample plan, Venue, Guests & invite and Your money go Done → Open (their pages still have steps open).
- Who sits where now reads Done.
- Space, People you're hiring, Your checklist, Calls to make, What could go wrong and Make it yours gain "Open".
- food@390 no longer lists "Who's confirmed" from the Your plan list underneath (fingerprint window). The food page is unchanged, and the heading still shows on money@390.
- 0 errors and no sideways scroll at any size. New baseline: baseline-new-v2026.12.04.9.

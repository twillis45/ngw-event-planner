# #459 (a1c4f66b, v2026.12.03.8) live check

Live on both hosts, first seen 7:36 PM EST (hostv2 stamped 00:30:37Z, hostv4 00:30:50Z).
The check was read-only. Every non-GET request was aborted, and analytics calls were answered in the browser, so nothing reached PostHog. Share, clipboard and window.open were stubbed, and sms:, mailto: and tel: links were stopped. Plans were E2E_TEST_ seeds held in the test browser (signed out) or the app's own "Explore a sample first". The address lookup (nominatim) was answered in the browser. Nothing was sent.
Script: livecheck/b459.cjs. Result: **PASS 37/37** (_b459.log). Screenshots are in b459/{390,1194,1440,834}/. Before .8 was live, I ran the same script on .7, and each case failed in the way #459 says it fixes.

## 1. Nudge wait line and guest sheet row (clock fixed at Dec 3, 12 PM EST)
| | 390 | 1194 |
|---|---|---|
| Wait line | "Nudged 4 on Tue. You can nudge again Fri." in the bottom bar (.action). There is no primary button and it is not a button (1-nudge-wait.jpg) | The same text under the headline, not in .action, with no primary button |
| Guest sheet row | "Nudge Fay · Nudged Nov 25 · text opened on your phone" (1-guest-row.jpg) | same |

## 2. W7
- **No dim behind the privacy notice.** There is no [data-toast-dim]. I compared pixels outside the notice with it up and hidden. The worst difference was 0 at 390 and 4 at 1440 (the limit is 24), light and dark. On .7 the differences were 291–307. The notice is titled "A note about privacy" (2a-notice-*.jpg).
- **Search returns focus to its opener** with both Escape and Done: default shell at 390 and 1440, and the new shell at 1440 ("Search your plan"). Tab then moves on to a button (on .7 focus went to the body).
- **Booking pills** (People you're hiring, 390): all 5 hit-test 46px tall, with a 24px visual box (on .7, 24px) (2c-booking-pills.jpg).
- **"Show less", dark**, measured from painted pixels at the 95th percentile: 12.22:1 hovered and 5.24:1 at rest, at 390 and 1440 (on .7, 4.16:1 hovered).
- **axe** (wcag2a/aa, 21a/aa, 22aa), serious and critical only: **0** on Calls to make and the board under ?parts=new&shell=new, light and dark, at 390 and 1440. Also 0 on the default-shell board (light, 390) and the Guests kit (light, 390 and 1440). On .7 there was a critical aria-allowed-attr on .choice and serious color-contrast on the board tiles.

## 3. Invite preview (guests audit seed)
| | message vs picker | edge | gap | picker rows | Save this version |
|---|---|---|---|---|---|
| dark 834 / 1194 / 1440 | **1.322** (≥1.3) | 1px | 18 | 1 | 44px, 1px outline, 287px from the sentence |
| light 834 / 1194 / 1440 | **1.185** (≥1.18) | 1px | 18 | 1 | 44px, 1px outline, 287px apart |
| dark 390 | 1.322 | 1px | 18 | 1, nothing clipped | 44px, on its own line |
On .7: 1.0, no edge, gap 10, the picker on 2 rows, and Save a link with no outline sitting right against the sentence. **Note:** light clears its floor by only 0.005 (1.185 vs 1.18), so any small token change will fail it.

## 4. "Add the address" (geocoder answered in the browser, 1 call)
I picked "100, Example Lane, Annapolis" and pressed Save. The plan stored venueStreet "100 Example Lane", venueCity "Annapolis", venueState "MD", **venueZip "21401"** and venueAddress "100 Example Lane, Annapolis, MD 21401", passing at 390 and 1194. On .7 there was no venueZip and the address stayed "100, Example Lane, Annapolis".

## 5. What's New (_wn459.log, wn459/)
"Version 2026.12.03.8 (a1c4f66) · What's new", 80 entries. The three .8 entries are first, at 7:30 PM EST: "A picked address keeps its ZIP", "Your invite's message stands apart from its tone choices" and "Your guest list says when you can nudge again".

## Reruns of the four steps that timed out (rerun4/, run alone on .8)
| Step | Result | vs baseline |
|---|---|---|
| sc-hostv2 (Guests, 390+1194, dark+light) | 4/4 pages clean: unnamed 0, side 0, errs 0; sheets 6/12 (390) and 6/23 (1194), ok 3 | same as 3f8bc7b5; only the count of blocked writes differs |
| sc-hostv4 (Guests, 390+1194) | both pages clean, errs 0; tiny 3 at 390, lowC 2 at 1194 | identical to 3f8bc7b5 |
| couples-hostv4 | 6/6 ok (pairs, paired, nopairs at 390 and 1194) | identical |
| old-hostv4 (&guests=old) | both pages clean, errs 0 | one fewer press line ("✓ Your invite Sent to 9"), the same as on .6 (6eb0018a); not judged a regression |
All four earlier failures were goto/click timeouts during the 2-hour full run. Run alone, none of them recur.

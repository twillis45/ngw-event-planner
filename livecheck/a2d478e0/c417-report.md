# #417 default flip (a2d478e0, v2026.12.04.1) live check

Live on both hosts, first seen 5:21 AM EST (hostv2 stamped 10:17:40Z, hostv4 10:17:59Z).
The check was read-only. Every non-GET request was aborted. For item 5, a guest reply or block was held in the browser and then aborted, so it never reached the API. Item 5 used a mocked account: a made-up session in the test browser only, with every account-backend and API request answered in the browser. Plans were the app's own "Explore a sample first" or E2E_TEST_ seeds. Nothing was sent.

## 1. Default = what ?shell=new&parts=new showed on aa7f9e28: MATCH (4/4)
I captured snap417 before the flip on aa7f9e28 and again after it on a2d478e0, covering 7 URL variants at 390, 820, 1194 and 1440. The new default matches the old ?shell=new&parts=new at all four sizes: tab bar, sidebar rows, headings and visible controls are identical, pane count is the same, there are no errors and no sideways scroll (_snapcmp417.log). The screenshots also match (for example, aa7f9e28/snap417/shots/newnew-1194.jpg against a2d478e0/c417/1194/4-layout.jpg).

## 2. Opt-outs (8/8, _flags.log, flags/*.jpg)
| URL | 390 | 1194 | Your money opens |
|---|---|---|---|
| default | 4-tab bar | sidebar | part page (data-parts-kit=money) |
| ?parts=old | 4-tab bar | sidebar | the old "Your money" sheet, with no part page |
| ?shell=old | old bottom bar (All sections) | old rail | part page |
| ?shell=old&parts=old | old bottom bar | old rail | old sheet; the snapshot matches the old default at all 4 sizes |
?shell=old by itself also matches the old default's shell at all 4 sizes.

## 3. Phone 390 (_c417.log, c417/390/)
- The tab bar is exactly [Next step, Your plan, The Day, After], with no old bottom bar and no sideways scroll.
- All 20 rows on Your plan open, and all 20 return to Your plan. I alternated the in-page "‹ Your plan" back control with browser Back: 10 rows each way, all returned.
  - 12 rows open their own page: venue, guests (Guests kit), food, money, vendors, space, seating, checklist, calls, risks, messages (Updates kit) and meaning.
  - 8 rows open as sheets: Calendar, Split the costs, Share with family, Co-hosts, Ask No Guesswork, Feeling stuck?, You & settings and The One-Event Pass. I'm reporting this as observed; tell me if any of these should be pages.
- My script's "plan list gone" flag read false for every row, because [data-your-plan] stays in the DOM under the part page. The screenshots show each part as its own full page (3-part-*.jpg). I judge item 3 a pass.

## 4. Layout (c417/{1194,820,1440}/4-layout*.jpg)
- 1194 landscape: the sidebar [data-shell-side] (x 1–261) plus one content pane [data-shell-pane] (261–1193). Opening a part shows that part's page in the pane, with the sidebar staying. **That is 2 columns; I did not see 3 panes.** If "3 panes" means sidebar, list and detail, I couldn't produce that from the sample's Next step or from Your money. Send me the case that should show three and I'll check it.
- 820 portrait: one pane plus a ☰ menu ([data-shellmenu]); no sidebar.
- 1440: the same as 1194, with a 25px inset.

## 5. Guest updates (mocked account; 6/6 at 390 and 1194)
- "Everything that went out" on Everyone: Delivered email; Handed off by text; the helper row's detail "Jordan said yes · Nov 20, 8:30 AM"; and the co-host row "Joined", with the details "Joined Nov 20, 7:45 AM" and "Invite email: Delivered".
- Busy line while the request was held: "Sending your reply to Ana…" and "Blocking Ana's questions…". When it was aborted, they read "Your reply didn't send. Check your connection and try again." and "That didn't save. Try again." Nothing was sent.

## 6. What's New: PASS
"Version 2026.12.04.1 (a2d478e) · What's new", 84 entries. The top entry is "Each part of your plan has its own page" (3 bullets, Dec 4, 5:17 AM EST). (whatsnew-338.cjs now opens You & settings in the new shell.)

## 7. Offline reload (watch item): works at 390 and 1194
I loaded the page, waited for the service worker (1 registered), set the browser offline and reloaded. The shell opened at both sizes with "No signal — showing your saved plan. Up to date as of a moment ago." It was the same on aa7f9e28.

## Observations, now in the default (they were in ?shell=new on aa7f9e28 too, so not new with #417)
- At 1194 on Next step, the top bar reads "Vendors" while the page is "Pay your caterer." (4-layout.jpg).
- At 1194, the content pane has its own ☰ button next to the sidebar, which already does that job.
- At 1194, the "Then, in order" heading sits on the top border of its card.

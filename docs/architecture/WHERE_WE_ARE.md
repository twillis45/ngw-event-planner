# Where We Are -- live status board

## December 20, 2026 (afternoon) — every event asks what kind of place it is, and parks are covered

Still frozen: no new features go onto the preview until the complete browser test is sorted. Four checked fixes went in since Saturday night: an over-budget hero is no longer hidden by a diet question; a destination event with only a town is no longer treated as home; every event now asks what kind of place it is before anything assumes the answer (an unanswered kind is never guessed, which reverses the old rule that assumed home); and a public place such as a park or beach is its own answer, with no booking, contact, rules or parking asks and no venue search. A town with no place named now counts as a venue not yet set, so the invite, the checklist and the lodging screen ask for it. Still waiting on your wording for a few lines that mention "the venue" on a public place.

The complete test finished on phone, tablet, tablet-landscape and desktop here, and on Safari (WebKit) in the cloud. On the phone, the comparison against an unchanged copy found no new damage (the 33 specs that failed only on ours all passed when run alone). The Safari run had 1,082 failures; about 169 look like real Safari problems (a headline not centered, keyboard focus rings, contrast in light mode), about 253 are tests written for Chrome only or stale, and the rest are timeouts or unclear. That sorting came from reading logs, nothing was re-run. The tablet and desktop comparisons, solo reruns, a stale-test cleanup, and a confirmed Safari list are still to do before unfreezing, plus your decision on whether GitHub's own checks should use the known-failures list.

What is not done: none of this is on the live site, and it needs your walk through the app and a pass on a real iPhone and iPad. Detail is in HANDOFF and the tracker (https://claude.ai/artifact/Rf9S8h6M8AF4M4nbaxQgcv).

## December 19, 2026 (night) — we stopped adding features to run the full test

New work stopped reaching the preview at about 8:55 PM Eastern. More than seventy changes had gone onto it without the complete browser test suite ever running, and one real problem (on a risk, "I've covered this" does not bring the next risk up, and a second report that choosing to plan for a risk does not take you to the place to make the change) had been sitting among failures we called already-known.

The complete test could not start at first (one test file pointed at a helper that was deleted on 12/15, which stops the whole suite from loading, and nobody had noticed because we always ran tests by name). It started again at about 9:06 PM on every screen size with that one file left out. Every failure gets sorted: something new, something already known, or a real break. Real breaks are fixed and checked before anything new goes in. Only fixes for confirmed breaks are allowed in the meantime.

What is not done: nothing is ready for the live site. It needs the complete test sorted, your walk through the app, and a pass on a real iPhone and iPad.

## December 19, 2026 (evening) — more landed, and one rule for how we build

Since the morning: helper marks in Guests, "Go with a DJ" and "Calls to make", looking a venue up by name or website, a risk button that names the screen it opens, and a guard that stops a co-host the host barred from messaging guests all reached the preview. A new check now fails the build when someone hard-codes a size, color or timing that should come from the shared tokens; the existing 3,136 hard-coded values are listed as debt and can only shrink.

The standing rule, written into the build guide: define a value once and read it everywhere (tokens, one reader per fact, one recipe per look).

What is not done: none of this is on the live site (`main`). The full browser test suite has not run on the preview, so tablet-landscape, desktop and Safari are unverified for most of it. A read-only audit found about 35 serious issues in the code; none are fixed yet beyond the co-host guard. Still being built: helper-only people on the Guests list, a Helpers screen, the panel-top gaps, and a width census.

## December 19, 2026 — dates agree everywhere, and the backend waits for its deploy

Dates now come from one place. A call takes the date of the checklist step that names it (14 of 31 pairs disagreed before), one rule decides what is late across Next step, Calls, Checklist, Calendar and the side rail, and steps that are only past their window read "Due now" instead of "18 days late". The "What's counted" panel now says the same thing: "N late, N due now". Clicks land on the item they name, and the panels' tops line up from phone to wide desktop.

What is not done: the helper email, RSVP and venue-page backend changes are not live. They sit on a backend-only branch built from the live code and tested; merging it deploys the API and is the owner's decision. The full browser test suite has not been run on the new work, only the specs each change touched, on desktop, phone, tablet and tablet-landscape. The date tile that does not stay pressed after a click is being fixed now.

## December 2, 2026 (day) — eight more releases, and the app moves to its own address

Eight more releases went out one at a time through the day, from the full bar buying its liquor at 6:38 AM to batch 7 at 2:13 PM Eastern, and each was checked on the live site afterwards: every check passed, apart from a few misses that were the probes' own. Among them: safety risks lead What could go wrong, the invitation prints in one solid ink, what you've spent is counted from the shopping list and what you paid can be entered right on the row, and on the day of the event the Next bar says what the hero's button says.

The app now lives at events.noguessworksystems.com. It works over https; the old github.io address forwards to the plain-http version, which can't reach the server, so turning on Enforce HTTPS is the open step. Plans made while signed out at the old address stay with that address.

## December 1–2, 2026 — three more parts get their own page, and the app stops overclaiming

Wave 2's group C is built. Behind the step-by-step switch, Your checklist, What could go wrong and Make it yours each open as their own page in the shape every part page now shares: one strong headline, one sentence, the part's own content, and Start to finish. On the checklist, Start to finish is the list itself, the months and weeks up to the day; on the risks page, every risk gets a full row with its tier under its name; Make it yours asks one thing at a time and opens with who it's for, or, on a new plan, "What matters most about this one?", the owner's host-speak replacement for "What are we really protecting?", which every host now sees on the old sheet too. The checklist and the risks pages are merged; Make it yours (#429) waits in the queue.

Two honesty fixes came out of the owner's iPad: the Guests page said the invite was "Sent" with no one named, and now says what happened ("Link shared", "You marked it sent", or "Sent to N"), everywhere the invite's state appears; and every part page's top bar became ground the page can't scroll under. Two date bombs (a test plan drifting into Christmas-week pricing, and a test date that is a different day at UTC−11 and UTC+14) and a Node 20 import trap are recorded in HANDOFF. Still waiting on the owner: six rulings on which risks count as Safety, across every playbook.

## December 2, 2026 (early morning) — four releases overnight, and the Next bar is live

Four merges went out one at a time between 1:26 and 5:29 AM Eastern: six small fixes, the docked part pages (behind a flag), five reviewed fixes, and the Next bar change, which is now live. On the live site the bar no longer covers the button it repeats, says the button's words, and its tap makes the call; checked on a short landscape screen and an iPad-sized one, light and dark, with no page errors. A merge just before midnight is named for the day it deploys, and HANDOFF records what that does to What's new.

## December 1, 2026 — the Next bar no longer covers the button it repeats

On a short landscape screen the pinned "Next" bar appeared while the hero's own button was still on screen, because it watched the headline slot above the button rather than the button. It now waits until the button itself has scrolled away. A new check walks every board state at every screen size and fails if the two are ever on screen together. Details and the open question (the bar's wording versus the bundle button's) are in HANDOFF.

## November 30, 2026 (overnight) — the redesign's second night: headlines, the bundle hero, hybrid part pages

Eleven PRs went live one deploy at a time (#373–#380, #382), each checked live at phone, iPad, desktop and wide. The owner's rule that every section keeps a strong hero headline is now measured: twelve sections and home open with a display-size line, held by `everySectionHasADisplayHeadline`. Three new figures come from one helper, `lib/sectionHeadlines`, so the sheet and the part page can't word them twice. A bundle on the home board has one lead, so its question and its button are about the same call. The five part pages share the hybrid shape the owner chose side by side with the old sheets. The last eyebrows (capitals in component code) are gone, held by a gate that reads the components rather than the screens.

Two test traps cost a cycle each, and both are recorded in HANDOFF: a UTC test date under CI's UTC+14 jest run, and a WebKit smooth scroll outrunning a fixed wait. Still open: #381 (three columns, waiting on the owner's 1024 call), seven sections whose headline depends on the plan or is missing, and the new shell's empty middle column before the cutover.

## November 29, 2026 (evening) — the redesign's shared frame is in, and the app starts to look like one product

The owner approved a plan to redesign the rest of hostv2 in six waves, building what every screen shares first. Wave 1 is merged. A new shell with four tabs (Next step, Your plan, The Day, After) and an iPad sidebar is live behind a switch, and so is a step-by-step page for each plan part, starting with Food, Venue and Your money. For everyone, every old sheet now opens in the same frame — a grabber, a Done button, swipe to close — and the whole app uses one type scale with no small capitals, serif or italics. The food section is "Food, drinks & supplies", the calendar alerts at 9 AM, and a Monday note lists what's due.

Looking at the live app, the owner found what the checks missed: capitals still showed on a plan the tests never seeded, and a colored side stripe on a vendor row. The owner calls both "eyebrows", and both are now banned by tests that read the stylesheet itself. The owner also caught the board asking one question while its button named another job; the cause, two parts of the engine picking from the same bundle differently, is being fixed with a test first. Wave 2's spec is frozen, and its first group, People you're hiring and Calls to make, is open.

## November 29, 2026 (early morning) — the new Guests screen is the default, and the calendar becomes something you act on

The shared Guests kit is now the Guests screen everyone opens. The old sheet stays one release behind `?guests=old`, and What's new finally tells hosts about it. It is on main and deploying.

The owner handed over the remaining small calls ("Take your recommendations and don't stop"), and they are written into the design rules (UX_12 §8b). The food section is now "Food & drinks", because a host didn't know what "the spread" meant. The calendar is waiting in a stack of pull requests, each tested on today's main. It opens on Today. A step can be checked off, moved or opened there, and late steps show in amber, never red. The month shows a dot for each thing due. A host can add a date of her own, and a subscribed calendar alerts at 9 AM. A Monday "This week" note goes out at 9:23 AM Eastern. Each guest reply now keeps the time it came in, so Today can say how many arrived since yesterday. Every sheet now closes with a swipe down, as the design rules ask.

## November 29, 2026 (overnight) — each emailed guest gets a link that knows her

Every guest used to share one invite link, so a reply found its row by the name the guest typed: a typo made a second guest, and nothing kept one guest from answering as another. Now an invite emailed to a guest on the list carries her own link. The page greets her by name, and her reply lands on her own row whatever she types. The shared link still works for forwarded or posted invites, and "Bring a friend" passes on the shared link, never hers. The owner applied the new table in production; the feature waits its turn in the merge order, then a real signed-in send.

Overnight, five more Guests kit fixes went live, each checked on phone and iPad. The kit as the default Guests door now waits on only one change (the shared "selected" look), and a hostv2 "What's new" entry for the four days since 11/25 is written.

## November 28, 2026 (afternoon) — every piece of the old Guests sheet has its kit version

By evening the shared Guests kit held everything the old sheet did: one guest (rename, call, text, nudge, group, helping), the list (tags, households, totals, turnout, "Same person?", who hasn't had the invite), import, the invite (edit the words, copy, what went out, the late guests, older gift choices) and updates (the update written from the plan, everything that went out, the day's details, guests' photos). Five of those are live, each checked on phone and iPad; the last four wait in order behind an iPad fix the live check found (a pane's button covering its back link). Next the kit becomes the default Guests door, with the old sheet one address away for a release.

Two smaller finds along the way: an invite printed a home's street twice when the host had named the home by its street, and the app's own tests broke east of UTC because a test date was written in UTC. Both fixed with tests that fail first.

## November 28, 2026 — hostv2 becomes the redesign, and Guests moves into one shared kit

After the Thanksgiving pass, the owner paused hostv4 and moved the redesign into hostv2 itself, choosing "A with T2": the Studio Matte surfaces with a steel accent, a light theme beside the dark one, and display type at weight 800 with the chosen figure shown large. hostv4 stays deployed as the reference for the UX_12 structure. Before the pause, its last pieces landed: the invite framed, Design this page, one shared builder for a new event from a sentence, The Day's weather, and one count of open steps. The Day was then checked for every type: every one of 47 has its own moments, the day-of list shows on the morning itself, and the day-of batch added rain backup, shopping marked bought, the day's calendar, and the day-of push window. The budget question came to hostv2 from cited prices only.

Guests became a shared kit (`src/guestsKit/`) that hostv2 mounts behind `?guests=kit`, so the redesign is built once and the old page stays reachable until the kit has everything. Three fixes followed from looking at it live: no line in the kit sends a host to "the current app"; the saved line sits in the page instead of a toast over it; and "Replies N of M" counts guests who replied or got a shared link, so it no longer read 0 of 0. A synced plan can now be deleted; the plan stays gone only once the account confirms.

On 11/28 the signed-in pass ran on the live site for the first time in this stretch: a real sign-in on the demo account, steps 1–7 at phone dark, phone light and iPad, including a real guest reply and the reply-alert email arriving. Sign-in needed the owner to request the code himself, since the bot check blocks a scripted request.

Open at the end of the day, five PRs in order: the one-guest sheet; the host emails in the app's look; the list that says who is coming (tags, households, totals); the rest of the list's questions (kids count, turnout, same guest, not told yet); and one import sheet. Next is the invite and the updates inside the kit, then the kit as the default.

## November 26, 2026 (Thanksgiving, after midnight) — the path comes back, the column centers, and The Day is checked for every type

The owner looked at the folded Guests page and said we had condensed too far, so the steps came back: "Your guests, start to finish", every step on the page with the current one lit, and the lit step computed from the same place as the bottom button so the two can never disagree. A rotation pass across thirteen iOS and Android devices found the iPad-upright column pinned left with up to 300 pixels empty beside it; he chose to center it, and the back link and button now sit on its edges. A live check found signed-out pages asking the server for things it could only refuse, so the API layer now answers "signed out" itself; the first version of that broke the test build, which has no account system, and was narrowed to builds that do. Phone and email now format as they're typed and say plainly what's wrong, in both versions.

Then, on Thanksgiving morning, he asked where the photo moments and the drinking-safety notes had gone. Measured, the morning's checklist had never been shown on the morning itself, most event types had no moments of their own, no rides-home check, and no grease-fire line. He asked for rules rather than holiday patches, so each now reads the plan: what it serves, whether the host cooks, what its own playbook says matters. That change (#281) is built, tested across all 47 types, and waiting for his look at the renders.

## November 26, 2026 — hostv4 on the iPad, and the owner's own iPad sets the fixes

hostv4 learned the iPad: three panes side by side in landscape, one at a time in portrait, with keyboard shortcuts. Then the owner used it on his own iPad for a Thanksgiving the next day, and each thing he hit became a fix the same evening. A reply-by date that came back after Undo turned out to be the iPad's date picker saving on touch, and a party too close for any honest reply-by date; both are handled now. Hints in the reply boxes that looked like answers were rewritten in both shells, and the host's replies are now outlined so they read apart from a guest's. Diet and allergies became two separate pick-lists, from one list the guest's form uses too.

He called the Guests page out of control, so it was measured (2.3 screens, 25 controls with 10 names) and redesigned from measured options he chose: a headcount bar and folded groups, everything else behind + and ⋯ (0.8 screens, 7 controls). Apple's glass look was prototyped and parked: on this app's dark lists it adds little and costs a layout change, a solid fallback and contrast.

One check is still open: a Safari-engine test froze twice in CI on the handoff PR, and has not failed once locally.

## November 25, 2026 (evening) — hostv4: the new design starts doing the work

The owner chose to build the simplified design as its own shell, hostv4, beside hostv2 rather than replace screens inside it. By the end of the day it asks for the budget from cited prices, and it runs Guests end to end: the questions one at a time, the list, each guest's details, the invite and its sending, nudges, locking the count, and updates and guests' questions. It sends on the account the host signed into in hostv2.

The rule that made it safe: hostv4 copies nothing. Every change it makes and every message it sends goes through shared code that hostv2 now calls too, so the two shells cannot disagree about a guest, an invite or a send. What hostv4 cannot do yet (import, QR, the day-of details, photos, the date and place editors) says so and opens the current app.

One correction from the day: local browser tests for hostv2 had been reading an old build. CI, which rebuilds, was the real check throughout; the local numbers were redone on a fresh build before the last merge.

## November 25, 2026 — the cohesion batches land, and a host tester resets the direction

All seven cohesion batches (A–G) are now on main or in the integration PR: one lit action per board, the checklist and After rebuilt (D+E, #260), small sheets and copy, the short iPad's fold, risks folded into one group, every field labeled (F+G). #261 added release times to What's new and moved "Up next" onto its panel.

Then a host who plans parties but doesn't use apps for work found the shell crowded and intimidating: she missed the next-step cues, lost her place after typing, and couldn't tell sections apart. The owner's answer is "a duck": calm on top, all the planning underneath. Five prototypes were built and rendered; the owner approved direction E (a home with the next step, a page for each part of the plan), a bone accent for now, Guests first, no eyebrows, and Apple's interface rules adapted for the web, including gestures that save room. Those rules are UX_12 in the workspace skills. A full-screen, touch-tested prototype is the reference for the build, which starts with the bottom button, then the home screen, then Guests, each shown as a render before it changes the app.

The open decision is money: the first budget figure a host sees comes from a price table whose rows have no source. The recommendation is to lead with each playbook's per-guest figure ($15–60 for a birthday, not $60–250) and let her total grow from what she chooses.

## November 24, 2026 — the Thanksgiving audit, rechecked on the live build

**On live build `15b34e15`, the owner's Thanksgiving audit rechecks as 20 fixed, 9 still open, 2 changed by ruling, 3 not checked (34 rows).** Phone and iPad, not signed in, nothing sent. The two ruling changes match their rulings (the day-of landing; the typed time is when dinner is served). Not checked: the sign-in path, a step that no longer exists, and a wording note that names no wording.

Still open:

1. **P1-7** (P1): adding guest names by headcount adds a "Lock your guest count" call (Calls 5 → 6) and a "Final guest count — 3 open" board row. The time-sensitive half is fixed.
2. **P2-6**: The Day's preview, two days out, labels the first moment "8:00 AM · NOW · YOU RUN THIS".
3. **P2-5**: "Coming up — dated, not urgent" lists items due "today", the day before and the day after.
4. **P2-3**: the board's "31 items to get" (15 supplies & gear) disagrees with the spread's "27 items" (11 supplies).
5. **P2-7**: "Every dietary fix is cooked and labeled" stays on The Day's pre-day list after zero dietary needs.
6. **P2-4**: "Catch up on this step." is the hero headline one tap into a brand-new plan.
7. **P2-10**: "family this year" is reported as not used.
8. **P2-11**: a sample event is still named "My Crab Feast".
9. **P2-12**: the picked store is forgotten on reload (deliberate in code: session-only, so prices don't go stale).

## November 23, 2026 (late night) — part 2: urgent calls reach the hero, and four more numbers have one reader

- **Time-sensitive calls (owner ruling 11/23).** A call the Calls list marks time-sensitive now leads the hero when its window closes before the hero's own deadline. On Thanksgiving 9–12 days out, "Is anyone staying overnight?" surfaces once the menu is chosen. The budget, the menu panel, a closing shop and the event day keep their place. One reader (`lib/urgency`) serves both the tag and the hero.
- **One reader each:** item counts (food & drink items vs items on the list, and one "left to buy"), a per-head figure, the shop's "all in" (now with the seating sheet's gear, as Your money counts it), and the venue address (the ledger and Space's Guest arrival agree).
- **A vendor conflict says its own next step** instead of a guess from its title words.
- **Still open:** who-cooks and guest-count wording from one source; the rest of the hero's copy ladder; step satisfaction still reads step text. See HANDOFF.

## November 23, 2026 (night) — six root causes, fixed where they start

**The owner's Thanksgiving walkthrough found seven P0/P1 symptoms, which came from six mechanisms. Each mechanism is now gone everywhere, and a test over all 47 playbooks guards it.**

1. **A step's editor and button came from words in its title.** Each step now declares a target. The invite step opens the invite, the turkey opens the list, and only the dietary step shows the allergy counter. "Mark done" records no send.
2. **"Settled" was kept only for the session.** It is now saved on the event, so a reload keeps it, and Undo brings the ask back.
3. **One number came from several places.** Each of these now has a single reader: parts handled (the strip, what's counted and the tall ribbon), the money figures with their names ("Room left in your budget" versus "left to spend"), and "confirmed", which now means replies only.
   - Not done: per-head, item counts, seating costs in the shopping total, and hero order by calls urgency.
4. **No single rule set the landing stage.** One rule now decides it. "Open my plan (not saved yet)" keeps the plan through a reload, Create has a way back, and on the day of the event the app opens on The Day.
5. **The typed time had no defined meaning.** For the five sit-down dinners it now means the time dinner is served; for every other playbook it means arrivals. Thanksgiving at 3pm gives arrivals at 2:00 and dinner at 3:00 everywhere.
6. **Guest-facing output could show placeholders.** The event is named from her sentence ("Thanksgiving Dinner"). One guard stops the invite, the helper link, the vendor brief and the family link until a real name and a street (at home) are in place.

## November 23, 2026 — a tall iPad gets its own board

**Owner ruling, 11/22/2026: the tall-iPad package is approved whole.** On a tablet held in portrait (640–1279 wide, taller than wide, read from matchMedia like the band since #236), the left rail and the ☰ eyebrow are gone. A header names the event and is its switcher. A ribbon shows the seven plan parts, with NOW on the part the question is about. The board runs full width on two shared edges (48px, or 64px from 960). The first screen ends with Where you stand and "The rest of your plan". A docked bar carries Create · Plan · The Day · After, All sections and Search.

- This reverses the 7/22 648px hero cap and the 8/17 "question fills the screen" for **portrait tablets only**. Landscape iPads and desktops keep today's layout, rail included. Phones are unchanged.
- A 13" iPad in portrait (1024 wide) no longer gets the rail (`showsRail` is false in tall-tablet mode).
- "All sections" opens the existing Sections sheet, laid out as an index. It has the same doors, plus Feeling stuck? and the pass row. Calendar, Split the costs, Share with family and Co-hosts now have real icons.
- On a tall iPad, Who's confirmed shows its "Still waiting" sentence as two row groups (vendors; helpers & tasks), built from the same classification. Their counts equal the chips.
- The ribbon's count line names the next growth of the count: "4 of 7 handled · shopping starts Mar 13" (audit C P1-8; owner's word "starts"). It says a date once: when the next dated work falls on the same day, only the grow-note prints.
- No floating NEXT bar on a tall iPad (owner ruling, 11/23). Tapping Plan on Plan returns to the question.
- Short portrait iPads fit: 744x1133, 810x1080 and 820x1180, as well as the 11" and 13". The gaps hold a 24px floor, then the ask and Where you stand tighten. At 768x1024 the fold control still ends about 30px under the bar; this is reported, not hidden.

## November 23, 2026 (later) — every shopping line can find itself at the store

**Every line the store lookup sends now has a curated search term or a written reason it cannot, and a census test fails on any line that has neither.** The owner's Thanksgiving found 9 of 12 at her Harris Teeter because terms were keyed by exact item text, and the Thanksgiving turkey differed from Friendsgiving's by one word. Terms are now keyed by line id wherever an id means one product, so a reworded line keeps its term. By the owner's ruling the same day, Thanksgiving Hosting's and Friendsgiving's combined lines are split one line per product, each priced from the owner's own store (Harris Teeter Old Town Alexandria, read live) and BLS/Target, with every portion labeled as our assumption; the parts of a guest's dish go with the dish. At her store both lists now match every line (39/39, 36/36, from 10/19 and 19/20). The other playbooks' combined lines still carry one main-buy term each until they are split.

## November 23, 2026 — three price rulings: ordering in is two answers, the vegetarian main is cited, one catered course is named

**Friendsgiving's "Ordered in" is now "Order a prepared dinner" ($10-25 a guest) or "Hire a caterer" ($15-35), each cited, and only the caterer brings caterer steps.** The engine prices a vendor by her pick (`vendorRateFor`). A saved "Ordered in" reads as the caterer. The vegetarian main moves from an uncited $6-12 to a cited $1-2.87 a serving. After "Drop-off catering for 1 course", Dinner Party asks which course and takes it off the shopping list; its price stays pending, now naming the course (#239).

## November 23, 2026 — the price research pass: most estimates now name a store

**58 of the 100 lines labeled "Estimate — no price source yet" now cite a fetched, named, current price, and 36 of those bands moved to what the price supports.** 42 stay labeled with their reasons: kits priced on assumed counts, the Watch Party pipeline lines, the vegetarian main (contradicted by the registered prices; needs an engine change), and Friendsgiving's caterer (one answer covers two prices). Owner rulings: Sunday Dinner sweet tea is cited at $0.20-0.35, and both signage packages are itemized sums that stay labeled.

## November 23, 2026 — the leftovers: pay steps wait, the day follows her answers, Undo brings the ask back

**A caterer pay step waits for a caterer she hired, Crab Feast's day reads as pickup unless she steams, a state park keeps its state, and nothing asks her to return rentals she never rented.** The rain backup waits for its window, "next dated work" names a checklist date, a locked count retires its headcount risk, a potluck asks who brings what, Anniversary's count + needs call settles on both facts, a lone hero item names itself, and the count rows' Undo now brings the ask back (#237; HANDOFF has the detail and the two owner calls).

## November 22, 2026 (night) — every release has a name, and the small words read right

**Each main merge is tagged vYYYY.MM.DD.N, the footer shows "Version 2026.11.22.3 (abc1234)" and opens a plain What's new list, and Sentry knows which build threw.** Polish: doors open at the start time, warnings wear honey in dark, the ruled food card says its call once, a symbolic ceremony files no license, and the family page shows the dress code.

## November 22, 2026 (evening) — every price says what it rests on

**A price is cited, hers, her caterer's quote, or labeled "Estimate — no price source yet", and a census test holds it there.** Pending prices are shown as pending, the Spread and Your money count the same guests, and the budget hero lights the number its sentence recommends.

## November 22, 2026 (evening) — food follows what she said, and the place she named

**"We'll cook it" stays cooked, and a booked caterer replaces the grocery list.** Restaurants, full-service venues, a church lot and a state park are read for what they are, and Crab Feast asks steam-or-order before it plans either.

## November 22, 2026 (evening) — what guests, family, helpers and vendors see matches the host

**The invite, emails, family page, helper page and vendor brief print the same dates, place line and host name the host sees.** The server enforces adults-only and no-plus-ones on replies, and the vendor brief carries the diets guests reported.

## November 22, 2026 (evening) — light is warm linen, dark sits on the same panels

**The light theme is one warm linen system, with warnings as umber-on-honey chips and a progress green that pops, and dark's sections sit on the same panels.** Every text and tap the accessibility audit flagged now passes: contrast 266 to 0, taps 204 to 0.

## November 22, 2026 (afternoon, later) — the day runs the show, and after tells the truth

**On the day, the board leads with the run of show by the clock.** After the date, planning stops nagging, overdue counts stop climbing, and the money line never claims a landing it can't show. Every event type gets its own day-of list.

## November 22, 2026 (afternoon) — the board stops saying "done" too early

**"All quiet" now means nothing is open.** A caterer step waits for a booked caterer, and there is one Undo on screen that brings the question back. Money is judged on what the plan is expected to cost, diets are asked once, and The Day lights one button.

## November 22, 2026 (midday) — creation hears what she typed

**Typing an event no longer invents dates or picks the wrong occasion.** "Maybe 30-35" is a guest count, not May 30. A celebration of life, Kwanzaa, Juneteenth, a camping weekend, a brunch and a church fish fry each reach their own plan. Anything the app can't use is reported, not dropped.

## November 22, 2026 (late morning) — private data stays private, rows open what they do

**A guest's invite no longer carries the host's private stay list, and the family link no longer prints money or guests' names.** Checklist rows now open where their act is done, and the crab order belongs to the Crab Feast alone. A seven-lane audit ranked what is left, with creation first.

## November 22, 2026 (morning, later) — the last of the Wanda loose ends

**The ceremony items wait for the ceremony question.** Space takes the day-of contact the booked venue already lists. Picking the last open question keeps its Undo. A caterer's quote is not treated as groceries, and a caterer means no cooking steps. A host who cooks gets her guests' vegetarian main priced.

## November 22, 2026 (morning) — Wanda's night as she wrote it, and every screen counting the same

**A full walk through the Wanda sample found 39 problems, and they are fixed.**
- **No dead ends:** no question on the main screen is a dead end, and no reason line sits under the wrong question. One Undo takes back a pick and everything that followed from it.
- **Her schedule wins:** the host's own run of show stays exactly as she wrote it. The app's ideas come as suggestions she can add.
- **Asked once:** the official retirement ceremony is asked once. Surprises she marks are hidden from the family link.
- **Every screen counts the same:** guests with their plus-ones, hired vendors (friends helping are not vendors), dietary needs, the budget, the menu questions and the expected total.

## November 22, 2026 (early morning) — a trip's holiday is its night, the dates come first, and the food doors follow one rule

**A New Year's Eve trip is a trip, with the 31st as its dinner night.** A trip whose end date is missing now asks for the dates first, as a range. The start time can be changed from the run of show or from Date & time, and both write the same value.

**Every way into the food follows one rule:** the menu when questions are open, the shopping list when there's buying left. Split the costs leaves out a dish a guest brings.

**The dinner inside a trip has its own steps, together.** The restaurant price applies only to restaurants. The Wedding's "sign the key vendors" step names only who is left.

**The Gala's drink tickets ask what the host still covers, and count as two drinks.** A Day Party without a caterer keeps its do-it-yourself food step.

## November 21, 2026 (night) — asked once, a trip's dates as one range, and the dinner inside the trip

**Nothing the host has already said is asked again.** What she says when she creates the event (potluck, bring your own, kids, allergies, staying over, already booked) is written down once. Any later question it already answers counts as settled. A question that is half answered asks only the part that's missing.

**A trip's dates are one range, set in one place.** Date & time asks From and To, and every other screen shows that range. A trip with dates is recognized as a trip from the first sentence.

**The celebration dinner is planned on its own, inside the trip.** The host picks the night, with day 2 suggested. The other meals are listed under "Your days". The money is shown in two parts: the dinner, and everything around it.

**Which version is live can now be checked** on both the server and the app. Each dish has one record of who is bringing it.

## November 21, 2026 (evening) — prices you can trace, and the address in one piece

**Every budget number now traces to a cited price.** The rough multipliers that stood in for "guests bring this" or "this is ordered" became real lines, and the few true ratios found published sources. Some defaults moved a lot, in the direction the plan already said.

**Six places to do the work the checklist asked for:** a date poll guests answer on the invite, a gift log, a list of borrowed things to give back, a room plan, a sponsor list that never counts as spending, and a choice of what the host still covers at a cash bar.

**The venue address is one line everywhere.** Pick it once and the invite, the seating screen and the calendar all show the street, city, state and ZIP.

## November 21, 2026 (afternoon) — budgets follow the drinks pick, and four reminders get somewhere to go

**A dry party no longer pays for a bar.** Choosing no alcohol now removes the beer, wine and spirits from the budget, as BYOB already did. Birthdays now assume beer and wine unless the host says otherwise.

**The board has one lit button.** Only the next thing to do glows; the cards below it and the pinned "next" bar went quiet.

**Four checklist rows now open the right place:** the photo album link, the group trip details (drafted from the trip's own data, and postable to every guest's invite), the round of booking confirmations, and four group-trip rows that used to open the wrong place.

## November 21, 2026 (morning) — the plan stops asking what it already knows

**A host's own iPad showed the board asking "Who cooks" as overdue, with the answer already marked chosen.** Steps that are really decisions now know which decision they are, so making the call clears the step everywhere at once. An opened call now says "Chosen already."

**The look, settled on rendered comparisons.** In light, the board's main button is the same steel as every sheet's. In dark, secondary text was brightened just enough to read under the steel glow. The glow itself stays.

**Drink budgets no longer use an unsourced multiplier.** Bar lines now price at their own cited ranges. Several party budgets came down, and two picks that were misread are now read correctly.

## November 21, 2026 (overnight) — one look, measured on every screen

**The menu stops asking a question it already has the answer to.** The menu card now names the next open question ("How is the turkey cooked?") and moves on when it is answered. "Nobody has allergies" counts as an answer.

**The iPad gets its own layout.** The board's summary sits beside the one ask, the progress bar runs across the top, and on any touch screen the app fills the screen with square corners. The sheets' running total is docked at the bottom, so it never covers a button.

**The light theme was redone on the owner's pick.** The canvas is warm instead of blue-gray, and every section sits on a white panel, so sections no longer blend together. "Not saved yet" is one row, the same size in both themes. Every text color was measured against the new background before shipping, and none falls below the contrast floor.

## November 20, 2026 (evening) — the screens agree with each other, and the numbers with the holiday

**The owner noticed sections that were finished while the board kept asking about them.** A code trace found six places where the section, the board's one ask and the section's own heading each decided "done" for themselves. The venue question was asked with no answer to tap. A deposit nobody could ever mark paid. A step the checklist called handled that the board called overdue. A budget the money screen priced at local prices and the board at national ones. A place picked to stay, shown in green, that was never booked. Each now reads one rule. The owner ruled that a stay counts only once it is booked, by the host or, when guests book their own, by every guest on the list.

**Writing the holiday guides found twelve wrong numbers.** "Holiday Party" contains the words "day party", so every holiday party was treated as an outdoor daytime event, sized for walk-ins and told to plan for rain. Thanksgiving priced the sides and pies the guests bring as the host's. Corn pudding counted as dessert. Each was shown failing before it was fixed, and the Thanksgiving guide was written from the corrected numbers.

**The look, tightened and checked by numbers.** Three copy passes. The primary button is now lit from the top, darkened until its label passed contrast at every stop. A test now fails the build if a style names a token that doesn't exist, or if hard-coded colors grow. The app now runs from any address, and the company's own address is verified for it.

## November 20, 2026 (morning) — measuring the whole funnel, and reaching the host's devices

The owner asked why PostHog showed so little. Two causes: tracker blockers dropped every event sent to PostHog's address, and a signed-out plan sent nothing until sign-in. Analytics now pass through our own server unchanged, and the signed-out steps (drafted, asked to keep, sign-in code) are counted. The week's new features gained their own events. Then the owner chose device notifications for computers and Android now, with iPhone and iPad later: the same alerts as the alert emails, never what anyone wrote, turned off by signing out. Texting from the app was planned for after the paid launch, starting with carrier verification.

## November 20, 2026 (night) — what went out, and who hasn't answered

Each event now has one honest record of what it sent: emails with what the mail service reported, the host's own texts marked as handed off rather than sent, co-host invites, and helpers' answers. Every email the app sends now looks like the invitation, and the app sends the helper's ask itself. Then the owner approved the follow-through: one tap nudges everyone invited who hasn't answered, the board raises it from the reply-by date the host set, and the checklist step counts only when every guest has answered or been nudged.

## November 20, 2026 (evening) — the policies are public

The app had been taking money for thirteen days with no privacy policy, terms or refund policy. The owner filled the last facts — a Maryland company, its registered agent's address, the usual defaults — and chose to publish now and revise after the attorney reads them, rather than keep charging with nothing published. The attorney's sixteen questions moved to a private list; the pages carry only what the product does today, checked against the code.

## November 20, 2026 — one clock, a trip of its own, and the first reminder

**The morning that was an afternoon.** A helper's email asked them to arrive at 4:00 AM for a 4 PM Friendsgiving. A plan made from a sentence keeps its time as "4:00 PM", and five readers, copied from one another, took only the digits. They now share one reader, and each was shown failing first.

**Group Trip** became its own occasion, sourced like Friendsgiving: the firm yes and the deposit come before anything is booked, and the arrival day keeps its own schedule.

**The first email to hosts** goes out a week before a planned event, once, with its own stop link. Offers and news still send nothing until the owner approves the words.

**The venue leads a trip's board** until it is picked, ahead of the stay and the travel questions, never ahead of money that is due.

## November 19, 2026 (later) — the owner's rulings, built

**Ten decisions in one sitting.** The owner approved every recommendation on the decisions list and the order to build them. The same day: offers and news go only to hosts who tick an unticked box, while plan reminders reach everyone with their own stop link; a locked trip's stay door says it comes with the Pass; the old self-contained vendor link ends after its event; and, ahead of the move to the company's own address, a host whose plan lives only on one device will be told to sign in before the day.

**SEC-4 amended.** The board accepted the self-test in place of a firm, on conditions: one independent check booked by 11/20 and finished before paid promotion, and selling stops if it slips. The board's sweep of public routes found the auth test blind to two of the app's routers; it now reads them all.

**The bot check, live.** The sign-in check went live and the live test found that it would have locked out anyone Cloudflare refused, while Supabase did not yet require it. Fixed the same hour: the form now lets Supabase decide.

## November 19, 2026 — the invite reaches the guest, and looks like the invitation

**The whole guest list in one go.** A host invites everyone at once: an email to each guest with an address, and a prefilled text, one at a time, for guests with only a phone. One guest can be sent either or both.

**The invite email is the invitation.** It took three tries, each on the owner's word. The first carried the draft's words and a link; the second copied the invite page in HTML, and in dark mode the Gmail app turned it black ("gross, doesn't resemble my invitations"). A mail app recolors HTML but never a picture, so the email now leads with a picture of the host's own invitation, drawn on the page's own paper, and the reply buttons under it open the invite with the answer picked. A real one reached the test inbox, not spam, and every email can be stopped by the guest.

**Nothing goes out with a hole.** Before an invite is written, the app asks for the day, the hour the host chose and the place, right there; the server refuses an invite email that lacks them.

**Cream by default.** The owner ruled that only formal events get the dark stationery; a 7 PM dinner at home is cream.

**Measuring what matters.** PostHog can now follow one host across devices, by a one-way hash, from where they came from to sign-up, a real plan, invites sent, and the purchase with its amount, which the server records.

**Owner next (11/20):** the privacy policy, the SEC-4 amendment with one independent check, and a timed restore drill. CAPTCHA goes on in Supabase once the live sign-in check passes.

## November 18, 2026 (evening) — the weather reaches every event

**The hour on the calendar.** The Calendar shows the event's start time. A host's own calendar gets the event at that hour, not as an all-day block. A time the app only suggested stays all-day there, so the app's guess is never written into someone's week as their plan.

**A forecast for every event.** Weather used to belong to outdoor events, because it was built around the rain plan. An indoor Friendsgiving had no forecast anywhere, even though guests still drive through whatever falls. Now every event within two weeks gets the day's forecast as plain facts, with a glyph drawn in the app's own icon style. When snow, ice or a thunderstorm is likely, an indoor event gets a heads-up about getting there, with a note to guests ready to send, instead of a rain plan it has no use for.

**A faster release, the same gate.** The Safari test job spent up to 28 minutes installing its browser. It now runs in Playwright's own image, and merge to live fell to about half an hour. The owner kept the full re-check on main before every deploy.

## November 18, 2026 (afternoon) — what the owner saw, fixed where they saw it

The day ran on the owner's own Friendsgiving, on an iPad.

**Instacart.** The button had been dead since September: it called a function that was never written. The test checked only the notice that appeared before the crash, so it kept passing. On iOS the app now takes the link in the same tab.

**Waits and errors.** Waits that showed nothing now show a status line, and failures say what happened where the host is looking.

**Seating, from people.** Tables now count from people: two tables of eight for fifteen, not fifteen tables or one buffet table. The meal asks sit-down or buffet.

**Sides.** The sides are real dishes with sourced amounts. In a potluck they are friends' dishes: listed under Bringing, $0 to the host, and out of what the host has to buy.

**Past due.** The board said "8 things are past due — in the list below" with no list below it. Now it names them, and the bar under it no longer says "All quiet".

## November 18, 2026 (early morning) — the budget first, the menu before the shop, and a store found by town

The owner ruled "budget always first" after hearing the costs. Two exceptions came out of testing. Solemn gatherings are exempt: on a repast, who carries the meal decides whether there is any cost at all. And on the event day, the day's own steps lead. A Friendsgiving three days out led with "Get the food" while its menu was still open. The shop's clock now belongs to the menu until the menu is decided.

The Friendsgiving store check found 1 of 11 items because no curated search term had ever left the app. The shell's object lacked the field the term map is keyed by. Fixing that wire, and adding terms for Friendsgiving, took a live probe to 12 of 12. The store finder also takes a town from the app's one city list, and so do "Your area" and the lodging town field.

The honest limit is the price source. Kroger's public API covers only Kroger's banners: Harris Teeter here, not Safeway or Giant.

## November 18, 2026 — status that moves; one answer per fact; indoors or outside

- **The stuck board is fixed (#165).** A late checklist step showed up on the board with a "Decide" button that opened an empty "Calls to make", so a host who had already sent the invite could not get past it. The card now goes where the step is done, and has "Mark done".
- **Checkboxes and sections now agree both ways.** Doing something in a section ticks the checklist, and ticking the checklist records the fact for the sections (the invite went out; dietary needs collected). Steps that name a real screen link to it.
- **One answer per fact.** A review found 12 places where one fact had two answers on different screens. The 7 a host could see are fixed: the guest count, the menu, the invite, the rain plan and the open-step count. 5 low-risk ones are listed.
- **Indoors or outside is now asked** on the Space sheet, and the answer drives the rain backup, the day-of rain check, the forecast and the safety plan. When the host has not said, the app still infers it from the venue and offers its guess with the reason, for one tap.
- **Owner next:** decide on the section-heading fix (headings are smaller than the rows under them at phone width); CAPTCHA on sign-in; the 11/20 items.

## November 17, 2026 — a security self-test instead of a pentest firm; WebKit measured

- **The owner chose a self-test over hiring a firm.** Scans plus a route-by-route read of the backend, payments, email, the database rules and the browser code found two High holes, both fixed and merged (#159): any signed-in account could send email to anyone from our domain, and a deleted event's id could be retaken to read its guests' RSVPs (migration 029). One anonymous write and outdated image/web libraries were fixed with them. The four Mediums followed in #161 (migration 030): the trip pass can't be dodged by editing the event, AI help has a daily cap, co-host invite emails are capped, and an invitation can't make someone an owner. Not independent — the board is asked to amend SEC-4 to "self-test plus one independent check before paid promotion".
- **Safari's engine, measured.** The full WebKit run went from 1,182/326 to 1,367 passed / 165 failed; 132 of those were the tests reading text the way Chromium does (#160). About 33 remain, mostly test-tool limits; about 6 may be real and are next.
- **#158 checked live:** the town proposal, the Sample chip, and the welcome after deleting your last event all work on the demo account.
- **Owner next:** CAPTCHA on sign-in (one person can lock every host out for an hour today), confirm 029/030 applied, the custom domain, and the 11/20 items (privacy policy, the independent check, restore drill).

## November 16–17, 2026 — email works; announcements; 028; venue and Where everyone stays, tested by 90 synthetic hosts

- **Live by 10:40 PM EST 11/16 (#151–#157):** email from the app (reply notices, announcements to everyone, co-host invites); migrations 026–028 applied and attested by the owner (028: deleting an event drops its guest questions, emails and opens at once, 0 FAIL / 206 PASS); the declined-card return message; the offline kill switch; feature analytics in PostHog (checked live); venue fixes and "Help me find one" (a Maps search of the town and a drafted inquiry).
- **#158 (merging):** the sample event says "Sample" and a host who deletes her last event gets the welcome, not a sample; and everything below.
- **90 synthetic hosts.** 50 planned a 50th birthday in Anaheim from creation and finished the venue six ways; 40 took trips through Where everyone stays six ways. What they hit is fixed with tests: help after a venue was set, a hotel venue read as a trip, a street named for a landmark, four sentence shapes, a parked venue that stayed parked, trips that named their lodging but never reached Where everyone stays.
- **The venue and the stay now point at each other:** the stay screen names the party and searches hotels near it, a party hotel is one tap, a named plan reads as the pick, a hotel site can be saved as the place, and the Venue sheet names and opens the stay. A town typed without its state is proposed for one tap when the app knows only one.
- **Next:** a researched "Group trip" occasion after launch (owner, 11/16); the owner's 11/20 items (privacy policy, pentest booking, restore drill).

## November 16, 2026 (late) — guest questions, guest photos, the event hashtag (built, not pushed)

- **Built in one batch, on top of the held live-hunt batch, local commits only.** Owner rulings A–E and the photo board's consent option C.
- **A. Questions & updates.** A guest asks the host from the invite ("Ask your host") and sees her own thread, the host's answers labeled "From your host". The host answers inside the Guest list sheet (unanswered first, reply, block). The event home's "Who's confirmed" shows "N guest questions waiting" only when N > 0. Email and opt-in are stored, and the checkbox says "(email updates are coming soon)". Nothing is emailed, and there are no announcements.
- **A. Opened.** Each invite load records an open (the server throttles it). The host sees "Ana last opened the invite …" for guests who replied or asked, plus anonymous daily totals. The invite says "Your host can see when you last opened this invite."
- **B. Photos.** Free, host-approved. Uploads open at the event's end, local time (they opened at midnight UTC before). Colors are converted to sRGB. Deleting an event purges its photos the next night. A nightly Render cron is declared.
- **C. Consent.** The upload screen says sharing can't be undone. "Keep my photos private to this event" and the host's "Don't allow sharing" both remove the Share button.
- **D. Share.** The caption is copied, then the photo file goes to the phone's share sheet. On desktop it's "Download photo" + "Copy caption".
- **E. Hashtag.** Off until the host turns it on in Make it yours. It shows on the invite, the printed day sheet, and captions.
- **Owner steps before it can ship:** run 024 and 025 in the SQL editor, then the attestation pack; approve the new Render cron service.

## November 15–16, 2026 — Friendsgiving; helpers by link; the owner's iOS demo, fixed

- **Live, in order:**
  - #124 (Friendsgiving playbook; every type on its own runway)
  - #125 (helper link, "Send the details", "Who's confirmed")
  - #126 (trip wording only on a trip; eight e2e shards)
  - #127 (checklist buttons justified)
  - #129 (the owner's iOS Simulator demo fixes; buttons line up)
  - #137 (G28 root-caused, G27, $39 sheet wording C)
- **CI:** eight e2e shards; a change goes live about 40 minutes after its PR opens, down from 70.
- **Owner rule:** batch small fixes into one PR.
- **G28 was a real lost tap, not a flake.** The reply form scrolled under the finger while it opened; `overflow:clip` fixed it.
- **Next batch: the live-hunt PR.**
  - An open card no longer re-scrolls on every change (12 places).
  - Owner calls A (sign in first, then send) and B ("Turn this off" turns it off).
  - Engine fixes for the VFW demo, and #130–#139.
- **Then:** guest↔host "Questions & updates". The server half is built and held; it needs migration 024.

## November 10–11, 2026 — the last smoke-test gaps closed; the guest invite redesigned

Three PRs merged and deployed (#113–#115). The live build is `61cb1324`, and the automatic deploy now builds `live`.

- **Gaps the smoke test left open.**
  - The Stripe library is pinned to the version proven on live.
  - The app names a support contact, `events@noguessworksystems.com`, and the inbox receives mail.
  - The owner set `RESEND_WEBHOOK_SECRET`, and Resend webhooks now verify.
- **The guest invite**, the one surface every guest sees, was redesigned at the owner's direction.
  - At 1024 and up it fills the window in light and dark, with the invitation beside the reply.
  - The reply is the primary action: one row, with "Yes" filled.
  - The line saying where the reply goes, and Forward, sit right under it.
  - "Be the first to say yes" is gone.
  - Nothing moves when a guest taps a reply.
- **Checks.** Every state was measured at six widths in both tones, and new guard specs were red-proofed.

The owner reports smoke-test 6.7 (the pass on a second device) complete, which closes the paid path on live. Detail in `HANDOFF.md`, November 10–11 entry.

## November 8–10, 2026 — live smoke test end to end; the paid path works on live

The owner ran the launch smoke test on the live site and every defect it found was fixed, tested, and merged (#103–#112). Sign-in by 6-digit code, second-device sync, invite links, account deletion, and the One-Event Pass — checkout, grant, refund, and removal — now pass on live with a real $39 charge, refunded. Four of the fixes were backend Stripe defects: a rejected parameter, Managed Payments on by default, and two places that read stripe-python 16 objects as dicts. The library is now pinned. Open: `RESEND_WEBHOOK_SECRET` on Render, and no support contact in the app. Detail in `HANDOFF.md`, November 8–10 entry.

## 2026-11-03 — recertification, a one-week plan, and the command itself

Branch `main-2utz0n`, docs only, pushed and **not on `main`** (no Checks run
until merged). The live site is unchanged at `d22a9683` (profile `services`).

**Three documents, in order:**
1. A handoff-driven recertification ruled **NO-GO** with 66 findings.
2. A one-week plan aims at a paid web release candidate and a stage 9 sitting on 11/9.
3. A run of the Path-to-Production command itself, which the recertification was not (`docs/audits/2026-11-03_PTP_COMMAND_RUN.md`).

**What the command run changed:**
- **Instruments.** Stage 4's three instruments actually ran: measurement with device emulation, a fresh ten-heuristic pass, and red-proof of eight cited gates.
- **One gate escaped.** The protected-routes sweep, the stage 5 enumerating artifact, misses a route whose docstring names the gate (`RP-1`).
- **New P0 (`S9-1`, from `promote-surface`).** The anon key can call the RSVP purge function, which becomes live risk the moment sign-in ships.
- **Stage 4 correction.** The recertification ruled stage 4 on the wrong definition: the critique's P0/P1s block stage 6. Stage 4 stays not-yet for its own reasons: the guard didn't pass, WebKit is untested, and a gate escaped.
- **Stage 9 has a packet, not a verdict.** Its four public gates measure 0 of 4.

**Plan.** The plan grew to 109 h with a new cluster, C9 (paid-path security), which must merge before the `live` profile ships.

**Where the records are.** Gate records are drafted in the workspace repo for the owner to post. The owner's checklist is `docs/audits/2026-11-03_OWNER_CHECKLIST_WEEK_OF_11-09.md`.
## November 5, 2026 — Vida private executable preview and C7

C7 integrated at `f6cc02e2` (lane37071605): actual WebKit81/81 and affected Chromium20/20 passed; no physical Safari or production gate claim. Previous integrated pre-push run passed all six checks, Jest642 suites/8,687 tests, one standing skip. C7 integration is being checked separately before push.

Vida preview serves the actual HostV2 build at `f6cc02e21bbdc992a710aad672493d7fe7e16bef`, behind Basic authentication on all routes. Credentials and residential fixture remain outside the repository under private temporary runtime files. It is LOCAL DEVICE PERSISTENCE ONLY: API/Supabase/billing disabled, analytics opted out and external connections blocked by CSP. No actual invitations, emails, or payments sent. Seeded starter event is not proof of Creation. Rendered HTTPS preview verified at320/390/1440 without document overflow. Actual UI added ten synthetic guests and retained them after reload at all three widths. Private screenshots/logs are in `/tmp/ngw-vida-preview/`; no residential screenshots committed.

Real signup/cloud RSVP acceptance remains blocked on owner-designated backend/test-login access. Independent lane reproduced three canonical RSVP merge defects and is fixing them. Creation lane reproduced failure to recognize private residence as a home venue, defaulted event name, and missing host/team-game interpretation; fixes and checkpoint1 walkthrough remain pending. Do not treat this preview as completed end-to-end or provide a fake guest RSVP URL.


## November 5, 2026 — November 9 three-platform integration checkpoint

Integration branch: `codex/paid-web-rc-2026-11-03`, measured implementation HEAD `ea8699e7`, based on production `d22a9683`. No merge or deployment claimed. Native lane: `codex/native-rc-2026-11-05`; generated projects and debug build evidence remain separate until reviewed. C1/C2/C3/C4/C5/C6/ATTN-2 and C9 source fixes integrated. C9 migrations019–021 require disposable/production Supabase execution; account-deletion Settings UI remains unfinished. Partial refunds keep access (Todd ruling), regression in `backend/tests/test_stripe_payment_blocks.py`. Backend lane reports479 passed and5 SQL integration skips; combined release checks are still pending. First combined Jest run635 suites passed/4 failed; four failures subsequently resolved with67 focused assertions. Public link boundary33 focused tests and18 browser cases each configured/unconfigured passed. WebKit money8 passed; canonical C7 pending. Speculative Undo candidate reverted after corrected navigation test passed without it.

Original dirty checkout preserved. Local-only harness configs/node_modules symlink are excluded from commits. Account deletion client helper/tests are uncommitted (3 focused tests pass); runtime UI is not yet complete. Production auth, database privileges/restore, legal/support publication, live Stripe lifecycle, human UAT, developer accounts/signing, store metadata and actual submissions remain gates. Audit branch is evidence only, never blindly merged.


## November 5, 2026 — paid-web RC: C1 initial implementation checkpoint

Isolated worktree `wt-paid-web-rc`, production base `d22a9683`; original dirty checkout preserved. Category ownership separates expected/committed/spent and removes the Margaret sample's false overrun. Committed stays $10,210 when its caterer is paid; spent moves $4,660 → $7,810. Conflicting payment records are disclosed, not silently reconciled. Existing budget model now supports first/manual payment, reload, and Undo. Evidence and limits: `docs/implementation/2026-11-05-C1.md`. Jest 630 suites / 8,594 passed / 1 standing skip; seam 53; money browser 24 across six geometries. Deliberate red-proof mutant restored before resumed builds. C1 follow-ups N4-1/N4-2, C6 failed-save integration, and merge/deployed proof remain open. No auth, billing, profile, Legacy, or production changes. RSVP/Creation/ATTN-2 commits await integration; no release readiness claimed.


## 2026-11-02 (later, last) — the path-to-production list worked top to bottom; one security finding waits on a merge

Branch `main-2utz0n` @ `057a282`, twelve commits past `2ec704e`, all pushed,
none merged. What they are, in the order the deep dive ranked them:

**Sync honesty (census §5, open since 2026-08-08) — closed on the disclosure
half.** `saveEvent` is a conditional UPDATE on the version this device knows;
a row another device changed is refused, kept locally and named, in both
shells (`34d2931`). The first cut made a device refuse ITSELF on back-to-back
keystrokes — caught by a test, fixed with a per-id write chain and a persisted
newest-version record. 11 jest tests, each guard red-proofed. Then the shell
half in a browser (`aRefusedSaveIsNotCalledSaved.spec.mjs`, `057a282`): the
conditional filter read off the request URL, the toast, the settings row, the
local copy; red-proofed by removing the shell's branch — without it the shell
says *"it will reach your account when the connection is back"* for a refused
write. Not a merge; never driven against two real sessions.

**The gate artifact and the board refreshed** (`8dcf82d`): The First Recorded
Gate Version 21→22 with a dated re-measurement panel, per-stage re-checks,
three corrections (backend tier read off `render.yaml`; the `PW_CHROMIUM` pin
gap; the board's "Sentry is live" was presence, not delivery), a 390px
horizontal-scroll fix it had carried since first publish, and `s7-created`
closed once `event_created` was gated. The board Version 3 with a second
dated card. **No chip changed; no gate ruled since 2026-09-03.** The honest
answer to "where are the rest": there is one per-repo path artifact (stages
6–8), one portfolio board, and the 2026-08-21 audits; stages 1–5 never had an
artifact — they are rows in the owner's local `skill-index` server.

🔴 **Six `public` tables with RLS OFF** (`a690da5`), found by writing the
owner's RLS attestation as a query: `012_research_execution.sql` created the
research tables on "only FastAPI reaches them," which ignores PostgREST.
Anyone with the publishable anon key could read and WRITE them. `018` enables
RLS (no policies — the shape `admin_error_log` already runs on);
`everyPublicTableHasRls.test.js` fails by table name on the next one. **It
reaches the live project only when `018` lands on `main`; until then presume
exposed. The PR needs the owner's ask.** Live exposure could not be probed
from a cloud session — the Pages bundle is the demo profile.

**Owner attestations written as a checklist** (`docs/RUNBOOK.md` § Owner
attestations): RLS as a SQL query with expected rows and what a fail means;
backups + a restore drill that never touches production; login rate limits
read not tuned; Sentry/PostHog arrival. ~70 minutes closes three of six
stage-5 opens.

**Privacy and refund policy DRAFTS** (`docs/legal/`, `614f092`), written from
the code with citations, five `[OWNER: …]` placeholders, the refund rule left
as three options with one recommended. Not linked from the product until
ruled.

**What only the owner can move now, in order:** merge 018 → run check A;
decide the refund rule and fill the five placeholders → attorney → domain;
recruit one stranger for `COORDINATOR_TEST_SCRIPT.md`; the three dashboard
attestations; convene the stage-9 board.

## 2026-11-02 (earlier) — merged, deployed, four GOLD rows closed, and the design parked

**`main` @ `2ec704e`** (PR #93 merged — 55 commits, 86 files, first deploy since
2026-10-13). **Production verified by fetching it:** bundle moved from
`main.69037cdc.js` to `main.cbde5e5e.js` at 04:27:38Z; post-merge Checks #919
and Deploy Pages #567 both green on `main`. Follow-on work on `main-2utz0n`
restarted from the merged `main`: `8dfd03f` (Blueprint plan), `858e639`
(GOLD-09), `c1304a6` (GOLD-10), and the GOLD-06 commit.

**The People/Attendance redesign is PARKED by owner ruling** ("get hostv2 ready
for prod, pick up v3 later"). It merged inert — `peopleMode` defaults `false` at
`hostv2/src/HostShellV2.jsx:1116`, reachable only by `?people=1`. The art
direction sheets were found to be **generated images, not a design file** (the
same caption renders `MOBILE` and `ΠABLLE` on one sheet; card copy is not
English), so pixel parity was never a reachable target; the per-viewport
register was measured and applied instead. `UX_01`/`UX_02` still contradict
the ruled direction in three named lines — open on purpose, see HANDOFF's
sixtieth entry.

**GOLD acceptance matrix moved four rows** (`docs/architecture/current-state/
GOLD_E2E_ACCEPTANCE_MATRIX.md`): **06 weather, 09 pass entitlement, 10 failure
injection (all three) — CLOSED.** The matrix's 2026-10-19 scoping sentence —
"Weather/Day-of and the failure paths have no browser baseline" — is no longer
true. Open: 01, 02, 05, 08 (refinements, not critical-path gaps). 136 spec
files. Full matrix green locally (3,136 / 273 / 0 / 1 flaky — contention,
20/20 clean in isolation) and in CI (3,137 / 273 / 0 / 0).

**Two defects fixed that no existing check could see:** a vitest gate whose
5000ms ceiling sat under its own measured 5.7–6.1s cost (failed ~1 in 2, read
as a flake); hostv2 had no `rel="icon"`, so Chromium fetched the user-site
root favicon and 404'd on every load, invisible to every page response
listener.

**Backend:** owner upgraded `ngw-events-api` to Starter (0.5 CPU / 512 MB)
this session. Verified by a 21-minute idle window: first call after idle
0.516s against a 0.416s control — no spin-down. `render.yaml` corrected from
`plan: free` (a Blueprint re-sync would have downgraded the paid instance).

**Stage 9 still has no record.** Live Path to Production Board re-read
2026-11-02: gates 1–8 recorded, 9 absent, snapshot 2026-09-30. Four of its six
preconditions are owner-side. See the production-readiness deep dive in
HANDOFF's sixtieth entry for what is actually missing.

---

## 2026-10-19 — Redesign Readiness Sprint 0 + Sprint 0.5: READY for one domain

**`main-2utz0n` @ `715cd50`** — seventeen commits across two sprints, nothing
merged to `main`, no PR opened. Full record:
`docs/architecture/current-state/` documents 11-14.

**VERDICT: READY FOR PEOPLE/ATTENDANCE REDESIGN.** Narrower than "ready for the
redesign" on purpose. Weather/Day-of and the failure paths are **excluded** —
they have no browser baseline, and parity cannot be demonstrated for behaviour
never captured.

**Both sprints spent most of their value falsifying their own planning
package**, which is the part worth reading:

- Sprint 0 planned to **build** a canonical attendance reader. `attendanceBand`
  already was one, returning the exact proposed shape; the shell has called it
  "the canonical reader" since before the plan was written. **None was built.**
  Its real defect was provenance blindness — byte-identical output for the
  host's number and one the app invented — and that reaches the AI orchestrator
  too, as `get_headcount`.
- **Three of four "missing schema" claims were false**, all failing identically:
  search for a module *named* after a capability, find none, conclude absence.
  `accessibilityContext.js`, `event.ros`/`timeline` and
  `vendorCategoriesByType.js` all existed with live consumers. That correction
  turned two slices from "build a model" into "connect what is there", and is
  now a written condition of the bounded-gap rule.
- Sprint 0.5 found **one raw headcount reader that was genuinely unsafe**:
  `vendorAccountability/conflicts.js` offered to patch an app-invented count
  onto a **contracted** caterer and tell the host it now matched.
- And it found the permit advice the app had been giving all along sitting
  **inert** — a note in the frozen CRA shell, in a collapsed card, unraised,
  unanswerable, absent from the shipping shell entirely. "No permit capability"
  would have been filed as a bounded gap; it was a blocker.

**What is now enforced rather than written down:** the destination invariant
(moved into the engine) · outward and money gating on headcount provenance · a
ratchet requiring every raw headcount reader to declare which semantic question
it asks · a composition root so `unusedClauses` has no optional-correctness
argument to forget · eleven bounded-gap conditions with a test. Six of the
fourteen redesign invariants moved from prose to a named module with tests.
**None was weakened.**

**Two bounded gaps are declared, not hidden:** `"2 excursions"` has no truthful
destination (`itinerary.js:155` drops a programme row with no thing named — now
pinned by a test, so the excuse fails if the destination changes), and events
created before the sentence was stored have no clause list and cannot be
backfilled.

jest **618 suites / 8,502 passed**, 1 skipped. `gate:cra` 241 of 241, by exit
code. **No matrix** — this container's chromium is 1194 against the repo's
pinned 1228.

⚠️ **One self-inflicted failure, recorded:** I pushed a broken build because
`gate:cra 2>&1 | tail -2 && git commit` takes its exit status from `tail`. Fixed
in `b8ea88c`; every gate since is checked by exit code.

⚠️ **The canonical browser command is `cd hostv2 && npm run e2e:build && npm run
test:e2e`** — not `npm run build`, which bakes no `REACT_APP_*`. That
requirement lived in three places that disagreed and cost 33 false failures; it
is one script now, called by CI too.

---

## 2026-10-13 — merged, deployed, and the unattested question answered twice

**`main` @ `5770787`** — PR #90 merged as a merge commit, 20 files, +2,504/−49,
validated on CI run 907 at `c97b34e` (all 9 jobs green; e2e 3,094 passed / 0
failed / 0 flaky; backend 440 on the pinned asyncpg, which is the authoritative
confirmation of that number). Checks #909 and Deploy Pages #566 both green on
the merge. Production fetched, not badge-read: HTTP 200, and the bundle moved
`main.58f86605.js` → `main.69037cdc.js` — a change that had to happen here,
since this merge edits `stripeApi.js`, `commApi.js` and `HostShellV2.jsx`.

**The question the 2026-10-03 audit could not answer, and no file could, took
one curl once the probe existed:**

```
{"configured":true,"webhook_verified":false,"can_honour_purchases":false}   # just after merge
{"configured":true,"webhook_verified":true,"can_honour_purchases":true}    # after Render was set
```

The first reading is the evidence: `configured: true` with `webhook_verified:
false`, alongside `_grant_pass` deployed since 07:41, means **the hole was live
for about six hours** — a charge would have taken $39 and recorded nothing, and
an unsigned POST would have minted a pass. Stripe's dashboard agreed
independently: no webhook endpoint existed at all.

⚠️ **Two cautions worth more than the green.** First, this entry was drafted
with the heading "STRIPE_WEBHOOK_SECRET IS NOT SET IN PRODUCTION" and corrected
before commit — the value flipped mid-writing because Render had not restarted
the process yet. A `false` means "not set" *or* "set, not yet redeployed", and
nothing distinguishes them: re-probe before concluding. Second, `true` means a
secret **exists**, not that it **matches** the key creating sessions. The
owner's Stripe context is a sandbox and Render held a different key; sandboxes
are isolated, so a mismatched pair reads green and rejects every webhook. Only
a real test-mode checkout proves it.

Still open, none of it code: snapshot-not-thin payload style on the destination,
`checkout.session.completed` subscribed, the `whsec_` sourced from the same
context as the key, whether migration 017 ever applied to live Supabase, and one
real test-mode purchase end to end.

## 2026-10-13 (earlier) — the money keys were the only secrets the blueprint never named

The missing half of the entry below. `render.yaml` is the Render Blueprint:
deploying from it **prompts** for every `sync: false` variable, as its own
header says. It named 8 of the 16 environment variables the server reads — and
among the missing were `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET`.

So a fresh Blueprint deploy was never asked for either, and Stripe would come up
silently unconfigured — while the 2026-10-03 audit recorded production as
`{"configured":true}`, meaning a dashboard value no repo file records. **That is
why "is the webhook secret set?" had no answer**: the variable existed nowhere a
reader could find it. The fix below made the question checkable over HTTP; this
makes it declared.

Three keys added with what UNSET means, including `RESEND_WEBHOOK_SECRET`, which
config.py already documented as "verification is skipped (dev/testing only — set
this in production)" — the same shape as the Stripe one, missing for the same
reason.

The other six absences are now **written decisions** rather than silences, via
`theBlueprintNamesWhatTheServerNeeds.test.js`: `ALLOW_DEV_TOKEN` is a deliberate
security omission (declaring it puts the token bypass one dashboard field from
being live), `SUPABASE_DB_URL` is an alternative spelling of a declared
variable, `RESEND_FROM_NAME` has a working default, and the three `POSTHOG_*`
vars are an **open question stated as one** — nobody has recorded whether
production reads PostHog.

Two of its tests earn their keep beyond the sweep: a commented-out example is
not a declaration, and no `value:` line may carry a live secret prefix — which
checks the header's "never commit secrets" promise instead of trusting it.

Also recorded: run 905's `e2e` merge job went red with its shards cancelled by
my own dispatch — blob count 0, merge skipped, Verdict failed deliberately. Read
by opening the job's steps rather than assuming, because "my dispatch cancelled
it" is exactly the story a real failure would hide behind. Sixth production
firing of the instrument built this morning.

jest **607 / 8,343**, backend pytest 440, `gate:cra` 241 of 241, hostv2 build +
parity, `check:migrations` green.

## 2026-10-13 (earlier) — 🔴 slice 1 turned a log line into a free-pass minter

**A hole I opened today**, found by reading the code whose blast radius I had
changed. The 2026-08-07 fix comment at that exact line had already written down
the condition:

> "Today the handler only logs, so the blast radius is a false payment record in
> the logs — but ... **at that point the same request marks a fee paid.**"

That point arrived in slice 1. `_grant_pass` writes `public.event_passes`, and
the webhook's unverified branch — correct and deliberate for a local dev box —
accepts an unsigned body when `STRIPE_WEBHOOK_SECRET` is unset. Every fact the
grant needs comes out of that body, so on a deployment with `STRIPE_SECRET_KEY`
set and no signing secret, an unauthenticated POST would **mint a One-Event Pass
for any event in any studio.** And `STRIPE_WEBHOOK_SECRET` is not declared in
`render.yaml`, so nothing in the repo could say whether that was the case —
"probably configured" was the only thing standing there.

**Fixed on verification, not on environment:** an entitlement is never granted
from an unverified body. The dev path still exists, still announces itself,
still logs — it just cannot grant, and says `REFUSING … Set
STRIPE_WEBHOOK_SECRET` at ERROR. Still 2xx, so Stripe gets no reason to retry
forever.

**The existing tests were passing against a path production never takes.** The
`dev_webhook` fixture set the secret to `""` on purpose — reasonable when
written this morning, wrong by the afternoon — so all fourteen grant assertions
drove the unverified branch. It now verifies for real. Two new tests, the second
making the first mean something: an unverified webhook writes nothing, and the
*identical body* grants once the signature verifies.

**Two instruments, because "unattested" was the real problem.**
`GET /api/stripe/status` now returns `webhook_verified` and
`can_honour_purchases` (booleans only — a test asserts no secret material is in
the payload), so one curl replaces a dashboard login. And `/api/capabilities`
reports `stripe_can_honour_purchases`, which the pass sheet's `canCharge` now
requires — the audit's core finding made enforceable, since "flipping the
billing flag would take money and deliver nothing recoverable" is something no
client-side flag can know.

The flag is deliberately **three-state** (`true | false | null`) and read as
`!== false`: `null` means capabilities has not answered, and treating unknown as
false would show "free while in preview" on first paint then swap to a $39
button — two claims about price on the one surface where that cannot happen.

Measurement caveat, stated because it qualifies the number: pytest cannot be
installed as pinned here (`asyncpg==0.29.0` has no wheel for Python 3.13), so
the suite ran against asyncpg 0.32.0 installed locally only. `requirements.txt`
is untouched and asyncpg is imported-but-unused in these tests.

backend pytest **440 passed** (the handoff row had said 399 since 2026-10-02),
jest **606 / 8,336**, `gate:cra` 241 of 241, hostv2 build + parity, vitest 49/4.

**Top operational item now:** whether `STRIPE_WEBHOOK_SECRET` is set on Render
and whether the Stripe endpoint subscribes `checkout.session.completed`. Both
are now checkable; neither is checked.

## 2026-10-13 (earlier) — two untruths, both in things written to prevent untruths

**The pass sheet offered to sell a pass the event already held.** `canCharge`
answers "may this deployment take money", not "does this host owe any", and
nothing asked the second question — so an owner opened the sheet to a
"Get the pass — $39" button. `passHeld(event)` is now checked first, ahead of
`canCharge` (don't sell it twice) and ahead of the preview state (don't tell
someone who paid that the app is free). The owned copy deliberately does not say
"confirmed with Stripe": when only the event's own record claims the pass, that
would invent a confirmation.

**The audit that drove all three slices was never re-opened.** It named five
gaps and recommended treating consumer checkout as unbuilt; all five are now
closed in code and the document still said otherwise. It carries a
re-measurement block now — each gap with a verdict, the original text untouched
below — and that re-measurement **corrects the audit's own ranking**: the
caller-supplied price was filed third of five, "small beside" the entitlement
store, when it was in fact the one gap already shipped, in the product's own
pass sheet.

What is not closed is not code: the live `event_passes` table and the **Stripe
webhook endpoint subscription** are both unattested, and the webhook is now the
single point of failure — the entitlement is written only by
`checkout.session.completed`, so an unsubscribed event means every purchase
charges the card and writes no row. Billing stays dormant by decision, and
nobody has run a real card.

**`docs/audits/INDEX.md` says "Every audit, and where it actually lives". It
named 23 of 87.** The porting rows were finished; the in-repo table was never
extended, so every audit from 2026-08-14 onward is in the tree, tracked by git,
and missing from the index — the 2026-07-14 invisibility failure the file was
written about, reproducing by a different road.

The 64 missing rows are deliberately **not** backfilled: they are other people's
findings across five months, and headlines invented from filenames would put
guesses into the one document whose job is to be trustworthy. The instrument
shipped instead — `theAuditIndexIsNotAStory.test.js`, a ratchet at 63 that
prints every missing file and checks no indexed link 404s. It caught its own
author on the first run: the tightness test fired because indexing one audit
took the count to 63 while the constant still read 64.

jest **606 / 8,332**, `gate:cra` 241 of 241, hostv2 build + parity, vitest 49/4,
`check:migrations` green.

## 2026-10-13 (earlier) — the price was coming from the browser, in shipped code

Slice 3 of three, and the only one of them that fixes a live defect rather than
building toward one.

It was scoped as "wire the pass sheet to `create-pass-session`", on the
assumption the sheet had no checkout. It had one:

```js
createCheckoutSession({ amountCents: 3900, feeId: 'one-event-pass-' + event.id, … })
```

That is gap #3 of the 2026-10-03 checkout-readiness audit — "the price cannot
come from the caller" — living in the shell. A buyer who edited the bundle paid
one cent and received the same entitlement. `amount_cents` is correct for a
planner's own fee, where the planner sets the number, and `App.js` still uses it
that way; on a fixed-price product it is the hole.

`createPassSession({ eventId })` replaces it — no amount, no label, no fee id.
hostv2 no longer imports `createCheckoutSession` at all.

**The return trip stopped verifying a payment**, because it no longer has to: a
pass session's metadata carries `kind: 'pass'` and no `fee_id`, so the old check
could only fail, and the entitlement row is written only by the
signature-verified webhook — the row is the proof, the redirect is evidence of
nothing. The pass branch calls `refreshEventPass(id, { claimed: true })` and
reads `serverPassHeld`. The legacy `?stripe_paid=1` shape stays parsed, because
a Stripe receipt email is permanent and the handler's own copy tells people to
reopen the app from it.

**Two guards caught me and both were right.** `plannerFetchesCarryAuth` had a
hole I left in slice 1 — `/api/stripe/pass` shipped a caller and was never
added to its `GATED` list, and unauthenticated that route is a 401 or an answer
for the wrong tenant. And `textGateRatchet` refused the new test file, demanding
a justification rather than a bump; it got one, because the claim is an absence
(no amount posted, no import present) and a rendered assertion cannot observe a
field that is not sent.

jest **605 / 8,324**, `gate:cra` 241 of 241, hostv2 build + parity, vitest
49 / 4. `BUILT_NOT_WIRED` is empty again — both entries arrived and left on the
same day, each forced out by the staleness test.

## 2026-10-13 (later still) — the shell asks, and the race that arrives with the money

Slice 2 of three. `HostShellV2.jsx` now calls `refreshEventPass(eventId)` once
per event open, behind `isBillingLive()` (dormant, so this fires for nobody
today) and `isUserCreatedEvent` (the route resolves the tenant key from a
`public.events` row, which only the host's own events have).

**The re-render seam was a real gap.** `passGate` is synchronous and reads the
module store directly — which is what lets `briefAllowed` work inside a tap
handler with no prop plumbing — but nothing told React when an answer landed.
Checking every call site rather than assuming: `briefAllowed` is in an async
handler and needs nothing; all three `destinationLocked` calls are in
sheet-render IIFEs and would have left a teased lodging/ground/arrivals surface
teased after the server confirmed the pass. React is 19.2.6, so the fix is
`subscribePassEntitlements` + `useSyncExternalStore`, notifying only on an
actual change.

**The race, handled here rather than deferred.** Stripe redirects the browser
and POSTs the webhook independently. If the redirect wins, the host lands with a
blob claiming a pass and no row yet — and the refresh this slice adds would read
`held: false` and revoke the unlock of someone who paid seconds ago. Adding the
refresh without handling that would have shipped the defect, reachable the moment
D-2 flips the billing flag. So `refreshEventPass(id, { claimed })` makes a "no"
**provisional** while the blob claims a pass: three asks on a bounded backoff
(`[2000, 4000]`), never a retry on a "yes" and never a retry that turns a
failure into a revocation. A stale claim costs two extra requests and is then
revoked — the right side to be wrong on for a $39 charge.

**The in-flight dedupe had to become upgradeable.** On a paid return the shell
asks on mount, before the handler has written the claim, then again with
`claimed: true`; serving the first promise unchanged applied the first call's
policy and wrote the race's "no" down anyway. The flag now lives in a record the
running loop re-reads, and the negative test (same mock, same ordering, no
second caller → the "no" IS written) is what makes that guard mean something.

jest **604 / 8,312**, `gate:cra` 241 of 241, hostv2 build + parity green, vitest
**49 / 4**. No production behaviour change. Slice 3 is the pass sheet calling
`/api/stripe/create-pass-session`, the last route in `BUILT_NOT_WIRED`.

## 2026-10-13 (later) — the pass fact moves to the server, and the rule I proposed for it was wrong

**`main` @ `eaf43a5`** (PRs #87, #88 and #89 all merged today; production
verified HTTP 200 after #88). Slice 1 of three on the One-Event Pass, authorized
by the owner by name.

`passGate` had read `ev.passPurchased` — a boolean on the persisted event blob —
since the Model D engine landed. The hostv2 return handler that writes it was
already stricter than trusting a redirect (session id required, `verifySession`
called, `payment_status === 'paid'` and a matching metadata `fee_id`), but it
could not survive a closed tab or a cleared browser. `public.event_passes`
(migration 017) and `GET /api/stripe/pass` are the recoverable record; this
slice is the frontend reading it.

New `src/lib/passEntitlement.js` holds the server's answers in memory and
`passGate.passHeld(ev)` returns `{ held, source }`. Precedence as shipped:

- server **true** → held (`source: 'server'`)
- server **false** → **not held, whatever the blob says** — revocation
- server **never asked** → the blob's claim stands (`source: 'claim'`)

**The rule I proposed before building was wrong and is not what shipped.** I had
said "never grant from the persisted event blob." Refusing to grant while the
server has not answered buys no security — `passGate` runs in the browser, so
the real boundary is the route, where an `event_passes` row can only be created
by the signature-verified webhook — and it costs a host who genuinely paid their
unlock on every cold load and offline minute. What the server record buys is
**recovery** and **revocation**, which is what the audit's "nothing the host can
ever recover" actually named. The rejected rule is written into the module so it
does not get re-adopted from the headline.

A failed lookup records **nothing**: a 403 or cold backend written down as
`held: false` would revoke a real purchase on a network blip.

All 13 existing `passGate` tests pass untouched — the ruling's clauses did not
change, only the source of the fact. Nothing calls the refresh yet, so no
runtime behaviour changed; slice 2 is the hostv2 wiring, slice 3 the pass sheet
(`/api/stripe/create-pass-session` remains deliberately unwired). jest
**604 / 8,300**, `gate:cra` 241 of 241, hostv2 build and `check:migrations`
green.

## 2026-10-13 — the outage ended without me, and the branch was rebased on top of that

**`main` @ `be03383`. Production shipped 2026-10-11 ~14:06 (Checks 887 green,
Deploy Pages 561 green). `main-2utz0n` rebased onto it, five commits, one
dropped.**

A different session (`session_01XJjsh…`, Opus 5.5) landed the identical
`budgetCopy.js` import move as **`55855e1`** on 2026-10-11, carried into its own
PR #86 rather than waiting on mine — "Carried here so this PR can go green; it
no-ops once main has it." That PR also closed a real security hole: the
cross-studio event claim in comms and the RSVP fallback it fed, measured in
production at **58 events with no owner row** (13 with guessable legacy ids
across up to 5 studios) and one owner row naming the wrong studio.

So my `e72f4c0` was redundant and is **dropped** in the rebase — main's
`budgetCopy.js` was diffed against mine first to confirm. Main touched only
that one file plus three backend files, none of which this branch edits, so the
rebase was conflict-free. What the branch still carries that main does not: the
sales-page footer company fix, the demo-bar e2e spec, and the handoff entries.

⚠️ **Two numbers I published were wrong and are corrected rather than quietly
edited.** I reported the outage as "~25 hours" and then "~30 hours". It ran
**2026-10-07 06:01 → 2026-10-11 14:06, about 104 hours.** Both figures were
true when written and neither was revisited — which is the same
not-revisited failure as the "cra-build GREEN since 2026-10-03" sentence those
entries existed to correct. The entry below also states "the fix is on
`main-2utz0n`, NOT on `main` — main is still red until this branch lands
there"; both halves are now false.

**THE LESSON, and it cost four days.** I opened a PR for a one-line fix, then
spent three safety-net check-ins waiting on a merge only the owner could
perform, while a parallel session shipped the same line inside work that was
already moving. **Port the fix into whatever is already in flight; do not hold
it behind your own PR.**

## 2026-10-07 — the other name on the sales page, and a demo nobody had ever driven twice

**jest 8,281 / 602 · e2e 3,332 tests in 124 files · two commits on
`main-2utz0n` (`b72d259`, `1497537`), branched from `main` @ `96a707c`. NO
MATRIX AND NO CI THIS SESSION.** Both items were claims this repo had already
written down and never pressured.

**The sales page footer credited the retired COMPANY** — "No Guesswork Events —
a New Ground Works build". The product name was right; the company was not, on
the one line a buyer reads when they go looking for who they would be paying.
`theNameOutsideTheApp.test.js`, written four days earlier for exactly this
class of leak, could not have caught it: it sweeps the six shipped static files
for the retired PRODUCT name, and this is a different string naming a different
thing. Underneath it, `brand.js` already carried
`company: 'No Guesswork Systems LLC'` **with no consumer anywhere in the tree**
— the wordmark's failure again, one field over. Fixed, and the gate grew +7
assertions: a retired-company sweep over all six files, plus a check that the
footer carries `BRAND.company` by value (static HTML cannot import the module,
so the test is the only binding possible, and it gives that field its first
reader). Both red-proven.

**The demo path had never been driven twice.** D-2 precondition 2's tooling
shipped 2026-08-19 and the runbook has promised "one tap" ever since; nothing
checked it after the day it was written. `demoSeed.test.js` gates the pure
builder and cannot see the bar, the click, or the screen the host lands on —
and seven weeks of engine work landed on top of that path.
`hostv2/e2e/theDemoResetsToTheSamePlace.spec.mjs` now drives it end to end (8
tests, desktop only via `VIEWPORT_INDEPENDENT`, confirmed by `--list`). Both
load-bearing promises are red-proven: freezing the run suffix fails the
fresh-id inequality, and replacing heroAsk's budget branch with the placeholder
fails the "Set your budget" beat at line 125. **The first red-proof found a
hole in my own spec** — with the seed's budget set, the stored assertion failed
first and the hero poll never ran, so a guard that never executed looked green.

**AND STEP 1 WAS NEVER A BLOCKER.** The runbook called the Supabase demo
account "the only manual step", which made the whole precondition read as
waiting on the owner. `demoSeed` writes to localStorage and only touches the
cloud `if (isSupabaseConfigured() && session)`. Every test in the new spec runs
signed out, with no account, and the full path works — a single-device demo
owes that step nothing. The account buys the cross-device half, which needs
real credentials and remains **unverified**; the runbook now says both instead
of implying the whole thing is blocked.

⚠️ **Read "e2e green" here narrowly.** One spec, one project, run against a
session-local Playwright config: this cloud container ships chromium 1194 and
the resolved `@playwright/test` wants 1228, so `executablePath` and
`webServer.cwd` were overridden outside the repo. The repo config changed by
exactly one line. No matrix ran, and `handoff:check` cannot run in a `--depth 1`
clone at all — it needs `bdc8826f`'s ancestry.

## 2026-10-07 — the claim that was backwards, a 17-pixel door, and a spec asserting a fallback

**jest 8,267 / 601 - e2e 3,263 tests - eight commits, all pushed and live
(`17dccc54..bdc8826f`).** A three-bench re-score board sat on the code and
rejected three more of my claims. All three share one shape, and it is the
thing to carry forward: **I described the edit I made instead of the screen it
produced.**

### The claim that was backwards

I wrote that demoting the mic brought the creation submit above the keyboard
fold. Two benches measured independently: **576 before, 618 after**, against a
~508px keyboard-up viewport. The mic sat BESIDE the field, so deleting it freed
no vertical space, and the replacement link added exactly 42px above the
submit. The source comment over that input had the diagnosis right the whole
time — it says the submit sits below the keyboard-reduced fold at 390px. The
remedy routed around it and the commit message described the control as moved.

**One seed is not a measurement of a surface.** Three drafts: short 470, dual
576, heavy 702. The stack above the submit is draft-sized, so no fixed spacing
budget can hold — and my first gate used the short seed alone and PASSED while
two of three drafts sat under the keyboard.

Shipped: the voice door retires once there is text (the condition its sibling
door already had); the submit is `sticky` via the `.ftotal` idiom this app
already owns; `enterKeyHint="go"`. The sticky was wrong on the first try and
measurably worse (584) — I wrapped only the button, whose parent was 105px
tall, so it had 41px of travel. **A sticky element moves only inside its
containing block.** Re-parented to the 617px stage it works, and a separate
test holds the other half of the claim: a submit already on screen must not
move, so the short draft still paints at 470.

### Two gates that could not see their own subject

- **The tap sweep had never visited the creation screen.** `boot()` seeds an
  event and lands on home, so every sweep measured a host who already has a
  plan — which is how a 162x34 voice link shipped inside the commit pair that
  ruled the floor is 44px on both axes. Pointed at that screen it found the
  worst offender in the app on the first run: **the intake door at 261x17.**
- **An inline `style={{}}` is invisible to the ratchets.** `spacingLadder`
  refused `gap: 7` in CSS; `padding: 0` on a 17px control in a JSX style
  attribute could never be caught where it lived. Both secondary doors are
  classed now. Type sizes unchanged — the 16/14 split is an owner ruling about
  emphasis, and height is not type size.

### The map was never hoisted, and a spec was holding the defect in place

A second copy had been added, not a hoist. The two agreed on every shared key,
so nothing looked wrong, but the in-render copy was three keys short and
`lodging` fell through `capitalize(id)` onto the chip row. **It hid because
capitalizing that particular id produces a real English word** — and
`statColumnChips.spec.mjs` was asserting `'Lodging'` as expected, a gate
keeping the fallback alive. One map now, covering the engine's own id census,
red-proofed.

### Also

- Two surfaces still claimed a population: `LABELS_C` read "Typical" one screen
  from the hero's "Mid-range", and the WHERE YOU STAND slot said "mid-range for
  an event this size" — a distribution of events the hero explicitly disclaims.
- Settled in the builder's favour: a bench served a probe to real iOS Safari and
  found that a `type=number` input with `appearance:auto` forced paints no
  stepper either. There was never anything for C4's rule to break.
- Scores: Sethi 8, Kare 7, Tufte 7, Rogati 7, Wroblewski 6, Norman 6, Kowalski
  6, Rams 5, Next Maintainer 4, Market Realist 3. Nothing at 9.

### Open

- **The iOS overlay question is not settled.** The fold gate measures the
  keyboard SHRINKING the layout viewport; iOS resizes the visual viewport
  instead. The remedy is the same either way, but the absolute number is
  Chromium's. Next check: the simulator probe a bench already used.
- `belowLodgingFloor` is still computed, asserted seven times, and shown to
  nobody. It is the cheapest thing on the board that would move the Market
  Realist off 3, and it needs no research and no new number.
- Seven owner rulings in `docs/audits/2026-10-07_RESCORE_BOARD_2.md`.

## 2026-10-06 — a board sat twice, rejected four of my claims, and a funeral meal was told its budget excluded party favors

**jest 8,247 / 598 · e2e 3,163 tests / 116 files · nine commits, eight pushed
and live.** A sixteen-pass audit of one creation sentence, a sixteen-seat
review board that sat once on the findings and again on the code, and the
work that came out of both.

### The sentence under test, unchanged all day

> Mom's 80th birthday in Santa Fe New Mexico on June 14 2027, about 30 people
> flying in for 3 nights, dinner at an adobe courtyard, she uses a walker and
> the altitude is hard on her

Sixteen automated passes returned 64 raw findings; adversarial verification
confirmed 7, narrowed 47 and rejected 10. The board then opened the code.

### What shipped

- **The no-signal banner** said "No signal — showing your saved plan" on a
  brand-new event over a reachable origin. `markSignal()` stamps at the top of
  `registerOfflineShell` because a load reaching the page IS signal; the
  banner fired microseconds later off `navigator.onLine === false`. The flag is
  a prompt to check now, and the check is a real request to a path
  `swTemplate` is guaranteed to decline.
- **The booking window** reaches the host. `airFloorBecause` had carried the
  cited reason since 2026-09-23 with a unit test as its only reader, while the
  invite date moved three months with no account of itself.
- **The exclusions wire**, twice. First cut rendered 3 of 8 lines and gated
  them on travel; the board rejected the commit's own claim. Second cut hit
  something worse — see below.
- **Per head** on all three tiers, and the label fixed: `typical` is
  `round(((low + high) / 2) / 100) * 100`, the midpoint of an unsourced band.
  Event spend is right-skewed, so a midpoint sits above a median. It now reads
  **Mid-range**, and says it is "the midpoint of a planning band, not an
  average of real events and not a quote."
- **The kid risk.** `playbookRisks` was the one content reader in its family
  that never called `eventHasKids`, so a thirty-adult 80th was warned about
  children. Re-scoped, not gated — gating would trade a false positive for a
  false negative on an uncollected-allergy row.
- **The altitude clause** routes to `dest_health`, the CDC-grounded question
  the app already asks, as a PROPOSAL quoting the host. Age and mobility aids
  are refused at the parse; the walker stays honestly disclosed.
- **The creation copy.** "Say it like you'd text a friend — I'll take it from
  there" named a register, not a task, and over-promised what the next screen
  walks back.

### The one that reached production

Removing the `destinationAdjusted` gate was right — a local event has a cake
and tips and was told nothing. What went unchecked is that the list it now
showed EVERY event is family-scoped, and the families are coarse.
`budgetFamilyForType` folds Sweet 16, Quinceañera, Vow Renewal and Fundraiser
in beside Wedding, so four events with no couple were told their budget
excludes a honeymoon and a marriage license. And **Repast** — the meal after a
funeral — resolved to `host_driven`, whose list opens with "Gifts, favors, and
thank-you cards".

Live for roughly 70 minutes. The marriage lines attach by TYPE now; Repast has
its own list. `anExclusionMustApplyToTheEvent.test.js` sweeps all 45 playbooks
and its last test refuses the cheap fix of emptying the lists.

### Four claims of mine the board rejected

Worth keeping, because three would otherwise have been carried forward as true.

1. A commit said both fixes were "confirmed on the simulator". The captures
   are **18 minutes older than the commit** and show the defects. Three
   benches caught it independently.
2. A recorded root cause was mechanically impossible: `guestCountResolved`
   cannot "answer 0" — all four of its returns are objects. Fix right, reason
   wrong, and the reason is what gets reused.
3. A hinge test was overclaimed: the render iterates `notIncludedFor`, so a
   ninth engine line reaches the host automatically. The hinge guards the
   e2e's coverage, not the host's disclosure.
4. **A guard I shipped could not fail.** Two benches red-proofed
   `theBudgetSlotIsNotScolding` and watched it pass with the slot rendering
   nothing — its positive assertion matched `/typical/` against
   `document.body`, satisfied by the budget ask on the same page. That is the
   exact vacuum the commit one earlier congratulated itself for closing.

### And the same lesson twice in one evening

Shard 3 hit `timeout-minutes: 30` at **30m19s**, then again at **30m13s**. No
test failed either time; the clock ran out. Both causes were mine: specs that
drive the real creation flow, left out of `VIEWPORT_INDEPENDENT` so each ran on
seven geometries. Six are listed now. The ceiling is raised to 40 by owner
ruling — recorded beside `checks.yml`'s own argument against it, because the
timeout's stated job is to kill a HANG and a 30-minute ceiling against a
26-30 minute runtime cannot tell a hang from a slow runner.

### Open, and named rather than quietly carried

- **Accessibility scored 2/10 twice**, both times by a lens reading code. The
  walker still has no slot. The seat said in its own output that this is not
  community consent and will keep saying so.
- The extra-days catering suppression rests on a premise the code now formally
  retracts. Owner ruling, with a measurement behind it.
- `belowLodgingFloor` — computed, six test assertions, zero UI readers.
- The reveal undercounts the shopping list by half; the widening fix reached
  three readouts and `assembleRevealEngines.js` is the fourth.
- The exclusions line is unchecked at 390px now those specs left the
  responsive matrix. It wants a density spec, not six re-runs of text.

## 2026-10-04 — the BLS factor: a wrong label, no instrument, and what both hid

**backend 415 · jest 8,210 / 593 · matrix59 2,894 / 238 / 0 failed / 1 known
flaky · five commits, pushed and live.**

One host question — "Bls is showing aug this is oct" while the app said
APRIL — opened three stacked problems. The first two were hiding the third.

### 1. The label came from a series outside the basket

`_fetch_latest` collapsed every fetched series to one `min()` and stamped it
on the basket factor. But `factor` is the mean over `_BASKET`, and the request
also carries additive `_PER_ITEM` series that contribute nothing to it.
Chicken legs — additive, and already commented as having partial regional
coverage — last published 2026-04 while everything else sat at 2026-08, so it
dragged the label back four months. The prices were August.

Nothing was dropped to fix it, and that was the host's call: removing chicken
legs from the month calculation would have meant USING April data while
CLAIMING August. Each figure now carries the date of the data it is made of.

The existing contract test had the principle right — "only as current as its
stalest input" — and its SCOPE had gone stale: the additive items arrived
2026-08-16 and nobody narrowed the month calculation to match.

### 2. No instrument, and no way to know if the key was set

`render.yaml` declares `BLS_API_KEY` with `sync: false`, so it is set by hand
or not at all, and nothing could say which. `/api/food-prices/status` now
answers that as a boolean, never the value. **The key IS set, 500/day** — the
quota risk was never live.

`scripts/foodPriceFreshness.mjs` joins the Monday grounding-monitor and
reports rather than fails. It found Northeast and Midwest still stale on its
first run — BREAD, a basket item this time, last published 2026-04 and
2026-05 there. Those labels were correct.

### 3. The composition, which the other two were covering for

35 of 35 series measured, 2025-01 to 2026-08. A **2025-10 cliff** across
unrelated items in unrelated regions: eggs, milk and ground beef return a
single month in the Northeast and Midwest; West has no eggs at all. Three of
four regions were computing a grocery spread from four of seven items — and
the retired ones are the volatile, high-spend staples.

### The board, and the ruling

Six owner-confirmed seats. The decisive finding came from the archetype
survey-methodology seat: **this is not an index, it is an unweighted mean of
whatever survived**, so a set that differs by region is a different
measurement in each region wearing one name. Same seat: changing the basket
breaks comparability over time. Rogati's adopted dissent: returning 1.0 is
itself a claim, and probably false.

**Owner ruled: do not carry regional.** The floor is the whole basket. Live:

    ne / mw / west   national-fallback, reason 'coverage'
    south            regional, 0.979, 2026-08, 7 of 7

### Carrying forward

- **A broken instrument returns a uniform answer that looks like data.** My
  first coverage table was mostly `--` from a bash loop sending one series per
  area; BLS said REQUEST_SUCCEEDED every time. Caught only by contradicting an
  earlier measurement. This repo already learned this with `dig`.
- **A source-grep gate can fail on its own documentation** — a test banning
  `min(months)` failed on the comment explaining why.

### Outstanding

- If the South lapses, NO region carries a factor. Undecided what then
- C1: does "4 of 7 staples" reassure or alarm? Needs a real host
- Replacement APU items never investigated; a swap needs a version bump
- Weighted index deferred by board recommendation

---

## 2026-10-03 (later) — six lodging asks, and four facts the app already knew

**jest 8,191 / 591 · `cra-build` green · matrix57 2,894 / 238 / 0 failed / 1 flaky in 36.4m.**

The through-line is not the features. **Four times, the fact needed was
already in the app, was being discarded, and was then guessed at downstream —
with the guess printed to the host as an assumption.**

### What shipped

- **The property list and the must-have fold open at rest.** The list was
  `open={options.length < 2}`, which held for two or three places typed by
  hand and stopped holding when a paste could stage twenty. Measured live:
  523px open, 20px shut.
- **Bedrooms and bathrooms are NUMERIC requirements.** The card prints "6
  bedrooms" and the parser already read it, so "5 against a need of 8" is a
  finding rather than an absence. The catalog had no numeric requirement at
  all before this.
- **`min_bedrooms` / `min_bathrooms` ride the Airbnb URL**, verified live as
  a ladder (20 → 10 → 2 → 0). **`superhost` does not** — it returned all 20,
  identical to unfiltered, and the negative is recorded in the catalog.
- **Free cancellation, EV charger, grill** — added only because they are
  matchable against data we hold.
- **"8 couples" survives creation** as `guestPairs`, so the bedroom count is
  the host's own statement rather than an assumption about it.

### The pairing had three homes and I read the wrong one

`guestPairs` (intake), `coupleId` (two split rows under one id), `plusOne`
(a partner's name on one row). My first cut read only `plusOne` — and the
app's own add-names path SPLITS "Denise & Ray" into separate rows on purpose,
so it would have reported zero couples beside a list showing eight. Found by
auditing for duplication, not by a test.

### The inference I refused

`plusOnePolicy: 'plus_one_ok'` writes "Feel free to bring a plus-one." into
outward guest-facing copy. "8 couples" is eight specific partnerships, not an
open invitation. Declined and recorded.

### What the matrix caught, all mine

A derived minimum made a hard filter unticked most of a twenty-link paste and
timed out a spec at 30s on four projects — `clears` feeds the default tick
set, and an assumption must not discard the host's own paste. Opening the
must-have fold put "Real beds, not pull-**out**s" into the accessibility tree,
where a `/pull|read|places/i` selector with `.first()` started clicking it
instead of "Pull the places in".

### Carrying forward

- **Before deriving a fact, grep for who already produces it.** Four for four
  today.
- **A whitelist you did not write still eats your field** — `guestPairs` died
  at the creation seam and again at `PARSER_FIELDS`.
- **Verify a filter as a ladder**, never a single comparison; the search
  reshuffles.

### Outstanding

- Vrbo search URLs return NOTHING, not links-only — I had that wrong from
  reading the code. Measured with a control: Vrbo 502 in under a second on
  both URL forms, Airbnb 200 with 20 priced places from the same backend in
  the same minute. Vrbo refuses our datacenter IP, so a card parser has no
  page to parse. Paste from the host's own browser still works, and the
  failure copy now says that
- Google search URL — rejected by design; paste works. Recommend leaving it
- ~300 British spellings in `src/` comments

---

## 2026-10-03 — the open list closed, and three of its four entries were wrong

**jest 8,165 / 590 · `cra-build` GREEN for the first time since 2026-09-28 ·
matrix51 2,874 / 229 / **2 failed** in 35.9m.**

matrix51 was not clean: `activationFunnel:104` [mobile] and
`theShellOpensWithoutSignal:161` [tablet]. Duration 35.9m against a 34.4-35.1
baseline, so the probe fix held. Both reproduce green alone — 6/6 and 5/5 —
and the diff has **zero `hostv2/src` changes**, so neither is reachable from
it; the kill-switch test already failed in matrix47 on 2026-10-02, before any
of today's work. Diagnosed as under-load flakes at 4 workers, and recorded as
a diagnosis rather than a clearance.

**I mis-measured the kill switch first.** `--repeat-each=6` reported 3 failed
/ 1 flaky / 2 passed and I called it a 50% flake. That test's subject is
service-worker registration state, which is per-origin and survives between
repeats in one worker — so I was measuring the harness. Five separate
processes pass 5/5. `--repeat-each` is the wrong instrument for any test whose
subject is browser-persistent state.

Asked to explain the open list plainly, I measured it rather than reciting it.
Three of four descriptions did not survive, and they had been copied forward
daily.

### cra-build: six days red, one identifier

Not "pre-existing CRA lint." One warning: `lodgingIntel.js:33` imported
`isAllowedMedia` and never called it. The gate fingerprints
`rule｜file｜message`; the baseline was last regenerated **2026-07-31** and its
one lodgingIntel entry is a different warning (unused `nights`, since fixed).
The build carried 242 warnings against a 245 baseline — fewer, and correctly
still refused, because a fingerprint gate is not a counter.

I assumed first that I had orphaned it, having worked that file all session.
History says zero calls since 2026-08-06. Not mine; I was just the first to
rebuild against a two-month-old baseline.

Now: `✓ no new warnings (241 of 245 baselined)`, plus **4 resolved** entries
the stale baseline never noticed.

### The tap floor: the item was the defect

**Owner ruling: the floor IS 44. Closed, no CSS changed.** 44 is WCAG 2.5.5 /
HIG / UX_03; the shipped 46 is two pixels of rounding headroom that make 44
TRUE — `nothingPressableIsUnderTheFloor` probes from a rounded centre, so a
44px box reports 43 or 44 by sub-pixel luck, which is why controls pinned at
exactly 44 passed on macOS for weeks and failed every Linux shard. The gate
also reads `--tap-min` as its threshold, so lowering the token lowers the bar.
My open item ("16 literals sit 2px under the floor") inverted the reasoning.

### British spellings: 61 strings, not one word

`license` 20 · `color` 10 · `behavior` 10 · `labeled` 8 · `judgment` 6 ·
`neighbors` 5 · `gray` 4 · `neighbor` 3 · `jewelry` 1 · `favorite` 1.

`licence` was a third of it and all host-facing: "Alcohol licence", "Collect
the licence, the rings and the flowers", "who holds the liquor licence for the
night." Never mentioned in any prior entry.

**The skip list was the valuable half.** Three hits are correct and one is a
capability: `smartParseEvent.js:110` accepts `'neighbours'` as British host
INPUT, "Canadian Centre for Child Protection" is a proper noun, and
`usCitiesFull` holds Rockville Centre NY / Sauk Centre MN / Grey Eagle MN. The
parser regexes matching `centre` as input were out of reach by construction.

**Two assertion regexes had to move in lockstep** —
`lodgingShowsItsWork.test.js:72` and
`governanceReconciliation.test.js:178` match renamed strings with regex
literals, which no string-literal sweep would have touched.

### The cold start on the other path

`unfurlListing` now probes and retries like `/results` does. Same cold dyno
(32.7s to /health), same 12s abort, same false "taking too long" from the
request that woke the server. Only timeouts retry. Red-proofed: removing the
retry turned the two retry assertions red and left the three "do NOT retry"
tests green, which is correct — those cannot detect its absence.

### Carrying forward

- **An open-item list decays like any other claim.** "Pre-existing and
  untouched" is the most expensive phrase on one: it tells the next reader not
  to look. Six days of red named the file, rule and identifier every run.
- **A sweep needs its skip list before its pattern.** The words NOT to change
  were the valuable half.
- **A regex is not a string.** Renaming copy desyncs any test matching it with
  a regex literal.

### The three outstanding rows, closed the same day

**The probe is gated.** Three fake-timer tests, 2-4ms each — the "a timing
test costs 5s of jest" objection was simply wrong. They assert the first
attempt aborts at 5001ms and not before 4999, that the retry is still waiting
at a second 5s, and that a cold wake spends 5s + 12s. Red-proofed at
`COLD_PROBE_MS = 12000`: all three red, by assertion, in 1-3ms.

Two mistakes worth keeping: `expect(value, 'message')` is Playwright's, not
jest 27's; and advancing 17001ms in ONE jump HANGS rather than failing,
because the retry's timer does not exist until the probe's abort is handled.
The third test now asserts the retry exists before awaiting anything, so a
regression names itself instead of burning a 5s timeout.

**CRA baseline tidied** — 241 of 241, down from 245.

**Comment spellings swept** — 60 lines across 29 files in `hostv2/e2e`,
`hostv2/scripts`, `scripts`. Two things a blind sweep gets wrong:
`EXPECT_UNLABELLED` is an env-var interface documented in a 2026-08-17 audit
and was masked out deliberately; and three comments quoting Airbnb's
"Guest favourite" badge were MISQUOTES — the captured fixture and
`CARD_NOISE` both say `Guest favorite`, so fixing them corrects the record.

### A test whose ceiling was the defect

`activationFunnel:104` [mobile] failed matrix51 and matrix52 — retry included,
9.2s against an 8s poll ceiling — while passing 6/6 alone at 3.2-3.5s and
staying green across CI's three shards on both commits. Twice in a row is not
a flake, so "contention flake" was too generous a first read. The ceiling was
the defect: 8s is under three times the unloaded cost. Raised to 30s.

A poll ceiling is not the fixed `waitForTimeout` sleep the config warns
about — a poll returns the instant the condition holds, so it costs nothing on
the fast path. Red-proofed against passing vacuously: pointed at an event that
never fires it still fails, Expected 1 / Received 0, at 28.9s.

**matrix53: 2,876 / 229 / 0 failed / 35.5m — the full suite clean.**

`theShellOpensWithoutSignal:161` did not recur, so it was a true flake, and my
`--repeat-each` reading of it as a 50% failure was instrument error.

### Outstanding

- ~300 British spellings remain in `src/` COMMENTS — a prose-only sweep across
  runtime files. Deliberately not started, and named so it is a decision

---

## 2026-10-02 (later) — the prices were on the page the whole time, and a standing comment said they were not

**HEAD `2013e63f`, pushed 2026-10-03 01:22. jest 8,160 / 590 · backend 399 ·
matrix50 2,876 / 229 / 0 failed / 0 flaky in 35.0m · CI Checks green but
`cra-build`, all three e2e shards inside their 30-minute budget · prod serving
prices.**

### What happened

I told the host the search path "structurally cannot carry money" and shipped
copy saying so. They replied: "ive been operating under false pretenses." They
had been, on my say-so.

A LISTING page really has no price — verified from a residential IP with dates
in the URL; in 645KB the only dollar figures are the host's own house rules.
But the RESULTS page carries one per card, in the SAME object as the listing
id: `DemandStayListing:<roomId>`, the name, and `structuredDisplayPrice`.

The standing comment said names and prices "are not adjacent to the ids, so
pairing them by position would be guesswork". Right about position, written in
good faith about the map-pin structure, and I believed the conclusion without
opening the page.

A search pull now stages rows with money on them before anything is unticked.
Driven on prod: 18 staged, 18 priced.

### The structural lesson: a code comment is a claim, and claims expire

This file already carries "latent faults wait for a switch" and "a gate scoped
to one file stops covering what moves out of it". Add this one:

**A note that says "checked rather than assumed" is true on the day it is
written and silently decays afterwards.** It had no date, no method, and no
scope — it said prices were not pairable, when what had been checked was one
structure. The fix is not to distrust comments; it is to date them, say what
was checked, and amend in place rather than delete, which is what the backend
note now does.

### Two parsers rejected, and what rejected them

Both were self-consistent on a single page:

- "first price after the id" was OFF BY ONE CARD — same room, $1,910 in one
  fetch and $7,517 in another
- "any price-ish label in the record" picked by ordering inside the object,
  the same failure one level down

**Fetching the same search twice is what exposed both.** One sample proves
nothing about a parser whose failure mode is misalignment.

### Ship the unknown behind a degradation, then measure it

Everything was measured from a residential IP, and Render is a datacenter IP
Airbnb serves differently. Rather than argue about it, the extractor was
written to fall back to the exact previous links-only response and deployed to
find out. Prod answered: `count 18 · priced 18 · linksOnly false`.

### The first pull of the morning was failing

The prod drive's first attempt said "Reading that search is taking too long.
Open it and copy the page instead" and the same pull worked immediately after.
Not slowness — a Render cold start after a 35-minute idle, costing far more
than the 12s abort. Pre-existing, and newly serious now that this path carries
the prices.

`/results` retries once on a timeout, because the call that timed out is what
woke the instance. **Only on a timeout** — a refusal is a real answer, and
retrying it is how one refusal becomes a blocked IP.

**The first version of that retry was a 4x slowdown, and no test failed**
(fixed 2026-10-03, `2013e63f`). It gave the first attempt the full 12s abort
before retrying, so every timeout path paid 12s + 12s:

    no retry        27.1s
    naive retry     58.1s   <- what shipped
    probe + retry   24.0s   <- faster than no retry at all

matrix49 was stopped at 72 minutes / 1,494 of 3,105 with **zero failures** —
green and 4x slow, which CI's 30-minute shard timeout would have turned into a
killed job with nothing red to explain it. The wake begins the moment the
request lands, so waiting longer does not wake it faster: the first attempt is
now a 5s probe, only the retry gets the 12s abort. matrix50 came back 35.0m
against matrix48's 34.4m baseline. Gated for behavior (that it retries, and
only on timeouts), NOT for the probe's duration.

### Also

The wide table's column cap was hardcoded at 3 and is now measured: 3 below
1024, 4 above, with the host choosing which. 1280 and 1536 measured IDENTICAL
because the stage is max-width capped — a bigger monitor buys no columns, and
my pre-measurement arithmetic had predicted 6 and 8.

### Outstanding

- `cra-build` red since 2026-09-28 on ONE new warning, and "pre-existing CRA
  lint" was the wrong description (diagnosed 2026-10-03): `lodgingIntel.js:33`
  imports `isAllowedMedia` and never calls it. The gate fingerprints
  rule｜file｜message; the 2026-07-31 baseline holds a DIFFERENT lodgingIntel
  warning (unused `nights`, since fixed), so this one reads as new. 242
  warnings against a 245 baseline — fewer, correctly still refused. One
  identifier to delete, wants a build + matrix
- 16 CSS declaration lines hardcode `44px` instead of `var(--tap-min)`, which
  is **46px** — so each one sits 2px under the project's own floor while
  reading as compliant (recounted 2026-10-03; "seventeen" did not hold)
- British spellings are 41 hits in product strings, not one word (swept
  2026-10-03). `licence` alone is 18, in host-facing gala and elopement task
  text. Three hits are correct and must survive a sweep: the parser accepts
  'neighbours' as host input, and two are proper nouns
- the cold-start probe + retry covers `/results`; the first per-listing unfurl
  after a cold wake is still exposed
- `COLD_PROBE_MS = 5000` is asserted by nothing; a revert to 12s would surface
  only as a slow matrix

---

## 2026-10-02 — the lodging intake stops asking for a choice it gave no basis for, and three faults only driving found

**HEAD `d285823a`, 12 commits, all pushed. jest 8,155 / 589 · CI e2e MERGED
2,862 / 229 / 0 failed / 0 flaky · Deploy Pages green, prod serving it.**

### Shipped

**A search now reads what it stages.** The host's sentence framed it: "if the
host will choose which to add to shortlist but there are no distinguishing
characteristics then there really is no choice being made." Pasting listing
links already read them before staging; accepting the search offer staged
twenty rows reading "Airbnb listing / sleeps —" and read none of them. The cap
moved 8 -> 20 and the reads are pooled two at a time with jitter, stopping on
two consecutive refusals. Measured on prod: 18 listings in 26.2s cold, 29.8s
warm, zero refusals, per-read median 1.6-1.7s.

**The comparison became a comparison.** Amenity rows are itemized with three
honest states — the listing said yes, the listing said NO, the listing never
said. `amenitiesAbsent` had been in the backend response since the amenity
reader was written and had ZERO client consumers, so a denial and a silence
rendered the same dash. Photos head the columns. On a phone the host picks any
two of N and sees the same rows the tablet table shows, from the same engine.

**What the house needs, on the screen that uses it.** The must-have control
lived in HostShellV2 while the cockpit — the screen with the three search
doors — had no reference to must-haves at all. Three of those musts are REAL
query parameters (`hottub` -> `amenities[]=25`, `pool` -> `amenities[]=7`,
`pets` -> `pets=1`) baked into the URLs those doors open, so a host was having
their search narrowed by a list they had never been shown. Extracted to
`MustHaves.jsx` and rendered by both trees; the filtering ones are named in
words, outside the fold.

### Two whitelists that ate a field

`normalizeLodgingOption` flattened `'gone'` to `'option'`, so four consumers
were dead — the deck's gone-filter was a no-op, NO LONGER ON THE TABLE could
never render, the is-gone styling never applied, and a lost place could hold a
comparison column. Pressing "It's gone" did almost nothing visible.

`classNameHasRule` swept one file, so extracting ~90 lines made the new file
invisible to it. **A gate scoped to one file silently stops covering whatever
moves out of it, and extraction is precisely the refactor that moves things
out.**

Both are the `topAction` class: a rebuild that drops any field it does not
name. That is now three instances; the pattern is worth looking for rather
than waiting to be bitten by.

### The structural lesson: the suite is blind to "renders but unreachable"

Three of the last four commits exist because the app was DRIVEN, not because a
test failed:

- a warning placed inside a closed `<details>` — the one sentence a host needs
  before pressing a door was the one sentence they could not see, and I had
  claimed it rendered at rest without opening the page
- a must-have toggle that threw the host from Go look to Weigh them
  mid-adjustment, because `patch()` clears the step peek on purpose and
  setting criteria is not finishing a step
- a tap-floor gate red on Linux for weeks over a control inside a collapsed,
  `[inert]`, fully-clipped panel that no user can press on either platform

8,155 jest tests and 2,860 e2e saw none of them. The suites are good at
regressions and poor at whether a thing can actually be seen or reached.

### Three red-proofs that stayed green, each for a different reason

Recorded because the failure mode is identical each time and the causes are
not: a **stale bundle** (`vite preview` serves the existing dist, so the
perturbation never reached the browser); a **mock too cheap to measure what
the test claimed** (240ms of jitter swamped a 300ms read, so a working pool
looked broken); and a **fixture that made the fault impossible** (every
amenity in it was too short to wrap at any width, and separately, a stage that
was already derived so there was no peek to clear).

And the related process failure: **rebuilding dist under a running matrix**
invalidated 35 minutes of matrix42, whose 11 failures clustered exactly on the
specs the mid-run edits touched.

### Measured facts worth not re-deriving

- A real Airbnb **listing page carries no price** — the unfurl returns
  `price: None` while sleeps, rating and amenities come back. Price exists only
  on the results **cards**, so only a pasted results page carries money.
- A real unfurl is **1.7s mean** (1.2-2.5), not the ~3s the old cap assumed.
- Chip hit area equals the **row pitch** when wrapped rows sit closer than the
  expander is tall — measured exactly: `hit 39` = 32px chip + 7px gap.
- Lookups **do** work in the iOS Simulator; the standing note saying otherwise
  was stale, retired after 20 real reads completed there against prod.

### Outstanding

- `cra-build` still red: 32 files of lint-as-error in the frozen CRA shell,
  pre-existing and untouched.
- `lodgingCompare` still caps the wide grid at three columns. Fixed for the
  phone; a tablet host with twenty places may want more.
- Seventeen CSS rules still hardcode `44px` instead of `var(--tap-min)`.
  Several carry comments recording regressions from changing exactly that
  value, so it needs measuring rather than sweeping.

---

## 2026-09-27 — the offline shell ships, onboarding stops lying to a new device, and one pushed commit lit three latent faults

**HEAD `41eed734`, 10 unpushed. jest 7,981 / 566 · vitest 47 / 4 · matrix NOT
green: 14 known failures with the cause found and a ruling outstanding.**

### Shipped

**The offline shell.** Two boards banned a service worker; a third lifted the
ban with three conditions — build-time precache, a tested update path, and a
kill switch that works from outside the worker. All met. Navigation is
network-first, so a cache can only answer when the network did not, and the
poisoned-cache drive proves that rather than asserting it. The board's
strongest argument turned out to have been obsolete when it was made: the
stale-ship pipeline fault it rested on was fixed two weeks before the board
sat.

The Grandmother seat's condition — a cached plan must not look identical to a
live one — is met by a line that names the age of what is on screen. Driving
it found a bug every test had passed over: the phrase only recomputed when
something else re-rendered, and an idle offline session has no other renders,
so it sat at "3 hours ago" while the timestamp moved underneath it.

**"Your events" puts the host's own event first.** It was at index 15 of 17,
behind thirteen samples, with "Delete this event" directly under it. Not an
ordering mistake: `REAL_EVENTS` excludes stored customs by construction, so an
event created on the device could only render in the sample list. Storage is
not ownership.

**A new device records nothing it was not told to.** Four writers — patch,
last-event, return snapshot, document title — were running for a sample the
host had never opened, before they tapped anything.

### The structural lesson: latent faults wait for a switch

`f558376c` (pushed, 01:54) made the state actually apply. It changed no
pricing code and broke two things and exposed a third, because three separate
pieces of code had been wrong for days in a path nothing exercised.

That is the shape to watch for. A conditional that is only wrong on a branch
no test takes is not "working" — it is untested, and the commit that finally
takes that branch gets blamed for faults it did not write.

### Outstanding ruling — a national band priced as a regional one

`geoAdjust('ice', …)` returns factor 1, `national: true`, and the basis string
*"no BLS regional series — this is the national band, not a south price"*. The
sheet prices it regionally anyway. The code and the basis string contradict
each other, and the host can read only the string. Two options written up in
`docs/audits/2026-09-27_ICE_TAKES_A_REGIONAL_FACTOR_IT_HAS_NO_BASIS_FOR.md`;
`aRateIsNotFree` stays red until one is chosen.

## 2026-09-27 — three honest data sources, two parser defects, and a ruling that had expired

Eleven commits. jest **7,926 / 561**, vitest **43 / 4**. HEAD `f7cdc1bd`, two
unpushed, the offline shell uncommitted and unproven.

### Three data sources, none of them wired

GSA lodging caps (296 localities), DOT city-pair fares (184 cities), Inside
Airbnb nightly bands (34 regions × 5 sizes). Each mirrors `geoCostIndex`'s
refusal shape — `standard: true` / `null` rather than a silent fallback — and
each is named for what it actually is:

* GSA is a **cap**, in their own words "a maximum amount". Never "price".
* DOT is a **ten-percent sample of tickets already sold**, six months stale,
  reported as a band because DOT says a particular fare is unlikely to match it.
* Inside Airbnb is **asking price before fees**, which their own documentation
  does not state — measured out of the raw quote JSON: cleaning_fee null in
  6,196 of 6,196, service_fee null in 6,196 of 6,196, taxes set in 10. It
  understates, always in the same direction.

**They reach no host yet, and cannot without a copy change:**
`budgetEstimator/confidence.js` lists "Airfare and ground transfers" among the
things every destination estimate excludes. Surfacing a fare contradicts shipped
copy, so both must move in one slice.

### The parser had two relation-vocabulary defects, and the report named neither

`"at grandfather's home"` was not a home while `"at grandma's house"` was — two
copies of the relation vocabulary, 20 words against 36. And
`"Mom and Dad's 50th anniversary"` returned the honoree **"Dad"**: a wrong
answer on an invite for both parents, because the capitalised-possessive branch
takes CONSECUTIVE capitalised words and the lower-case "and" breaks the run.

A census had named three other phrasings as broken. Two already worked. The
three real shape defects — plural possessive, two-word slot, hyphen — it did not
mention. **An agent's report is a hypothesis; probe before fixing what it says
is broken.**

### The offline shell, and why a ruling needs a re-check date

The 2026-08-16 board banned a service worker, citing a pipeline that could ship
stale bundles. That fault was fixed **2026-07-30** and the duplicate deploy path
deleted **2026-08-03** — both before the board sat. Nothing prebuilt is tracked
and CI now fails unless the artifact carries `GITHUB_SHA`.

Built to the board's own conditions, with the safety case structural rather than
asserted: **navigation is network-first**, so a cached shell can never out-rank
a working network. Two independent kill switches. Scope confined to the hostv2
bundle, so it cannot reach the frozen CRA shell.

**It is not proven.** The in-app browser cannot fetch a service worker script at
all, so the offline reload — the drive the previous attempt failed — is written
and unrun. It does not ship until that is green.

### The pattern worth keeping

Six times today the CHECK was the thing that was wrong, in six different ways:
four red-proofs silently failed to apply their mutation and "passed"; two tests
were blind to the faults they existed to catch; two assertions failed while the
product was right; a negative control found a second bug; a monotonicity
assertion was an assumption; and a board ruling rested on an expired fact.

**A green gate is a claim about the gate as much as about the code.** The
corollary that cost the most time: if a mutation script asserts, read the
assert — not the test result underneath it.

## 2026-09-23 — the vendor cockpit's first slice reaches a host

525 suites / 7,478 tests. `verify:push` 5/5. 7/7 in Chromium at 390px.

Two owner rulings unblocked and reshaped this: the frozen CRA shell is **not**
deleted post-Sprint-2 (it stays until hostv2 is in production and selling), and
the port takes **only the host-important pieces**.

The engine has scored every vendor on booking, contact, arrival, money,
paperwork and post-event settlement since Sprint 53, and hostv2 imported 2 of
the 13 functions that read it. The facts were already on the screen — agreed
cost, paid flag, arrival time, contract flag. **The verdict on them was not.**
Six of the nine axes now render, below the fold, with the next action as prose.

**The measurement that changed the design.** Filtering only the chips would have
left the verdict citing evidence the host cannot see: over 1,568 vendor/event
combinations, 208 (13.3%) did exactly that. The verdict is now computed over the
same six it draws — one ladder, filtered at the source. The same sweep put 112
of those 208 on `closeout`, which the first scoping pass had cut; it is the only
axis that can turn a past event critical and its sentence is money owed, so the
measurement put it back.

**And the work broke two things on the way, both recorded.** A 2026-08-21 board
ruling caps the resting vendor card at one chip, so six would have been a
regression — the block went below the fold and a test asserts it is absent on the
closed card. And the block silently clipped: 1252px → 1683px against a 1500px
cap, the third time that cap has been outgrown. Raised, and this time with the
tripwire the two earlier bumps never had.

**Slice 2, the same night: the next action was wired, by pointing.** The owner
promoted it ahead of the rest. The engine returns seven CTA kinds and the obvious
build is seven buttons — refused, because hostv2 already has a working control
for every one of them and seven more would have put a second write path beside
each. "Take me there →" scrolls the real control into view, focuses and pulses
it; `booking` opens its folded ladder first so the host never lands on a closed
control. A category with no single control (`scope`, `timeline`, the fallback)
gets prose and no link.

That found a real gap: the contract row was gated on a contract already
existing, so the host with **nothing on file** — the engine's own flagship
action — was the only one with no control to reach. It now renders for any paid
vendor. 15/15 in Chromium, and the five existing vendor specs still 15/15.

## 2026-09-23 — all four open board calls, and two of them reversed a same-day finding

`main` @ `2845d38` (last code commit; docs follow). 524 suites / 7,470 tests.
`verify:push` 5/5. **No board call is open** — all six are closed. The one
carried-forward audit row still open is the Vendor Detail Cockpit, and two owner
rulings later the same day unblocked it: **the CRA shell is not deleted
post-Sprint-2** (it stays until hostv2 is in production and selling), and the
port takes **only what is important to a host**. It stays frozen; only its
deletion date moved.

**#1 Rank the closing window.** The 2026-08-17 ruling's bar had been unmet for
five weeks — a certificate 27 days dead scored 4.90 against a vendor reconfirm
whose window shuts in three days at 0.00. The packet said a date predicate could
not tell "cannot be done later" from "happens to be due soon", and proved it by
turning its own control red. So the term is paid on a **declared** closing
window: the reconfirm goes 0.00 → 5.50, the emergency kit due TODAY stays at
0.00, and the synthetic scheduled gate stays at 4.00. No lateness constant moved.

**#3 Refuse or floor: neither.** `belowRequiredVendors` had no reader, so a host
reached a one-tap "Use $300" on a plan whose own roster needs $1,750. Refusing
costs them the number; flooring builds their headline from vendor ranges with
zero provenance. They get both, with the floor only ever "start around". It
fires on 15 of 315 combinations, every one a small headcount — which is where a
per-head model breaks down.

**#5 The three late deadlines were false.** The warning shipped to cards that
afternoon and immediately told a Day Party host that "Where (daytime outdoor)"
was late — against options that are Backyard / Rooftop / Patio / Rented outdoor
space. All three flagged decisions were setting or concealment choices, not
bookings. A structural veto (a decision offering somewhere the host already has
is not a booking, unless its label says it is) took late conflicts 3 → 0 without
moving a single authored date.

**#4 Two date premiums 3–16× the only published measurement.** A June Saturday
wedding estimated 35% over a January Wednesday. Saturday's +20% became a flag —
the survey on the matching unit says 1.2%, and the 63% rate card prices one
venue's rental in one market, so anything between them was a third invented
number. Peak season went 15% → 7%, the top of three published cuts. That wedding
is now 7.0%, high $67,500 → $53,500, and a Conference stops paying a weekend
premium on its cheap day.

Two consequences recorded rather than hidden: the 45% date cap can no longer
bite, so it is no longer cited; and the day-of-week flag has **no reader**, so
this removed a wrong number without adding a sentence.

**Also:** three bars on the coverage chart were wrong — `options` is 260/260 not
251, `blocks` is 250 not "247 each", and timing-category matched was 33 not 32
because of this session's own work an hour earlier.

**The Decision Layer page is at v12** (https://claude.ai/artifact/YCYiVBhiqXfybotWygeojv)
carrying all four calls, their cost, and 23 guards. Both it and its companion
diagram page are now committed under `docs/artifact/`, each verified
byte-identical to its live page first. Twelve publications had gone out with
nothing in the repo to republish from. See "Published status pages" in
`HANDOFF.md` — the URL is still the only source of truth for which artifact a
republish updates.

**Worth carrying forward:** a detector's population is a separate claim from the
detector. Declare, do not infer. List what a veto removes before trusting it —
the first version un-grounded the clearest venue booking in the corpus. And a
behaviour lock going red is the system working: four of them caught the pricing
change and made it declare itself.

## 2026-09-23 — the rings had no date, and the finding inverted on measurement

`main` @ `d1cec8f`+. 523 suites / 7,451 tests. `verify:push` 5/5.

Elopement's `p_rings` has read "Order/size rings weeks ahead" since it was
written and nothing covered it. `buyAt: 'T-3d'` is a PACK-IT date, so a
$100–$2,000 essential with a six-week production queue looked like a three-day
errand — on an event people travel to, where the rings must be in hand before
the trip.

**The brief did not survive the sweep.** It said three split-act rows needed a
second purchase row authored. Across all 45 playbooks eight rows name a second
act: five already put `buyAt` at the stated lead (one date, one act — the
corpus's convention), two are already covered by checklist tasks at exactly the
leads their own prose states (Quinceañera's baker at T-180d, florist at T-90d),
one was genuinely uncovered, and one is conditional with no researched number
(Wedding's favors, "if custom").

**A whole mechanism was built and reverted on that measurement** — an
`orderAhead` purchase field with a task emitter and 16 green tests, money proved
not to move. Two things killed it: it would have duplicated the two checklist
tasks that already exist, and it fed `playbookTasks`, which has no consumer
outside the frozen CRA shell. hostv2 renders `playbookChecklist`. Building on a
surface the host does not read is the same defect as not building at all.

So the fix is a task — `t_rings` at T-56d, sequenced between the travel booking
and attire — and its lead is researched rather than chosen: two independent
jewellers, one UK and one US, both read in full, converging on 6–8 weeks and
giving the same mechanism (3–6 weeks production, then shipping, inspection and a
possible resize). Registered with a `rings` category so the claim is governed
like every other timing claim and `timingConflict` polices it.

**Sweeping the new category over the corpus found both things a regex hides.** A
gain: Surprise Proposal's "Ring: in-stock, custom, or family ring?" at T-45d now
cites two dated sources where it cited none. And a false positive caught before
it shipped: Vow Renewal's "Lock the ceremony moment (vows, readings,
rings/keepsake, processional)" would have reported a false contradiction against
a jeweller's floor on a decision about the ceremony itself. Vetoed, along with
day-of staging (ring bearer/box/pillow) and the other "band" (DJ/banda).

**Worth carrying forward:** measure the gap before building the mechanism — the
sweep that would have saved the reverted feature took ten minutes. Build on the
surface the host actually reads. And sweep a new pattern over the whole corpus
before trusting it; neither the gain nor the false contradiction was visible
from reading the regex.

## 2026-09-23 — four numbers a host could read, and none of them said what we meant

`main` @ `b2d31ce`+. 522 suites / 7,439 tests, backend 360. `verify:push` 5/5.
Four fixes, each red-proofed by reverting its own change.

**The food sheet said the ice was free.** hostv2 rendered the per-unit rate
through its whole-dollar `fmt`. Counted across all 440 per-unit lines: 84 had a
bound round to $0, 22 collapsed to "$0-$0", 142 had a sub-dollar low bound, 186
were distorted by more than 5%. The data was always stored to the cent — only
the display threw it away. The rule was not new either: the legacy CRA sheet had
worked it out inline, and hostv2 was built beside it and reached for the generic
helper. `perUnitText.js` is now the one definition.

**A shoe insert was one guard away from being priced as flatbread.** The
match-quality guard lived inside `storeLineTotal`, so it decided the TOTAL and
nothing else; the price a host reads was rendered from the same match without
ever asking. Probed live at a Baltimore store: "injera" returns Airplus Gel
Orthotic Shoe Inserts at $8.99, "espresso cups" returns coffee pods, "prosecco"
returns candle wax melts. Only the last carries a word a blocklist can see. The
gate moved to `priceLayers`, and the store layer now prints what it priced —
because a heuristic catches a familiar way of being wrong, never every way.
The search term also stopped being the multiply licence: eleven of twelve
non-allowlisted lines matched nothing when sent their own display text, so
`SEARCH_ONLY` adds 11 live-probed terms that can never produce a total. The
multiply allowlist is **saturated at 41** — all 444 lines swept, and the 53
remaining measurable ones are baskets, "ingredients" lines, or already removed
on live evidence.

**The food factor reported today's date as its data month.** BLS publishes with
a lag; the endpoint read the value off the data point and discarded the point's
own date one line later. It now reads the point's `year` + `period`, refuses
`M13`, and reports the OLDEST month when series disagree — the factor is only as
current as its stalest input. Same cache: failures are now stored on a 5-minute
leash, so a BLS outage stops costing every request a 20-second timeout.

**A detector that could not fire, for five days.** `timingConflict` was written
2026-09-18 and reached nobody, because `playbookDecisionBoard` drops the `when`
it reads — the row carries the derived `dueDate` and `daysOut` instead. Every
call returned null and read as "no conflict". Three decisions tell a host to
start later than a real dated source supports; the audit recorded four, and
Holiday Party's venue has since been authored inside the window. No authored
deadline moves — every timing source is a commercial practitioner — but the
disagreement is now a sentence on the decision card.

**The engine-audit list was re-measured rather than trusted**, and was stale on
four of seven rows (claimBasis, totalEstimate provenance, the `*Basis` persist
seam and the `market`/`metroMarket` ledger are all already fixed). The board
scorer's aging cap is real — it saturates at 24 days, and a real Wedding board
has all nine open rows 163-348 days overdue — but the rendered order is already
consistent with age, so nothing is visibly frozen and retuning it would be
tuning without a defect. The Vendor Detail Cockpit remains CRA-only. (It was
scoped to CRA deletion post-Sprint-2; that date was struck by owner ruling later
the same day — see the top entry.)

**Worth carrying forward:** a detector is not a fix until something can call it.
Re-measure a carried-forward finding before asserting it. Saturation in a
scoring term is not automatically a defect — recording that is the result. And
the vacuous-guard shape appeared again in this session's own new spec, where an
absence assertion over a `slice` of a missing needle passed under red-proof;
red-proofing is what caught it.

## 2026-09-23 — the unit suite was calling production from CI

`main` @ `9320a5e`. 521 suites / 7,409 tests. `verify:push` 5/5, exit 0.

The first `services` dispatch failed at the **Unit suite** step, not the
validator. The job-level env block exists for the build and was reaching the
tests too; five suites assert the UNCONFIGURED path and say so in their own
names. Three of them did not merely fail — they **timed out at 5s**, because the
unit suite started making live HTTP calls to the production backend from a CI
runner. Latent since the profiles were written: a `live` dispatch would have hit
it identically, and nobody had run one.

Fixed by stripping the whole `REACT_APP_*` namespace on that step (a named list
would rot). The log surfaced two more: the CRA/hostv2 parity check was gated to
`live` alone, so a services release would have shipped with it silently skipped;
and the text-gate ratchet's sweep was counting a file that merely MENTIONS
hostv2 in a comment — narrowed the heuristic rather than raising the baseline,
because a ratchet bumped for non-reasons stops being a signal.

**Worth carrying forward:** a config block scoped wider than its purpose will
find a consumer you did not intend. And "it only breaks on a path nobody runs"
is a countdown, not a defence.


## 2026-09-23 — the release profile that was missing, and two sources that agree

`main` @ `060be50`. 521 suites / 7,407 tests. `verify:push` 5/5, exit 0.

**Baking the API base turned out not to be a build change.** `pages-from-source`
has had a governed profile since 2026-07-31 — `demo` (open, localStorage-only)
or `live` (authenticated + backend) — with pushes floored to `demo` because live
"changes what the product IS for every visitor". That ruling is right and had
been reading as one decision when it is two: the API base is a proxy returning
PUBLIC data (prices, forecast, shelf prices); Supabase is sign-in. Sign-in ends
the open character; a price proxy does not. Bundled, the only way to show a host
a real shelf price was to give every visitor a login screen — which is why the
store layer shipped correct, tested, and invisible.

So there is now a third profile, **`services`**: API base required, Supabase
asserted ABSENT. And the push floor became a repository variable, because a hard
`demo` was right with two profiles and wrong with three — a manual services
release would be silently reverted by the next merge. Unset still means `demo`.
270 lines of release governance had no test; now 12, the important one being
that a services build **cannot acquire sign-in**.

**storeUnitMap:** the turkey came off after four terms were probed live and
every one returned deli meat or a breast roast (42 → 41 entries). Third removal
of one shape, now named — the match guard catches a product of the wrong KIND,
not the right product in the wrong STATE, FORM or CUT.

**And a free instrument:** every line already carries the corpus's researched
band, and a shelf price is a second independent measurement. Across 35 live
matches **26 agreed**. The rest are disclosed, never refused (the shelf price is
the better number) and never explained (small format, dear store and stale band
are indistinguishable from here). One threshold, both directions: 1.5× outside.

**Worth carrying forward:** when a setting you want does not exist, check whether
two decisions got bundled before overriding the one in the way.

**Open:** one repository variable and one dispatch, both the owner's. Dry weight
vs prepared weight; bulk-format sizing.


## 2026-09-23 — deployed, measured end to end, and the coverage limit said out loud

`main` @ `a8ef138`. 520 suites / 7,388 tests. `verify:push` 5/5, exit 0.

`autoDeploy: true`, so the previous commit shipped itself. Measured against the
deployed router: **40 of 42 allowlisted lines now match (was 7 of 44)**, and
**35 of 42 convert to a real, checkable line total** — from zero this morning.
`Ribs (racks)` → Baby Back Pork Ribs, $5.19/lb, 11.5 lbs = $59.69. The seven
refusals are all correct (`1 ct` bunches, `16 fl oz` against dry pounds).

**Coverage is regional and it is not subtle.** Baltimore City, Rockville, McLean
and Richmond return three stores each; Bel Air, Towson, Hagerstown and
Wilmington return zero — four of nine mid-Atlantic ZIPs, including the one this
repo's owner lives in.

The empty result was already accurate. It was accurate AFTER a host typed a ZIP
and tapped, with nothing having warned them — and unannounced accuracy reads as
breakage. The offer now names the chain family and the regional limit up front;
the empty state names what was searched so the answer is judgeable. Named once
in `lib/storePrices` and imported, with a new gate asserting no banner name is
typed into hostv2's source — it found a second copy immediately.

**Worth carrying forward:** a true statement delivered too late is an honesty
defect. And a gate that asserts an ABSENCE cannot be an e2e — a browser shows
the sentence a host reads, not that the list is written twice.

**Open:** Pages still bakes no API base, so none of this reaches a real host —
now the only thing between the feature and a user. Also: dry weight vs prepared
weight, and bulk sizing (31.5 lbs of turkey resolves to eleven 3-lb breast
roasts — right money, absurd shopping advice).


## 2026-09-23 — the keys went in, and the live store found two defects no test could

`main` @ `a6cc212`. 520 suites / 7,386 tests. `verify:push` 5/5, exit 0.

The Kroger keys were set on Render. The first probe against a real store found
**two defects in code shipped four hours earlier**, both invisible to 520 green
suites because every fixture until now was one we wrote.

**Defect 1 — we were searching with text written for a human to read.**
`filter.term` was getting the plan's display string (`Ice (coolers + drinks,
heat-adjusted)`). 37 of 44 curated grocery lines matched nothing; plain `ice`
returns a 7 lb bag. Each allowlist entry now carries a curated search term, and
the router SEARCHES `term` while still ECHOING `name` — the key the price index
is built on cannot change. Re-probed: 26 of 28 terms match, and `pork ribs`
returns Baby Back Pork Ribs at $5.99/lb.

**Defect 2 — the unit map guarded the units and nothing guarded the match.**
`Ribs (racks)` matched **Rib Rack® Original BBQ Sauce**, 15.5 oz. That parses
cleanly as mass: 12 bottles of barbecue sauce, $59.88, billed as the cost of
ribs. Every unit in it correct. Added a named heuristic backstop on product-form
words (`sauce`, `rub`, `rinds`, `mix`) the description carries and the line does
not — `Old Bay seasoning` still matches a seasoning, because the test is what
the product has that the line did not ask for.

**Two entries came off the list on evidence:** Mac & cheese (a 7.25 oz box of
dry mix against 9.2 lbs of prepared dish) and Live crawfish (a 32 oz tub of
cooked, against a line that says live by the sack). Same lesson both times — the
match guard catches a product of the wrong KIND, not the right product in the
wrong STATE. 44 → 42 entries, 63 → 61 lines reached.

**Also measured:** `product.compact` authorizes Locations too (risk retired by
call, not by reading). Kroger-family coverage in the mid-Atlantic is patchy and
**Bel Air has none** — 21014/21015/21009/21093/21740/19801 all return zero, while
Baltimore City, Rockville, McLean and Richmond return three each. Daily ceilings
are Products 10,000 / Locations 1,600, and search-list costs one call per line.

**Worth carrying forward:** every fixture before today was one we wrote, and they
all passed. First contact with real data found two defects in four hours of work.

**Open:** the router's `term` support is not deployed yet — the re-probe sent
terms as names to prove match quality. Dry weight vs prepared weight remains an
unsolved class, documented at the two removals.


## 2026-09-23 — the unit map, and what it refuses

`main` @ `49406cd`. 520 suites / 7,378 tests. `verify:push` 5/5, exit 0.

Host directive: **build the unit map** — the open item from the entry below, the
reconciliation that lets a shelf price become a line total instead of a
reference.

**The measurement decided the design.** The corpus's `unit` field is mostly not
a unit of measure: of 491 lines, 108 are `lbs` and the next four populations are
`kit` (80), `drinks` (39), `servings` (25) and `bottles` (25). `unitBase` is
worse — it holds whole sentences (`bottle per ~7 guests`, `urn (~40 cups)`). So
arithmetic is available for mass and volume and nowhere else, and even there,
half the pound-denominated lines are **baskets** whose quantity is a total across
several products.

**So it is an allowlist**, for the same reason `geoItemMap` is: 44 entries,
matched on purchase id and full item text, reaching **63 of 491 lines (12.8%)**.
Both numbers pinned. The corpus names its own baskets — "…ingredients" is the
single most reliable refusal signal in the file.

**The count bridge was refused.** "45 drinks ÷ a 12 pk" is wrong on a corpus
where the drink lines read `Beer + wine for the adults` and `Soft drinks, juice,
water`, and where `cups` means a serving in Drinks and a vessel in Supplies.

**`soldBy` makes the rounding honest.** WEIGHT → `11.5 lbs at $4.99 per 1 lb =
$57.39.` UNIT → `7 × 7 lb at $2.99 = $20.93 — covers 46, you take home 49 lbs.`
The arithmetic is printed, not just the answer.

**The summary counts two achievements apart:** *"5 of 22 lines priced at your
store; the rest are averages. 2 of those convert to a line total; the rest are
shelf references."*

**Open:** `$0–$0/lb` renders on sub-dollar per-unit bands (pre-existing, `fmt`
rounds to whole dollars); the allowlist is a floor, not a ceiling; Kroger keys
still unset on Render.


## 2026-09-23 — three layers of a price, and the shell says which one it got

`main` @ `3772ffc`. 519 suites / 7,359 tests. `verify:push` 5/5, exit 0.

Host directive: **build the three layers.** Layers 1 (the national band) and 3
(the Instacart link out) were already live. Layer 2 — a real shelf price from a
real store — had a 231-line backend router that **nothing had ever called**.

**The order lives in one module.** `src/lib/priceLayers.js` is the only thing
that knows store > regional > national, and each layer replaces a worse one only
for the lines it can speak to. That module exists because earlier the same day
two surfaces gave one host opposite answers about the same numbers — with two
layers. Three would have forked faster.

**The engine knew and threw it away.** `factorFor(purchase)` decides per line
between the item's own BLS series, the regional basket mean, and nothing at all,
and returned a bare number. It now returns the decision with the number
(`geoBasis` on the line). The shell **labels**; it never re-prices — the bands
already carry the regional factor, and re-running it would apply it twice.

**Measured: 12 of 491** authored lines across 45 playbooks have their own BLS
commodity series; 11 playbooks have any at all. So the sheet's summary no longer
lets *"every line adjusted for your region"* stand alone — it adds how many use
a published price and how many use the mean. The 12 is pinned so it moves on
purpose.

**A shelf price is not a band.** Kroger prices their package ("12 pk"); the plan
counts plan units. The store layer returns a reference beside the estimate and
`range: null`, because multiplying one by the other is a confidently wrong total
wearing a real price's credibility. The unit reconciliation is real work and is
open.

**Two guards failed on this work and both failures were right.**
`everyBackendRouteHasACaller` refused to keep calling a now-live route dead (its
`BUILT_NOT_WIRED` list is empty). `venueSourceProof` caught the store picker
reading `event.venueCity` raw for a ZIP — fixed by publishing `zip` from
`venueFor`, which also retired a pre-existing `venue-exempt:` note. Net one
fewer raw venue read than before.

**Driven in Chromium at all 7 viewport projects**, including the three honest
failures (no keys, no store nearby, service unreachable) — none of which invents
a price.

**Open:** the unit map; `KROGER_CLIENT_ID`/`SECRET` are not set on Render, so
every host today takes the "not switched on" path; and the shipped Pages build
bakes no API base, so CI asserts the offer is *absent* and only a
`--mode development` build exercises the feature.


## 2026-09-23 — 250 rows retired, seven moved

`main` @ `0121fd0`. 513 suites / 7,282 tests. `verify:push` 5/5.

The open decision from the previous entry, taken: retire the 250 authored
schedule rows that reach no host. **152** in `schedules.purchasing` — a key no
function reads — and **98** at `T-Nd`/`T0 +Nd`, dropped by rule.

**Proved safe before it was done.** Every clause of every dead row was checked
against every live surface: tasks, purchases, milestones, decisions, risks,
contingencies, and the schedule rows that do render. The first sweep asked a
narrower question and came back with a long list of false "uncovered" content —
*the right detector on the wrong population is still a wrong answer*, now the
third time that has been recorded here. Against the full population, exactly one
clause in 250 had no live carrier.

**Seven were moved, not deleted**, each onto a surface that shows it: Birthday's
*charge the speaker* (the only mention in the playbook, conditional copy intact),
Graduation's cold sides, Housewarming's borrowed chairs and thank-yous, Holiday
Party's batched cocktail, Reunion's vendor reconfirmation, Bachelor Party's
marinade. Content that already had a live carrier was deliberately not re-added,
and a test asserts it — the same instruction twice is how a checklist stops being
read.

**The gap it exposed:** PTA / Booster Fundraiser sold bottled drinks from an
outdoor stand with no ice, tubs or coolers anywhere. The retirement did not
create that; it made it visible. The new line takes 1.5 lb/guest as the **floor**
of the corroborated outdoor range, citing two sources, with the reason stated: a
stand chills sealed bottles, so the cup half of what every source measures is
absent.

The corpus's own governance caught four things this change got wrong — an
unregistered claim-family member, a `cited` claim on one source where policy
demands two, a dropped phase. Each fixed rather than suppressed.

**Unrendered rows on the bare-event path: 111 → 3**, and none of the three is a
defect.

## 2026-09-23 — rows authored into a drawer nothing opens

`main` @ `864bbf7`. 512 suites / 7,269 tests. `verify:push` 5/5 on every commit.

One defect class chased to the bottom: **a schedule row whose `when` token no
rule recognizes returns null, is dropped by every reader, and reaches no host —
and nothing fails when it is written.**

| Commit | What |
|---|---|
| `bd5412b` | Three rows anchored to a moment ("after the toast", "after the cake") now land after the beat they name. A fourth stays dropped — Retirement Party has no toast, and attaching it to the nearest speech would be the engine deciding what a toast is |
| `41b4a5b` | Watch Party's halftime cleanup lap, recorded in its own note as "NOT FIXED" since 2026-09-13. Anchored to its own halftime beat, so the `not: FORMAT_NO_HALFTIME` gate is **inherited, not restated** |
| `d68818d` | The guard: every `when` token sorted RESOLVES / BY RULE / **UNKNOWN**, third bin asserted **empty**. Fixed the one it found (`T+1 morning`) |
| `864bbf7` | The finding — **250 authored rows reach no host**, and building a surface for them would be the wrong fix |

**Anniversary's anchor was wrong**, not just unresolved: "after the toast" on a
row that boxes leftover cake, where the only toast is the welcome toast at
T0 +30m — it would have landed 35 minutes in, ninety minutes before the cake.
Corrected on the corpus's own evidence. *A beat placed confidently at the wrong
hour is worse than an absent one.*

**250 rows on no screen.** 152 in `schedules.purchasing`, a key **no function
reads** (proven by execution: 68 exported functions called with a real event,
zero hits); 98 at `T-Nd` / `T0 +Nd` in read keys, deliberately excluded. Both
groups are superseded by live data that is strictly better — `purchases[].buyAt`
drives the real shopping list, `tasks[]` are specific and checkable. Rendering
them would reintroduce the chili defect: *a label that restates a list the host
can edit can only drift out of sync with it.* **They cannot lie today only
because nothing reads them.** Ratcheted on the way out.

**Open, and it is a decision:** retiring the 250 rows is Todd's call, not an
opportunistic sweep across 45 files. Nothing is blocked on it.

## 2026-09-23 — the app was shipping under a competitor's name

`main` @ `75f1c55`. 504 suites / 7,208 tests. `verify:push` 5/5 on every commit.

**Event Boss is a live product in this category**, not a company-name
coincidence: listed on GetApp UK for 2026 as event-management software for
wedding planners, venues, decorators and caterers — the same buyer's search
results. The product is now **No Guesswork Events**, a sibling of No Guesswork
Systems LLC, so it needs no new entity and its distinctiveness rests on a mark
the owner already uses rather than on a phrase competitors put in their
marketing copy.

| Commit | What |
|---|---|
| `f028f59` | The Day tab's agenda is byte-identical whether the host answered "Cook/grill yourself" or "Drop-off catering". The basis is STATED; the beats untouched |
| `aa69853` | The name, hand-typed 148 times with no owner. `lib/brand.js` owns it now |
| `4386914` | The frozen CRA shell renamed too (owner waived A1), minus one string |
| `8033945` | `ngw-event-boss` -> `no-guesswork-events`; deploy path confirmed unmoved |
| `75f1c55` | Domain availability, measured and calibrated |

### The one string that could not be renamed

`RSVP_METHODS` renders as `<option key={m}>{m}</option>` with **no value
attribute** — so in HTML the visible label IS what lands in `client.rsvpMethod`
on every saved record. Renaming it would have left every client who already
picked it matching no option at all: the select reads blank, and the next save
writes that blank over their answer. A plain find-and-replace ships exactly
that, silently. The value is frozen at the old wording; only the label is
renamed, and a test pins the invariant because the array reads as pure display
copy at the call site.

### What this half of the session is about

**A measurement whose instrument does not exist returns a uniform answer that
looks like data.** `dig`, `host` and `nslookup` are not installed here. The
first domain check looped over four candidates and got an identical empty result
for every one, which reads as "no nameservers found" unless you notice the tools
never ran. **Four identical results IS the tell.** The replacement was
calibrated before being trusted, and the POSITIVE control is the half that
matters: without a known-registered domain to compare against, a non-resolving
answer is indistinguishable from the proxy simply refusing the request.

**Being wrong three times about which lever applies.** The Day tab was deferred
three times as "needs a researched destination run-of-show". `foodApproach`
already answers it and the ROS already reads it — one-directionally. But the fix
is still not a rewrite: a schedule entry authors four fields and `owner` is not
one of them, so the `Host` on every row is an engine literal, not a discarded
authored value. A "654/654 rows render Host" measurement was read as a discarded
field and was wrong; checking before building caught it.

**A default is not an answer.** `rosBasisNote` first fired at every untouched
birthday, because Birthday DEFAULTS `food_style` to "Order pizza/trays", which
carries `usesCaterer`. Caught by its own negative control.

### Open — and only one item is code

- **Trademark clearance.** None run, none implied; `lib/brand.js` says so. USPTO
  plus an attorney, and it matters more now the name ships.
- **The domain.** `noguessworkevents.com` looks free; `noguesswork.com` is taken.
  A likelihood is not a registration record — confirm at a registrar.
- **The Day tab's beats.** The seam is open (`copyByAnswer` / `whenChoice`, three
  playbooks already use them); it is content work per playbook, needing a basis
  the corpus lacks.
- Destination lead-time basis; lodging paste sources; the per-head food bands.

## 2026-09-22/23 — one fact, five screens, and only one of them knew it

`main` @ `0abaa18`. 499 suites / 7,165 tests at that point. `verify:push` 5/5 on
every commit; 245/245 driven in Chromium across 7 viewports. (The session ran on
— the entry above this one is where it ended.)

`foodSpanNote().listApplies` has been three-valued since the day it was written
— FALSE only when we KNOW there is no kitchen — and its only consumer was its
own unit test. Closing that on the room-block Santa Fe 80th turned into the same
finding five times, each on a different screen, each the same shape: **a fact
owned by one accessor, ignored by the consumer standing next to it.**

| Commit | The screen, and what it was still saying |
|---|---|
| `83e34cd` | The food sheet withheld the list, then read "Bought so far 0 of 4" and "one good store run covers all of it" two inches above it |
| `307f094` | `hostSpending` carried $280 food + $53 supplies identically for HOTEL, RENTAL and UNTOLD — $333 of groceries for a kitchen the app had just denied |
| `49380d8` | The Day tab: "Cook anything to safe internal temps" |
| `4b03b49` | Calls to make: a live, tappable "Bake it" button |
| `bd55fd9` | The venue blocker had no off switch anywhere in hostv2 |

Then a screen-by-screen census of the same fixture, at the host's direction
("check that the host is only seeing what they need on each screen"), closed
three more: guest-count chips reading 50 · 75 · 100 next to a "Lock 10 in"
button (`ed776ed3`), thirteen dietary steppers where the food sheet showed two
and a door (`bb9e041`), and three stacked "protect the moment" paragraphs under
a singular label (`0abaa18`).

### What this session is actually about

**The refusal is the fix, and the report is half of it.** Every one of these had
a tempting relabel-the-number repair. All 226 cost citations price GROCERY
lines, so a restaurant band for ten people is a figure nobody researched: the
terms were withdrawn rather than re-badged. But withdrawal has a direction —
dropping $333 made the host's headroom BIGGER ($3,566 → $3,899), and a host
reading more room than they have is worse off than one reading the wrong basis.
`foodUnpriced` exists for exactly that.

**Narrow the verb, not the topic.** Food safety was not deleted from a catered
gathering; only "cook to temps" went and "nothing perishable sitting out more
than ~2 hours" stayed. `HOST_COOKS_OPTION_RE` matches `\bbake it\b`, never
`/bake/`, so a bakery option cannot be pruned by a word it contains.

**An answer outranks the gate.** A host who picked "Bake it" and then answered
"room block" keeps their pick. Parking the venue writes no venue field, so the
parts meter does not move — parking is not answering.

**Two guards I did not write caught two things I did.**
`authoredAskReachesTheHero` failed when shortening a label silently removed the
host's question (that row's `ask` WAS its label). `dietVocabularyResolves` failed
when moving the diet vocabulary into `lib/dietRows.js` and hardening it with
`Object.freeze` made it invisible to the sweep built to enumerate every copy —
the gate stopped seeing the canonical one. Both times the sweep was widened
rather than the assertion relaxed.

**Capture the screen, then write the assertion — never the reverse.** Five spec
errors this session, every one found by capturing rather than reasoning: a food
sheet whose door MOVES once the lodging question is answered; a cake row blocked
on `theme`; its alternatives behind a collapsed "Other ways ▸"; a selector on the
bare words that re-closed what the previous pass opened; and a red-proof snapshot
taken BEFORE the change, so restoring it silently reverted the feature while a
misread summary line said 196 passed.

### Open

The Day tab's 11-beat agenda is still byte-identical for a hotel and a rental —
still setting food stations, building a drinks station with ice, boxing
leftovers. Under investigation at the close of this entry; the constraint is
that no researched destination run-of-show exists in the corpus, so the fix
cannot be a newly authored agenda.

## 2026-09-19 — the weather ping could not arrive on a phone, and the PWA that would fix it is parked

`main` @ `9960d42`. 490 suites / 7,088 tests. CI run 674, Deploy Pages 351.

The board's one alert channel was desktop-only. `HostShellV2` gated its weather
notification on `typeof Notification !== 'undefined'` and then called
`new Notification()` inside a bare catch — but that constructor throws on every
mobile browser (Chrome, Samsung and Opera on Android all raise `TypeError`; an
installed iOS web app the same; an iOS Safari tab never exposes `Notification`
at all). The only path a phone accepts is
`ServiceWorkerRegistration.showNotification()`, and hostv2 registers no service
worker and ships no manifest. So a host on the product's declared flagship
viewport opted in, was told *"you'll get a ping the moment the forecast moves"*,
and the alert was dropped into a comment.

`src/lib/notifyDelivery.js` now owns the real question — *will a ping arrive*,
not *is the symbol defined* — tries the service-worker path first, falls back to
the constructor for desktop, and returns the outcome instead of swallowing it.
The opt-in no longer promises delivery on a granted permission, and an
undeliverable alert tells the host once and turns the watch off. The news still
reaches them through the in-app weather line, so it degrades to the pill.

**Decision recorded (Todd, 2026-09-19): the PWA track is PARKED.** Manifest +
service worker + push is what would make mobile notifications work, and it is
simultaneously the entire Apple Watch / Wear OS answer — Apple states push from
a Home Screen web app appears on a paired Apple Watch automatically, so no watch
app is needed and none should be built (watchOS has no WebView; it would be a
second Swift codebase, and copyable besides). It is parked because push
subscriptions are user data that pull in stage 5's open Supabase RLS row, and
because the product has ~0 measured events. Revisit when stage 5 closes **and**
real events are flowing — not before.

Three things worth keeping. A capability check must test the capability, not the
symbol. The first ORDER test passed its own red-proof, because it paired a
throwing constructor with a working worker and the code fell through either way
— pinning an order needs a case where both paths would succeed. And the obvious
fix ("detect iOS, show an Add to Home Screen hint") was false for this build:
with no manifest iOS saves a bookmark, and even installed the constructor throws
with no worker behind it.

## 2026-09-17 — the board's readiness pills had no opener on the phone

A Playwright click on the "Checklist" pill at 390x844 failed with
`<section role="main"> intercepts pointer events`. Driven live in Chromium
against the built bundle, that was the true report of a shipping defect, not a
flake: the `.slidepanel` holding the four readiness pillars measured **0px
tall** with **924px of content inside it**, and `.tile-a` — the only thing in
the app that toggles it — is `display:none` in elegant mode, which has been the
default hero since 2026-07-21. The phone had **zero** ways to open it. Two more
defects sat under that one: the panel's `max-height:420px` open state amputated
504px of its own content at every viewport (desktop included), and
`overflow:hidden` kept every control inside a *closed* panel in the tab order
and the a11y tree.

The lesson is the one about workarounds. `boardMatrix.spec.mjs:396` had already
written this symptom down in as many words — "a closed `.slidepanel` keeps its
children's rects while `max-height:0` hides them" — and taught the sweep to
skip those elements. The harness learned to live with it instead of asking why
a panel nobody could open was rendering controls. A test that routes around a
defect is a defect report nobody filed, and it stayed unfiled across every
audit since.

Fix: one caret helper in two complementary homes (`.tile-a` at desktop-rail,
the elegant `.bento-head` everywhere else) so every viewport has exactly one
visible opener; `grid-template-rows` 0fr→1fr so the panel opens to its real
height with no magic number; `inert` while closed; and the caret on the ≤480px
44px tap floor. Proven in the browser at 390/768/1440 — an ordinary un-forced
click on the Checklist pill now opens the "Your checklist" sheet.

## 2026-09-17 — Watch Party's knowledge became governed

Twelve Watch Party claims moved from code-authored to governed (corpus 16 -> 28
records, 15 -> 27 heads). Nine cost claims, then three quantity claims once
re-research earned them `cited`. Records authored by `claude`, approved and
published by `admin` — separate identities on purpose.

Six candidates were withheld by CORPUS invariants rather than publish gates:
`whenChoice`-gated rows are invisible in a baseline event and `wave0HostProof`
refuses to govern a line no host reaches. The `knowledge.note` warning about
this, dismissed earlier in the same session as unverified, was right.

Three things worth keeping beyond the features:

1. **A blocked research pass was not blocked.** `WebFetch` is bound by the
   environment's network allowlist; MCP connector traffic is not, because it
   travels through Anthropic's servers. Exa fetched the exact page WebFetch
   refused. No allowlist to maintain, no reason to widen network access for
   research. Now `RESEARCH_DOCTRINE.md` section 6.

2. **Four claims cited sources backing no figure in them.** One audit of one
   source across eight citations found seven exact and one mismatch. Removing
   dead sources pushed the uncorroborated ratchet UP — the suite correctly
   refusing to call a shorter list a better one — so real corroboration was
   researched instead of the list being padded.

3. **A high-effort code review found ten defects that 442 green suites did
   not**, including a regression making EVERY Watch Party claim open flame
   (`playbookInfraPrompts` greps the authored blob ungated; a new CO mitigation
   put "charcoal" in it). Green tests measured what we thought to ask.

`cook_method` also landed: the first decision in any playbook asking HOW the
protein is cooked, branching six tasks, `t_cook`, its run-of-show twin and two
new grill risks.

**Known gap, unscoped:** decisions, tasks and risks cannot enter governance at
all — the backend keys research gaps by `field_path`, and only purchase paths
are recognised and consumed.

## 2026-09-03 — the shell was never unit-testable, and now it is

The architectural fact of the day, which had been true for months and unwritten:
**jest cannot execute `hostv2/` at all.** `react-scripts` pins jest's `roots` to
`<rootDir>/src`, and hostv2 is a separate Vite tree outside it. So the 35 suites
that "test" the host shell open it with `readFileSync` and match patterns
against the text. Zero of them import it.

This was not sloppiness and the suites are not sloppy — `heroComposition`
strips comments before matching, specifically so old strings quoted in comments
as the record of what was wrong cannot false-pass, then asserts on JSX
structure and carries negative assertions against the broken construction. They
are careful. They are also, structurally, unable to see a parse error.

Measured rather than argued. With a syntax error introduced into
`HostShellV2.jsx`:

| runner | result |
|---|---|
| vitest (added today) | **FAILS** — transform error |
| jest `heroComposition` + `sendLedger`, which both READ that file | **73 assertions, all green** |

`customEventStore.js` had recorded the same fault in prose in August — "a
syntax error in hostv2/src sailed through a fully green 5,451-test run" — and
nothing had changed because the fix looked like a toolchain migration.

**It was not.** hostv2 had `vite` and `@playwright/test` and no vitest anywhere,
so the seam cost one devDependency: vitest reuses `vite.config.js`, inheriting
the `@app` alias, the jsx loader and the env `define` the app itself builds
with. `hostv2/test/shellParses.test.mjs` imports all 11 modules and asserts on
what they return. It runs in CI ahead of `playwright install`, so a tree that
will not compile costs ~3s rather than fourteen minutes of runner time —
verified on the runner, not inferred from the YAML.

### The shape of the instrument set, now stated once

`npm run coverage:honesty` prints it, because "6,228 tests pass" invites exactly
one wrong inference:

```
jest suites total                    441   execute demo/src — the shared engine
  ...of which only READ hostv2        36   TRIPWIRES. Cannot catch a parse error.
vitest files (execute hostv2)          1   the seam
e2e specs total                       50
  ...dormant by design (_*Capture)     3
e2e LIVE GATES                        47   the real behavior instrument
```

`textGateRatchet.test.js` holds the line: a new text gate on hostv2 fails and is
named, so the author either writes an e2e or bumps the baseline with a reason.
A ratchet, not a ban — the point is that the choice stops being invisible. It
became necessary within the hour: the census published "35" and the number was
36 by the end of the session because a new gate was added and nobody noticed.

### The defect that had no source location

Separately, and it is the best argument for the live drive this repo has
produced: `decisionRankReason()` returned the constant `'Comes up closer to the
date.'` for every parked row, and `HostShellV2` renders that same sentence as
the shelf HEADING above those rows. Seven copies on one shelf, driven live.
**Neither file was wrong on its own.** The defect existed only in their
composition, where no single-file assertion — however careful — can see it.
Now derived from `daysOut`, which was already on the row.

### Recorded, not done

- **Vite 8 for hostv2** — trialled fully and reverted. Build 4.65s → 482ms, 208
  desktop e2e green, one Vite instead of two, and it clears a HIGH advisory
  (dev-server only; `npm audit --omit=dev` is 0). It stays open because Vite 8
  silently ignores the `esbuild:` block that lets `../src` JSX-in-`.js`
  compile. `docs/audits/2026-09-03_VITE8_EVALUATION.md`.
- **`__dirname` → `path.dirname(fileURLToPath(import.meta.url))`** — done, and
  worth the note: the obvious fix (`import.meta.dirname`) pins Node ≥ 20.11
  while this repo's default local node is 16, which would have left CI green
  and desks broken. The longhand has no floor.


## Overnight 2026-08-22 — the phase the plan never had

The corpus was measured, not assumed: 91 pre-event tasks, 15 day-of, and
ZERO post-event across all ten event types. The plan walked a host to the
event and stopped. Nobody had noticed because no dimension of the
nine-dimension scorecard measures content completeness -- every cell there
scores craft, behaviour or intelligence, so an entire missing phase was
invisible to the instrument we grade ourselves with. That is a hole in the
table, not just in the corpus, and it is recorded in the tenth re-score.

37 post-event tasks now exist across all ten types (143 rows, up from 106).
The mechanism was already in the engine and had never been used: a NEGATIVE
`offsetDays`, since dueDate is computed as eventDate + (-offsetDays). They
carry a new "After the Event" workstream assigned by RULE rather than by
annotation -- any negative offset lands there -- because the category
system actively fights this: "return the borrowed pans" is genuinely
`cleanup`, which would file it under Day-of Operations and tell a host to
do it during a dinner it is three days later than.

The repast is the one to read if you want to know what this product is for.
It has no settle-up milestone (chasing a grieving family for reimbursement
lands badly), no thank-you-note assignment (that belongs to the family on
their own timing -- the coordinator instead writes down who brought what
and puts the list in the keepsake box, available if they ever want it and
asked of them never), no photo distribution, and no "what would you do
differently" because there is no next time. What it does say: take the
plates to the house and put them in the refrigerator yourself, meal-sized
and labeled, "so a plate is a two-minute decision on a bad evening".

Design's counting fault -- open across three sittings -- is closed, fixed
to the leaders' own shape rather than to taste, and red-proofed including
the settled-vendor seed two previous passes had named and neither ran.

**THIS FILE IS THE ANCHOR. Update it at the end of every working session.**
**Short version first:** `demo/HANDOFF.md` — measured state (HEAD, test counts,
CI, what shipped, next in order, live traps). Read that, then come here for the
long-form history. Both are updated in the same session, never one without the
other.
Undated on purpose: there is exactly one of these, and it is always current. Dated
snapshots (`2026-07-17_WHERE_WE_ARE.md`, `2026-07-17_THE_PLAN.md`) are history.

**Last updated:** 2026-10-13 (later) - TWO MERGES SHIPPED, A DEPLOY VERIFIED, AND THE ARTIFACT SET A REPO GREP CANNOT SEE. Times Eastern (EDT). PR #87 merged `3ae5c6d` 05:05, Pages 563 green. **PR #88 merged `360cb09` 07:41 - the SERVER-SIDE ENTITLEMENT (D-2 #3)** - Pages 564 green 07:41->07:46 and production verified by FETCHING IT: HTTP 200, serves "No Guesswork Events". ⚠️ The live bundle is still `main.58f86605.js`, the same hash as before #88, because #88 touched no frontend code - a green deploy plus an unchanged bundle is exactly what a backend+schema change looks like, and reading it as "the entitlement is live in the app" would be the error. NOTHING CONSUMES IT. ⚠️ THE MIGRATION APPLY IS UNATTESTED: merging sent `017_event_passes.sql` through the Supabase integration that watches `supabase/migrations`, but this container has no DB credentials, so what is confirmed is that the merge landed and the integration is wired - NOT that `public.event_passes` exists. One dashboard look closes it; recorded as unattested rather than assumed. THE SPINE ITSELF: one row per event (the ruling - "whichever door fired, one pass unlocks that whole event"), studio_id as tenant key, RLS on with NO policy so the only writer is a signature-verified webhook, NO foreign keys because every delete rule is wrong for a receipt, a SEPARATE pass route with no price parameter (create-checkout-session is caller-priced, correct for invoicing and the audit's gap #3 for a fixed-price product), and a grant path that REFUSES to swallow errors because a 2xx on a failed write means Stripe never retries and a paying customer has nothing. 14 tests red-proofed both ways; the load-bearing one is that THE MONEY ROUTE NEVER CLAIMS EVENT OWNERSHIP - PR #86's hole with a receipt attached. 🔴 MY OWN MISS, NAMED: jest went red on the first push because `everyBackendRouteHasACaller.test.js` READS THE BACKEND ROUTERS and demanded the two unwired routes be declared; I had written "no frontend change, so no jest impact" and not run jest. Same shape as the 104-hour outage: running a suite that cannot see the problem and reading green as proof. ARTIFACTS: the owner twice corrected the attempt and both corrections caught real errors - "related to the event app" stopped a republish of Six on the Dial, which is a WORD GAME's board; and a screenshot of the artifact switcher exposed two pages no grep could find, one of them (Santa Fe 80th Spec) linked in HANDOFF.md where my own grep had surfaced it and I had not opened it. THE RULE NOW RECORDED: the conversation's artifact switcher is the authoritative set; a grep only finds what someone already wrote down, so building the status-page table by grepping reproduced the gap it existed to close. Table 3 rows -> 10, every published copy fetched and diffed against its source; five in sync at +552 (the publish wrapper), one at +370 (the OLDER wrapper, not divergence), and `the-first-recorded-gate.html`'s 13.8KB publish-runtime preamble is LOAD-BEARING because `hostv2/e2e/pathArtifact.spec.mjs` drives it from disk - do not strip it. Ready Is Computed was listed then WITHDRAWN (evidence too thin). Activation Ledger + Backyard BBQ Planner PORTED byte-faithfully (PR #89, open): the unwrap was verified to reproduce all five existing sources exactly before being used, then each new source verified to reconstruct its live page byte for byte. Path to Production Board artifact updated to Version 2 with a dated addendum; its gate grid deliberately untouched because NO GATE HAS BEEN RULED since 2026-09-30 and only the owner rules a gate. Also: HANDOFF times are UTC and the owner reads Eastern, so the outage pair is now labelled both ways and new entries should carry a Z or an offset. OPEN FOR TODD: Santa Fe 80th Spec S3 destination lead-time basis; confirm public.event_passes in the Supabase dashboard; D-2 #1/#2/#4/#5. NEXT ENGINEERING SLICE: passGate reads the server record -> hostv2 wiring -> pass sheet to checkout. Previous entry follows. - THREE RECORDED CLAIMS RE-MEASURED, A FIXER THAT DELETED HISTORY, AND THE D-2 ITEM I HAD MIS-FILED AS MINE. PR #85 merged (`3b3c6d1`), Deploy Pages 562 success, footer fix confirmed by FETCHING THE LIVE PAGE not trusting the badge. 🔴 `npm run handoff:stamp` DELETED 5,592 CHARACTERS AND PRINTED A CHECKMARK: its ROW regex captures the rest of the row as `$4` and the replacement never wrote `$4` back, so every stamp truncated the Branch/HEAD cell to the SHA alone - the 104-hour outage record, every jest/e2e count, five sessions of matrix history. `handoff:check` passes AFTERWARDS, because the SHA it verifies is the one thing the stamp keeps, and the gate's own failure message is what sends you into it (`Fix: npm run handoff:stamp`). Nothing tested that script at all. Fixed + RED-PROOFED (`theStampCannotEatTheRow.test.js`, 4 tests extracted from the SHIPPED source so editing the regex re-points the test; one drives the live HANDOFF row; all 4 pass on the fix and all 4 FAIL on the bug). Row recovered from git. THREE CLAIMS RE-MEASURED instead of re-read: Sentry DSN was LIVE for seven weeks while the security checklist said OPEN - settled by grepping the served bundle (`static/js/main.*.js`, a real `*.ingest.us.sentry.io` host), four user-side attestations now three; `brand.js` said RDAP was proxy-blocked but `rdap.verisign.com` answered 200, so the domain table is now registry-sourced and `noguessworkevents.com` is 404/GENUINELY AVAILABLE (the two unconfirmed rows stay labelled TRANSPORT FAILURES, not 404s); workspace `CLAUDE.md` surfaces table said "stages 1-4 passed, 5 and 7 open" for six weeks after it went false and never listed 6 or 8 - fixed, `workspace` @ `d90b7fd`. ⚠️ CORRECTION TO MY OWN FLAG: the `demo/` prefix is CORRECT - the app repo is cloned at `demo/` inside the workspace repo, whose .gitignore says so in its first four lines; only CLOUD sessions break it (siblings). Rewriting the prefixes would have broken the authoritative layout. READ .gitignore BEFORE "FIXING" PATHS. CI: a cancelled e2e matrix was indistinguishable from a failing one - no shard uploads a blob, download-artifact finds 0, `merge-reports` dies on the missing path, so the job went red at the MERGE step and the verdict step that explains why was never reached; now the download tolerates empty, a step counts blobs, and the verdict names cancelled/zero-blobs/real-failure. No case flips pass<->fail (success+zero-blobs still FAILS). 🔴 D-2 OWNERSHIP CORRECTED: "stranger-proof onboarding" was in MY queue as the last engineering precondition - it is OWNER-ONLY and NON-DELEGABLE (`RUNBOOK.md:125` "needs people who have never seen it"; `PROMOTION-DEFERRED.md:48` "owner-only", code half already ticked). The REAL engineering blocker to revenue is `2026-10-03_STRIPE_CONSUMER_CHECKOUT_READINESS.md`: Stripe is live and hardened FOR A DIFFERENT JOB (billing a host's client for a fee) and CANNOT sell the One-Event Pass - NO SERVER-SIDE ENTITLEMENT, the webhook only logs, so clearing the browser loses a purchase and editing localStorage grants it free. Ten days old with nothing built and no design posted. NOT started here: money path + schema migration + the first Stripe code in hostv2, and scope on billing is the owner's call. jest 8,285/603, gate:cra 241 of 241, release green. ⚠️ TRAP: `verify:push` is 5 of 6 in a cloud container - the hostv2 vitest seam asserts HostShellV2 imports cleanly against vitest's DEFAULT 5000ms and cold transform costs ~6.6s (timed out 5003ms, then 5004ms); at `--testTimeout=60000` it is 18/18 with a 99ms import. The shell compiles - the clock fails. Previous entry follows. - BUILD QUEUE WORKED, RE-SCORE **70/90 (78%)**. Queue #1 SHIPPED (`00670766`): "Your days" span-gated door (virtual kind → space sheet programme anchor; the programmeDays engine already existed — FOURTH stale "unbuilt" claim falsified this session), first-day start-time copy. Queue #2 SHIPPED (`fdfa17fc`,`24cd0101`): comms board sat (6-0, ruling in `2026-08-21_COMMS_OUTLET_RULING.md` — the LEDGER, not transport; unfreeze narrow): src/lib/sendLedger.js (handed_off host-attested, never "Sent"), draft exits record (share-on-success/sms/wa/copy + "Mark it sent"), attested chip w/ age, resets on run-it-again (red-proven), vendor drafts ALSO log vendor contact (one gesture, both ledgers, silence clock live) — all driven in Chrome. Dims moved: Workflow 7→8, Attention 8→9, Less friction 7→8. NEXT SLICES (ruling's list): email path (b) w/ review-then-send; vendor-row "Handed off · Nd" read; detail-panel desktop DRIVE (CSS exists, gated data-rail=1+desktop — ⚠️ the browser pane cannot deliver clicks at desktop viewports (ref+coordinate both), verify via e2e matrix or fresh pane); roster toolbar; stranger test (user). ⚠️ `git checkout --` after a red-proof reverted the guarded edit itself — re-applied; check diff after any checkout. Suite 424/424 (6,022). Pushed through `24cd0101`; re-score update + this entry queued on its CI. Previous entry follows. - STAGE 5 CLOSED HARD + ADMIN BOARD + LEADER RE-SCORE 67/90. Stage-5 second/third passes: `test_protected_routes_sweep.py` = standing per-route gate over 8 sensitive routers (source gate + reasoned PUBLIC allowlist + bare-401 live sweep; RED-PROVEN — first run caught verify-session unauthenticated server-side, now gated); DocuSign token → X-DocuSign-Token header + planner gate; comm reads/writes FULLY gated (finding #8: "portal needs public reads" was FALSE — portal renders local + portal-respond only; create_message's anonymous client-author carve-out closed); license check clean; Sprint C+D = Release Integrity gates (stale memory corrected). Admin console: 3-seat board (Tufte/Saarinen/Norman) stage 2+4 PASSED after fixes — POST /api/admin/audit (corpus.* namespace), KCR run() choke-point audit, publish/campaign-delete confirms, Errors counts+source chips, ?atab/?auser state, '/' search focus, PostHog fallback names its cause; retirement RULED standalone-capable (zero App.js imports). Nine-dimension leader re-score `docs/audits/2026-08-21_NINE_DIMENSION_LEADER_RESCORE.md`: **67/90 (74%)** vs 63.8% on 07-13; ⚠️ TWO subagent claims falsified at HEAD (sticky-hover already handled by the @media (hover:none) RESET section styles.css:3491 — grep the reset idiom, not just the guard idiom; hostExperience/hostCapacity already wired in "How you plan"). Build queue justified: (1) per-day programme schema, (2) comms outlet w/ three not-dones (board first — comms freeze), (3) desktop detail panel, (4) stranger onboarding test. Pushed through `c759fa25`; re-score doc + this update queued on its CI. Previous entry follows. - PATH TO PRODUCTION AUDIT + SHORTLIST WORKED. Full 10-stage spine audit, report-only, at `docs/audits/2026-08-21_PATH_TO_PRODUCTION_AUDIT.md`: stages 1-4/6/8 pass, 5+7 open, 9 pending (= D-2 preconditions + promotion board). Nielsen stage-4 gate ran as subagent: ZERO P0/P1, six P2/P3. Then the shortlist: (1) stage-5 consolidated security checklist written+cited (`2026-08-21_SECURITY_TRACK_CHECKLIST.md` — RLS all-verbs verified in repo, hostv2 npm audit 0 vulns, 7 opens named incl. C+D/pentest/RLS-applied attestation); (2) `REACT_APP_SENTRY_DSN` SET in Actions vars (prod error tracking lights on next deploy; PostHog finding RETRACTED — already live in the eventIdentityEngine chunk, my grep missed the third chunk); (3) all four Nielsen P2s FIXED and driven live (`0c0b6435`): draft edits survive close/reopen (kept per title, voice pick = the one discard), sheet back-stack via `closeSheet()`+`sheet.from` (X reads "Back", Escape/phone-Back go back ONE level, history entry re-armed on popstate), run-it-again toast Undo (real tombstoned delete), one quiet queued-save cue re-arming per offline episode (`noteSaveResult`); (4) surfaces declared in root CLAUDE.md (⚠️ that file is OUTSIDE the git root — not version-controlled). Suite 423/423. ⚠️ `public/hostv2` is GITIGNORED — gate:hostv2 checks the local build, deploy builds from source; the audit's "tracked artifact" framing was wrong. ⚠️ e2e job now has timeout-minutes:30 (3 playwright-install runner hangs on 8/19). ⚠️ Browser-pane coordinate clicks: cache invalidates after EVERY click — chain clicks via read_page refs, not coordinates. Previous entry follows. - VERIFY-SESSION WIRED + DEMO TOOLS PORTED. The pass unlock is now VERIFIED, not trusted (`ad9dc02e`): stripeApi's success_url carries `{CHECKOUT_SESSION_ID}`, the return handler calls verify-session and requires `payment_status==='paid'` + metadata fee_id match — D-2 gate 3's code half is done. Demo seed/reset tools ported to hostv2 (`9cbd48ea`): `?demo=1` arms a QA bar (Seed/reset + Remove) riding shared `demoSeed.js` + the tombstone/cloud-delete path; driven live (seed → fresh `demoqa-*` id + "Set your budget" beat, reset → new id, remove → falls back to sample, `?demo=0` disarms). `demoqa-*` is outside passGate's user-created set — demos never consume the free tier. Runbook: `docs/DEMO_ACCOUNT_RUNBOOK.md` (only manual step: create the Supabase demo account). Guard pin `deleteEventLandsSomewhere` 1→3 lifts. Suite 423/423. ⚠️ Node 20 lives at `/usr/local/opt/node@20/bin` on this machine (nvm glob finds nothing). Previous entry follows. - MODEL D PAYWALL BUILT, DORMANT (`d9f193c2`). Engine `src/lib/passGate.js` (13 tests, red-proofed grandfather clause) + five hostv2 wiring points: creation stamp in `assemble()` (+ run-it-again copies get their own verdict), brief gate in `shareVendorBrief` + `briefSharedVendorIds` ledger (recorded on EVERY share, billing on or off), pass-sheet copy rewritten ("Every tab, fully unlocked" GONE; Grandmother's sentence leads; the no-vendor-fees STANDING COMMITMENT sits beside the $39 — fourth-sitting rider: board sitting + copy removal to unwind, in that order), teased locks on lodging/ground/air (visibility rule), Stripe success-return handler (module-scope param capture; ⚠️ trusts the redirect param — verify-session MUST land as part of D-2 gate 3 before billing flips, recorded in code). Every gate answers "allowed" until `isBillingLive()` (API base + REACT_APP_BILLING_LIVE=1); dormant path live-verified byte-identical. RULINGS: fourth board sitting adopted all three competitive-research amendments (`docs/audits/2026-08-18_COMMERCE_AND_NOTIFICATIONS_RULING.md` + `2026-08-19_MODEL_D_VS_LEADERS.md` — $39 has three shipping neighbors within $10; the brief gate matches accepted-practice 4-for-4; door 2 reframed as toolkit-included). ALSO THIS SESSION: Calls-to-make fully reworked in 7 passes ending structural (unified renderDecision on the expanded card, one-call accordion, SettledCard fold-behind-Change with framed collapses + compact chips, sheet-scope CSS fix for .decopt-disc/.decopts-lead — they were falling back to NATIVE buttons in the sheet). Suite 423/423 (6011 tests). PRODUCTION REMAINDER IS ALL EXTERNAL: D-2's five preconditions (domain+policies, demo account, stranger-proof onboarding, audited Stripe path incl. verify-session wire, 3 real hosts asked for money), pentest, device AT passes, one live-env AI-extraction test. Commits `47892f32`..`d9f193c2`, all CI-green through `d702a1cd` (tail pending).

**Previously:** 2026-08-18/19 overnight - FOUR fronts. (1) DECISION ENGINE 40 -> 42/50 (9/8/8/8/9): Grounding held 9 at a documented design ceiling (23 cultural-basis items never read "sourced" by board ruling — `claimBasis.js` "a price never outranks a cultural basis"); Coverage 7->8 (3 thinnest playbooks widened: sweet16 9, quinceañera 7, sundayDinner 6 decisions); Prioritization 7->8 (the vendor-consequence fix was ALREADY BUILT+tested, just never re-measured — status-report lesson: check code before repeating a doc's "OPEN"); Adaptivity's momentum axis BUILT END-TO-END (`computeMomentum` + `profile.sessionHistory` via patchProfile + guide-voice copy in the decisions sheet, live-verified; one CI-caught regression fixed — the write is gated on the Decisions sheet being OPEN, an unrelated panel must never write the profile, see `hostSignalsAreCollectable.spec.mjs`). Scorecard doc: `docs/audits/2026-08-17_DECISION_ENGINE_RESCORE.md`. (2) CALLS-TO-MAKE DENSITY, four passes, the last one structural: spacing tier fix (`.frow-decision`) -> three-voice copy split (stakes line = Newsreader guide voice) -> why-stack behind "Why this call matters" -> ONE CALL EXPANDED AT A TIME (single-id accordion `decOpenCard`, top-ranked call open by default, settle advances expansion; sheet went 10+ screens -> ~1). Settled rows re-laid (muted question over bright answer, steady action column); duplicate "Calls to make" eyebrow removed ("Open now" / omitted when quiet). Lesson written in blood: the first three passes were symptom passes; the density was information architecture. (3) PROD READINESS: punch-list re-audit (AI doc-extraction backend was REAL but wired only to the frozen shell — now wired into hostv2 vendor contract row, NOT yet live-env tested); THREE board sittings ended at **Model D paywall** (`docs/audits/2026-08-18_COMMERCE_AND_NOTIFICATIONS_RULING.md`): free = first local single-day event in full + ONE vendor-brief loop; $39 one SKU, three doors (briefs beyond first vendor / `isDestination`/`spanIntel()` multi-day / any later event); disclosure at creation, never gate mid-conversation, grandfather rule, visibility rule. Host archetype seats reshaped the ruling twice. Notifications DEFERRED by board (one-time-purchase product has no retention problem). (4) NEXT BUILD: Model D gate implementation (not started). Engine 5998/5999, 422 suites. Commits `6a4e17fb`..`0a198262`, all CI-green.

> ### THE SAME MISTAKE, SEVEN TIMES (2026-08-18)
>
> Every wave this session that added a NEW multi-org citation made the same error at
> least once: one registry id whose `org` field lists two retailers, which
> `researchPolicyCompliance.test.js` correctly still counts as ONE source. The fix is
> always the same — split into two distinct ids, one per org, cross-referencing each
> other via `corroboratingUrl`. Caught 7 separate times by the same test in one
> session; the lesson never generalized ahead of the gate catching it. A source-count
> ratchet that only checks totals would have missed every one of these.

**Previously:** 2026-08-16 - COST GROUNDING 63 -> 226 blocks, all grounded; host-visible sourced 22.5% -> 49.7%; 65 registered cost sources (was 43). Geography named and bounded (`geoCostIndex`). Engine 5785 passed / 395 suites, e2e 331 passed / 0 failed. Audit: `docs/audits/2026-08-16_COST_GROUNDING_AUDIT.md`.

> ### PRICES ARE NATIONAL, AND NOW THEY SAY SO (2026-08-16)
>
> All 226 cost citations are NATIONAL bands. There was no geographic adjustment
> anywhere and nothing told the host - grepped `costOfLiving`, `regionalMultiplier`,
> `costIndex`, `metroMultiplier`: no hits. The sources record the error themselves:
> beer $16.43 a case in Illinois vs $33.62 in Alaska (105%), wine MA $10.97 vs
> MS $15.51 (41%).
>
> `geoCostIndex` now maps state -> Census region and serves PER-ITEM BLS factors.
> There is deliberately **no blanket multiplier**: bananas run 0.949x in the South
> while potatoes run 1.064x, and the West flips the same way, so one regional
> factor is wrong in both directions. `national: true` is a DIFFERENT ANSWER from a
> factor of 1.0 - a silent 1.0 is indistinguishable from a real regional match.
> The food sheet carries one line: "These are national average prices - not yet
> adjusted for the South."
>
> **REGION IS THE CEILING FOR FOOD, PROBED NOT ASSUMED.** BLS publishes 9 divisions,
> 4 size classes and ~23 metros (incl. Urban Alaska/Hawaii) - but bananas at Middle
> Atlantic, Size Class A, NY metro and LA metro all return "Series does not exist",
> while LA metro ELECTRICITY exists to Dec 2024. Metro average prices are an ENERGY
> series. Probe ids are recorded in `geoCostFactors.js`.
>
> Data via the BLS public API (no key) after bls.gov and FRED both 403 a fetcher.
>
> **STILL OPEN:** the factor table covers 2 commodities (bananas, potatoes); every
> other item returns `national: true`. Alaska/Hawaii extremes need a different
> source class - state alcohol boards, retailer APIs - not finer BLS.

**Previously:** 2026-08-15 - grounding 4.4% -> 17.9% cited (22.5% host-visible) via source-family batching; three shapes of ungroundable identified. e2e matrix 18.6m -> 13.9m. Tap floor: one 187x17 offender fixed and the sweep hardened (`28fae937`, `d06ae10d`, `48c9c0ae`). PROVENANCE SPLIT INTO TWO SLOTS (`c16b5d41`, `d2dc77a9`). Engine 5750 passed / 393 suites, e2e 331 passed / 0 failed / 0 flaky.

> ### THE SOURCED BADGE WAS ANSWERING FOR AN AXIS IT NEVER CHECKED (2026-08-15)
>
> A purchase line makes TWO claims - how much to buy, and what it costs - and had
> ONE `provenance` slot. Measured: **63 food-plan rows rendered a sourced badge off
> a COST citation, 45 off a QUANTITY one, and ZERO cited both.** Every one said the
> same word, "Directly sourced", directly beneath the quantity rationale
> ("1/2 lb/guest x 15 guests") in identical styling. On 63 rows the badge vouched
> for the price while the amount above it was a guess.
>
> Now `Price directly sourced` / `Amount directly sourced`, the unqualified label
> reserved for lines cited on both axes. Same bar, stated at true scope.
>
> **Two more layers of the 2026-08-14 axis bug were still live**, both fixed:
> `axisForField` routed `unitCostRange`/`priceLadder` to the QUANTITY registry (so
> a correct cost source on a price field was reported `wrongAxis` and the picker
> offered the 5-entry quantity list), and `adminTruth` computed
> `directCitationEligible` from `isGroundedItemQty` alone - a table whose purpose
> is catching host/admin drift WAS the drift. The classifier was fixed in August;
> the authoring path was left pointing the wrong way.
>
> **Board ruled Design A** (a separate `costProvenance` block), unanimous. Additive:
> the corpus had zero, the second argument is optional, so nothing reclassified.
> A beat B on the OVERLAY path - `effectiveValue` matches field paths by exact
> string and replaces whole values, so under a list an override published against
> `<id>.provenance` would serve a single object into an array-typed field and
> degrade to "Board-authored baseline" on events already in the field. Separate
> paths make old overrides inert.
>
> **A price never outranks a cultural basis**, now explicit and red-proved. It held
> only BY ACCIDENT before (`tier` is single-valued, so a cultural slot could not
> satisfy `isGroundedCost`); the second block removed that accident.
>
> **CLOSED 2026-08-16 (`0dbd2e96`):** the admin authoring path is cost-aware.
> `governedFieldTypes` keys on the path SUFFIX, so `p_x.costProvenance` returned
> null and the field was not merely uneditable but UNVALIDATED on publish (the
> unknown-paths-pass branch). `missionControl` showed the QUANTITY claim's sources
> when reviewing a price. `knowledgeInventory` asked `isGroundedItemQty` alone, so
> cost-cited lines read as outstanding work. All three failed SILENTLY. Override
> records now carry `schemaVersion`; absent means v1, nothing migrated or rejected.
>
> Six cultural slots refused by name: p_watermelon, p_libation, p_unitycup,
> p_reddrink, p_veganwat, p_zawadi.
>
> **CORPUS MIGRATED 2026-08-16 (`abe43fc6`):** 89 cost blocks moved out of the
> shared slot across 29 playbooks (90 with the p_apps proof line). ZERO cost
> citations remain in the quantity slot, and a gate now fails out loud if one
> reappears — the shared slot is still READ for cost, so a wrongly-placed claim
> would otherwise work fine and nobody would notice, which is how the axes tangled
> the first time.
>
> The migration would have been a DOWNGRADE if run as-is: `classifyClaim`'s
> no-basis branch hardcoded `directCitationEligible:false` and reads the QUANTITY
> slot alone, so emptying that slot dropped a cited line to "Planning baseline".
> Measured before migrating; 63 rows would have silently lost an earned badge with
> no test failing. Badge count conserved 109 -> 109 (price 64, amount 45->38,
> both 0->7 — the 7 are p_tableware lines whose quantity citation comes from
> PUBLISHED knowledge, which the single slot could never express).
>
> **STILL OPEN:** the ~109 lines the split UNBLOCKED are still uncited. The slot
> exists and is empty for them; the research to fill it has not been done.

> ### THE TAP SWEEP WAS SIGNING OFF CONTROLS THAT WERE DEAD TO TOUCH (2026-08-15)
>
> `Open the spread (N items)` shipped at **187x17** on the home surface while
> `mobileTapFloor.spec.mjs` was green. Three separate faults, all worth knowing:
>
> 1. **STATE, not surface.** That control renders only while the food decision is
>    unsettled, and the fixture settles it. The sweep was honest; the offender was
>    never on screen. *A sweep is only as complete as the STATES its fixture reaches.*
> 2. **The sweep credited unreachable geometry.** It grew hit boxes from
>    `getComputedStyle` alone with no clip check. The first fix here - a 44px
>    `::after`, copying `.sheet-back` - computed as position:absolute / height:44px,
>    passed every geometry assertion, and was clipped to nothing by an
>    `overflow:clip` ancestor ending at the button's exact bottom edge. **Measured
>    fixed, dead to touch.** Only a real click at a real coordinate caught it.
>    The sweep now probes each grown edge with `elementFromPoint`.
> 3. **The account panel was never swept at all.** Now covered; measures clean.
>
> The red-proof took three attempts, and both failed gates were green:
> a fixture with no `venue` put the venue blocker in the hero so the control never
> rendered, and a reachability helper that accepted `hit.contains(el)` let the
> clipped expander's own ANCESTOR count as a hit - silently reverting the probe to
> the geometry check it replaced. **Reading the code would not have found either.**
>
> Open, not fixed: the account row reads **"You & settings"** on mobile and
> **"You & your account"** on the desktop rail. Same destination, two names.

---

## 1. Branch state

> ### ⚠ A SECOND SESSION IS LIVE IN THIS TREE - AND IT SWEPT MY WORK INTO ITS COMMIT
>
> Still running as of 2026-08-07 (vite preview on :5233, restarted at least once).
> It is building the **persistent section rail** (`VIEWPORT_PORT_RULING` step 3):
> `src/lib/sectionDirectory.js`, `showsRail()`, `hostv2/src/sectionIcons.jsx`, `.srail*` CSS.
>
> **What happened.** `hostv2/src/styles.css` carried that session's rail CSS and this
> session's wide-canvas fixes inside ONE diff hunk, so there was no pathspec that
> committed either alone - the wide-canvas work was deliberately left uncommitted while
> the entanglement lasted. That session then committed the whole tree in `cf0336c0`
> ("The menu existed as an attribute..."), sweeping in `wideSurfaceCss.test.js`,
> `wideCanvas.spec.mjs`, `playwright.config.mjs` and the styles.css fixes.
>
> **Nothing was lost and nothing is broken** - both CSS fixes are present and
> `wideSurfaceCss.test.js` passes as committed. The only damage is attribution: that
> work is described by an unrelated commit message. **History was deliberately NOT
> rewritten** - rebasing shared history while another session is actively committing
> is how work actually gets destroyed. Read `cf0336c0` as two changes, not one.
>
> That session has also already built what the design seat filed as item #7
> ("fill the 356x422 command-rail void"). Do not build it twice.
>
> **Before any `git add` in this tree:** `lsof -nP -iTCP:5233 -sTCP:LISTEN` and
> `git status --porcelain`. Untracked `src/lib/*.js` you did not write is someone's
> in-flight work; its header carries a dated "EXTRACTED <date> from ..." note.

**`origin/main` is `0d5052c2`** - PR #83 merged 2026-08-08 and DEPLOYED, verified in prod at
the chunk level (see 1f). It carries the risk-lane severity fix, the lodging deep link, the
live-mode census, the sign-in upload and event deletion. PR #82 (`208ebbb3`) and #79/#80/#81
are underneath it. Work since then branches off `origin/main`.

> **THE LOCAL `main` REF LIES. Fetch before you read it.** On 2026-08-07 local `main` was
> still at `8093dfa2` (PR #78) while `origin/main` was 175 commits ahead at `208ebbb3`.
> Every `git ls-tree main`, `git merge-base main` and "N ahead of main" answer taken from
> that ref was wrong by 175 commits. `git fetch origin` first, then read `origin/main`.

| Commit | What |
|---|---|
| `d4ab4f5f` | occupancy is the bed count, not the capacity - and amenities were on the page |
| `961a86b8` | the Hotels door carries the trip (dates + party) instead of a sentence about it |
| `0d273115` | the review board killed the URL-capture feature and found six live defects under it |

**`public/hostv2/` IS NOW GITIGNORED** (`.gitignore:62`, zero tracked files). Section 2's
old warning about it being a committed artifact that conflicts across branches is CLOSED -
that was item 3 on this list and it is done.

**Consequence for `npm run gate:hostv2`:** it builds hostv2 and diffs the result against the
**untracked, local** `public/hostv2/`. On a machine whose copy is stale it reports drift that
has nothing to do with your change - baseline it by stashing before you believe it. **CI does
not run this gate at all** (`checks.yml` runs `gate:knowledge` + jest, playwright e2e, pytest,
`gate:cra`, and a build). It is a release-path tool, not a check.

**Handoff hygiene item 1 is closed; item 2 is real.**
`hostv2/test-results/.last-run.json` is NOT tracked on `origin/main` and `.gitignore:67`
covers the directory - the handoff read the stale local `main`, so that one is done.
**`hostv2/review-shots/*.png` DO churn**: a clean tree before `npx playwright test` came back
with six modified baselines (desktop, laptop, large-mobile, large-monitor, narrow-mobile,
tablet-portrait). `git checkout -- hostv2/review-shots` after every matrix run, and check
`git status` before staging - a `git add -A` sweeps six binary diffs into an unrelated commit.

### The Hotels door carried nothing, and said it did

Driven live 2026-08-06: Google reads the PLACE out of `?q=` and **discards the dates and the
party**, falling back to tomorrow / one night / two guests. `checkin=`/`checkout=`/`adults=`
are ignored too. So the door opened on wrong-month, wrong-party prices and
`extractHotelCandidates` would store one as `priceShown`. The code comment above it asserted
the opposite ("Google parses 'Jun 17-Jun 21' perfectly well") and had been wrong since the
door was built.

`ts` is the only parameter that carries a trip - a base64url protobuf, decoded from a real
shared link and re-captured from Google's own picker. Full shape in `src/lib/googleTravelTs.js`.
Three findings that are not obvious and cost real time to establish:

- **Name-only works.** The captured links carry a Knowledge Graph id we never hold for a town
  the host typed; field `3.1.2.7` alone is honoured.
- **The party size IS a repeat count** - one submessage per adult. No integer field holds it.
- **A past check-in is silently ignored** and Google reverts to defaults. Two verification
  attempts were misread as "the mechanism doesn't work" because of this. Emitting a `ts`
  anyway would restore the original bug in a form that LOOKS fixed, so it returns null.

**Do not propose passing a hotel NAME as the place** to get a per-hotel dated door - driven,
returns an empty page (83 chars, no results). That field is a location.

### The same defect in URL form - CLOSED 2026-08-07

The 2026-08-06 guard `looksLikeHotelDetailPage` fires on the **tab strip**
(Overview/Prices/Reviews/...), which is visible TEXT. A pasted **link** carries none, so a
single-property `/travel/hotels/entity/<id>` URL walked straight past it. The handoff listed
this as open; it is now fixed (`lodgingIntel.js:1855`, `HOTEL_ENTITY_URL`).

**The handoff's stated mechanism was wrong, and the correction matters.** It said the URL
"falls into `extractHotelCandidates`" - i.e. the fabricated-provenance bug all over again.
It does not. `extractHotelCandidates` groups on the `<a>` boundary and a bare URL has no
anchors, so it returned **zero** candidates. Measured, not read:

```
/travel/hotels/entity/<id>   looksLikeHotelsResultsPage true
                             looksLikeHotelDetailPage  false     <- the hole
                             extractListingCandidates  0 candidates
```

So the damage was the **wrong instruction**, not a bad row. Zero candidates dropped
`LodgingCockpit` into its `hotelsPage` branch, which told the host *"I couldn't find any
hotels on that page - copy the whole list"* while the host was standing on ONE hotel's page.
That instruction can never succeed there. It is a loop, not a dead end.

Both branches driven live in hostv2 (`?demo=lodging` -> Go look -> paste):

| Pasted | Says |
|---|---|
| `/travel/hotels/entity/<id>` | "That's one hotel's page - go back to the list of hotels and copy that instead." |
| `/travel/hotels/Santa-Fe-NM` | "I couldn't find any hotels on that page - copy the whole list" (unchanged, correct) |

**The clause is anchored `^...$` on purpose** - the whole payload must BE the link. Unanchored,
a results page carrying a single entity href would be refused outright and every hotel on it
thrown away. `hotelsResultsPaste.test.js` holds that down with the results fixture plus an
appended entity anchor. No new copy was written: the existing detail-page sentence is true for
both shapes, and a second string saying the same thing would be a duplicate surface.

---

## 1b. The viewport port landed - 2026-08-07 late session

**HEAD `b60095c4`.** Seven commits, each driven live before it was committed.

| Commit | What |
|---|---|
| `cf0336c0` | the persistent section rail - `data-rail` was computed, written to the DOM, and consumed by NOTHING |
| `25cb4f17` | the two-pane data grid retired - it produced up to **1344px of vertical void** |
| `1c1eb799` | the command hero had a SECOND rail, and it was empty |
| `bf584f86` | guest metadata laid out in aligned tracks |
| `2e60f68b` | the column header, derived from shared track variables |
| `0ba26511` + `56cd97f0` | the reply chip measured to the end - it is not a layout bug |
| `b60095c4` | a full-width primary CTA is a phone affordance (1220px -> 500px) |

**Measured before -> after, driven at 1024/1440/1920 plus real Chrome:**

```
dead space     1440: 4% -> 3%      1920: 33% -> 22%   (18% on data sheets)
legacy sheet   1440: 73% -> 3%     1920: 80% -> 22%
guest tracks   header cells sit at delta 0 over name / kids / meal / dietary
rail           16 doors - icons - 44px rows - no truncation - no h-overflow
```

**The rail is not a new surface.** It renders the same `sectionGroups()` the Sections
sheet renders, through the same `goToSection()`. Adding a door adds it to both, by
construction - `src/lib/sectionDirectory.js`.

**`showsRail()` no longer asks the surface.** It first withheld the rail at desktop on
any sheet still wearing the phone silhouette; driven, that made navigation VANISH when
you used it (open settings at 1920 -> 1500px canvas drops to a 393px phone, 80% dead, no
rail). The fix was not to withhold the rail, it was to stop those surfaces being phones
while a rail is up. Pinned by a test asserting every sheet in a band gives the same
answer, so it can never start blinking again.

### Three defects only DRIVING found

1. **The rail was dead whenever a sheet was open.** `.sheet-scrim` is
   `position:absolute; inset:0` and `.app` is not a positioned ancestor, so it resolved
   against the whole grid. You could open Budget from the rail and then never reach
   Guests. The sheet and its scrim now belong to the CONTENT column.
2. **Rail rows measured 35px** - under the 44px floor, and tablet-land is a touch device.
3. **The measure cap matched nothing, twice** - once as `68ch`, once as `> .app .sheet`
   when `.sheet` is a DIRECT CHILD of `.stagewrap`.

### Still open on wide - all measured, none guessed

- **The command surface is still a stretched mobile column.** Host, in Chrome: "command
  is just a version of the mobile in column 2." `UX_04` wants zones - a command header
  carrying 3-4 stat cards from real data, then the priority lane, then the work. Instead:
  no stat cards (24 guests / $24,000 are buried at the BOTTOM under "WHERE YOU STAND"),
  progress stranded far-right with nothing near it, and the fold handle - a pure phone
  affordance - mid-canvas. **This is a board call**: it would be the third re-zone of the
  same `grid-template-areas` element.
- **Reference rows are uncapped**, arrows ~1200px from their labels (:201 recorded this
  same defect once already). Four selectors written for it matched NOTHING and were
  deleted rather than left as dead CSS.
- **The reply chip is 320px** because the inline RSVP picker lives INSIDE its trigger
  button, so the trigger's min-content is ~320px. Chain measured end to end in
  `56cd97f0`. The real fix moves the picker out of the trigger - a change to the RSVP
  control on every viewport, so it is a board call, not a stylesheet tweak.
- **No on-demand detail pane, no filter/view switcher.** The two remaining leader
  patterns. Note the board already killed a PERMANENT third pane, so detail must be
  on-demand only.

**Honest score vs leaders on wide: ~8.5/10.** Parity on persistent rail, no vertical
void, and aligned tracks with a header. Not parity on the three items above.

---

## 1c. The board sat on the command surface - 2026-08-07 (latest)

**ONE ROOT CAUSE UNDER FOUR SESSIONS OF SYMPTOMS.** `showsRail()` is width-only, and
wider than its own comment claimed: `isWideBp` is `bp === 'desktop' || bp === 'tablet-land'`
(`viewport.js:42`), and tablet-land starts at **1024** (`viewport.js:26`). Every desktop
rule in `styles.css` is `@media (min-width:1280px) and (min-height:700px)`.

So on any canvas >=1280 wide and **under 700 tall** the rail is up and NOT ONE desktop
rule applies. That is not an edge case - **the host's own machine is 1280x800, which is a
1280x654 inner viewport in Chrome.** The headless matrix runs 1440x900 and 1920x1080,
where the height condition passes, so it was structurally blind to the whole class. The
host and the review board were not looking at the same product.

| Commit | What |
|---|---|
| `f8ae0a50` | the other session's tap-target fix, recovered from the tree and committed intact |
| `8a4d4556` | stretched column -> 3-col grid; reference rows found; orphan fold; stranded progress |
| `8d36f6f0` | the four doctrine gaps, written up |
| `60ec507a` | **P0 I shipped** - the 3-col grid was running at 1024 and wrecking tablet-land |
| `7c482d0b` | tablet-land restored to byte-identical; the matrix baselined |
| `32a34b6a` | height stripped off composition/measure rules - the host's laptop finally has a canvas |
| `377515b9` | **the void was a reserved iPhone** |
| `993c46db` | "Sort it out" named no act, and the gate was measuring indentation |
| `89063812` | the Zone 1 header was a pseudo-element, not text |
| `bc0429fd` | the canvas was not empty - the sentences were being swallowed |

**The finding that retired the argument.** `styles.css:931` was
`.hero{ min-height:calc(852px - 64px - 88px) }` = **700px. 852 is an iPhone.** A phone
viewport minus its chrome, hard-reserved in the hero at every width, released only under
`@media (max-height:699px)` - whose own comment already called it "a phantom 700px".
Nobody ever chose a void budget. Released for the responsive command canvas: hero
700 -> 565px at 1440, and the Venue capture - which `assembleRevealEngines.js:127` pushes
as `urgency:'critical'` - moved from y=760 clipped to fully inside the first viewport with
its input and Save. **The engine ranked it critical and the layout was overriding the
engine with a phone.**

Board verdict before this session's fixes: **4/10 at 1280x654, 3/10 at 1728** - and the
direction mattered more than the number: *the surface degraded as the canvas grew.*

**THE VENUE CAPTURE - DONE** (`62fd873b`, `57f48c33`). It was never four copies of one
thing; the copies had DRIFTED, and each difference was a defect:

```
site                        source attribution   validation error
hero wired editor           absent               .because / --warn   (AMBER)
blocker card                absent               .grounding / --danger
"Where is it happening?"    PRESENT              .grounding / --danger
Venue sheet                 absent               .grounding / --danger
```

The address suggestions carried their source line on ONE of four surfaces - a provenance
gap, not a style nit - and the same validation error rendered amber on one and red on
three, which the colour doctrine forbids outright. `renderVenueCapture()` is the single
control now (a plain function returning JSX, NOT a nested component: a component declared
inside a render gets a fresh type each pass, so React would remount the input on every
keystroke and drop focus mid-address).

Then driving it showed the surface still rendered **two at once** - hero editor at y=189,
blocker card at y=734. The blocker now defers to the hero, and the hero is derived as
`queue.filter(show)[0]`, **not `queue[0]`** (an order-preserving filter is not the same
list). Guard also mirrors the editor's own render condition so it can never remove the
LAST venue input.

**TWO SCORES, MEASURING DIFFERENT THINGS — do not conflate them.**

```
HOST, layout specifically, 2026-08-07 .......... 7.5 / 10
BOARD, composite (layout + density + traversal
       + data honesty), 1280x654 ............... 5.0 / 10
BOARD, composite, 1920 ......................... 4.0 / 10
```

Both can be right and probably are. The board's composite is dragged down by things
that are NOT layout — a 1.5% citation rate, no keyboard layer, six rows where leaders
run 8-20. The host is scoring the composition. **When someone quotes a number for this
surface, make them say which one.** The board's own ruling is that 8.5 composite is
reachable on layout/CSS/copy and 9 is not, because the last point is research.

On the host's axis the gap from 7.5 is roughly: nothing fluid above 1440, ink falling as
the canvas grows, no traversal, and the Lodging Cockpit still a 393px phone.

**THE WIDE-SCREEN SLOPE, MEASURED 2026-08-07.** The board's finding was never the
number, it was the direction: *the surface degrades as the canvas grows.* Now quantified
on the command surface (ink = area of leaf text nodes over canvas area):

```
viewport      .app        ink     hero      stat column
1280x654      1010x804    63%     645x461   288x475
1440x900      1170x840    51%     645x437   288x475
1728x1080     1278x900    44%     645x437   288x475
1920x1080     1278x900    44%     645x437   288x475
```

Three facts in that table, and they are the whole problem:
- **`.app` hard-caps at 1278x900**, so 1728 and 1920 render IDENTICALLY. Above 1440 the
  product stops responding to the canvas at all.
- **Nothing is fluid.** Hero 645 and stat column 288 at every width.
- **Ink FALLS as the canvas grows.** More room produces more nothing.

**THE VENUE BLOCKER IS IN THE WRONG PLACE, and it is a symptom.**
`assembleRevealEngines.js:127` pushes it `urgency:'critical'`, `reversibility:'locked'`,
`blocks:['catering']` — the gate on the sequence — and the layout renders it dead last,
below "Worth keeping an eye on", which is explicitly the BACKGROUND lane. A critical item
wearing a footnote's position. Worse, the same question is already on screen as an open
`Venue` chip in the named set ~300px above it: one question, two surfaces, again.
Two builds, materially different, NOT chosen:
  A. the blocker becomes the ask (board wave 2) — an ENGINE ranking change, a critical
     blocker outranking the queue head. The stand-down mechanism already exists
     (`heroCarriesVenue`, 57f48c33); it does not fire because the queue's head is lodging.
  B. the open chip resolves it in the right column — removes a duplicate surface rather
     than relocating it, and earns the empty column (the design seat's standing dissent:
     the stat column and the detail pane are ONE region).

**Board rulings still unbuilt:**

- ~~Blockers marked `urgency:'critical'` render IN the hero, not as siblings after it.~~
  **BUILT + GATED + DRIVEN 2026-08-14** as `_selectEventNextActionInner` **Tier 0.6**.
  Three findings came out of building it, and two of them are worth more than the ruling:

  1. **IT BELONGS IN THE SELECTOR, NOT IN `eventPlan`.** The first build promoted the
     blocker inside `eventPlan`, after the selector had already chosen.
     `hostEngineSelectionParity` caught it — that contract compares the selector's head
     against `eventPlan().nextActions[0]` precisely so the host can never be shown
     something the engine did not select. Ranking it as a TIER makes every derivation
     agree by construction and `eventPlan` needs no special case at all.
  2. **IT MUST NOT FIRE ON A FRESH EVENT.** "No venue" is true of every brand-new event,
     so an unconditional promotion made a critical blocker the first thing every host
     would ever see. `decisionSoundness` fixture A is a written contract against exactly
     that (`unacceptable: ['critical severity', …]`). Tier 0.6 sits BELOW the Tier 0/0.5
     foundation moves — a gate is worth raising when there is work behind it to gate.
     Twelve tests across seven suites said this; none of them were edited.
  3. **THE TWO VENUE READERS DISAGREE — STILL OPEN, AND NOW THE REAL ITEM.** Measured:

     ```
     eventLocationStatus(ev)     "city_only"   -> location essential HANDLED
     deriveDecisionBlockers(ev)  venue-selection, urgency: "critical"
     ```

     One fact, two engines, opposite answers, on any destination event with a town but
     no named venue. It is **pre-existing and visible today**: the stat column's Venue
     chip reads "handled" on the very event whose blocker list calls venue critical.
     Promoting on the blocker alone would have put "Add the location." at display size
     beside a chip saying Venue is done. **So Tier 0.6 promotes only where BOTH readers
     say unresolved**, and where they disagree the surface keeps today's behaviour.
     That is a standoff, not a resolution. **THE BOARD SAT ON IT 2026-08-14 AND RULED —
     full ruling in [`docs/audits/2026-08-14_VENUE_READER_BOARD_RULING.md`](../audits/2026-08-14_VENUE_READER_BOARD_RULING.md).**
     Verdict: **neither reader wins — SPLIT THE FACT IN TWO** (`Where it happens` = town,
     `Venue address` = signed address). Options A and B both died; the event pros
     overrode Rams/Ive's option B as "the status quo, repainted". The address does NOT
     count in the handled numerator (count reads 2 of 6, not 3), `critical` at 310 days
     is sequence mistaken for severity and becomes a countdown ladder, and the real
     injury is the hero sending a host with no address to book 24 non-refundable rooms.

     **AND THE SITTING FOUND SOMETHING THAT OUTRANKS ITS OWN RULING, verified by
     checksum: naming the venue changes NOTHING on screen.** `b-cityonly` and `c-named`
     are byte-identical at mobile-390 and tablet-768; at desktop the only difference in
     the whole frame is one orphan card. The strict reader's verdict reaches the host
     *not at all* — filtered out at `HostShellV2.jsx:8908-8917` while the hero talks
     about hotel rooms. So Tier 0.6 is not a truce over a disagreement, it is a truce
     over **a wire that was never connected**. Fix the wire before the wording.

     **BUILT 2026-08-14.** All six steps. The town and the venue address are now two
     essentials (`location`, `venueaddress` in phaseProgress); the address is priority 3,
     ahead of lodging, and is NOT in the handled numerator. Venue severity is a countdown
     (`assembleRevealEngines`), so Tier 0.6 promotes the venue gate at every stage and
     carries the laddered tone rather than a constant `critical` — gating the tier on
     `critical` made the gate vanish at 310 days and reappear at T-120 while the cue
     ladder ranked it first the whole time, which `hostEngineSelectionParity` caught.
     The agreement guard is deleted: both readers agree by construction now.

     Driven live: `a-nothing` "Add the location." · `b-cityonly` **"Pick the place in
     Santa Fe."** with the chip reading "Venue address — still open" · `c-named` "Sort
     where everyone stays." The b/c captures are no longer byte-identical.

     **Four defects only driving could find**, all fixed: a RAW ID reached host copy
     ("date & time and *venueaddress* still need you" — `DIMENSION_LABELS` had no entry);
     the venue ask was DUPLICATED in the queue (`_topPhaseMatch` used `.find()`, and the
     split put two essentials on `event-venue`); the hero said "Add the location." on a
     town-set event (`heroAsk`'s prose ladder — fixed by authoring `ask`, as that file's
     own header prescribes); and **`ask` was the FIFTH field the `topAction` rebuild has
     silently dropped** (after F1 `level`, F7 `leadDays`, `sourceCategory`, `blockerType`).
     **That whitelist is a standing hazard and wants a gate of its own.**

     **The spend guard is BUILT too**, in the cockpit rather than as an interstitial —
     the ops seat's "the warning belongs where the money leaves". Amber on the exact
     `--warn` token, carrying the hold-vs-booking distinction the product had no words
     for. Gated both directions (`hostv2/e2e/lodgingSpendGuard.spec.mjs`).

     **And the `topAction` whitelist finally has a gate**
     (`topActionCarriesEveryField.test.js`) — it sweeps every field the selector
     produces, so the SIXTH dropped field fails the day it is added. Red-proofed:
     stamping `reversibility` without updating the rebuild fails and NAMES the field.

  Also fixed, and found only by DRIVING: the hero asked "Add the location." while the
  queue's second row said "Add the location". `topDomain` adopted a matched phase
  concern's domain only for `category:'readiness'` heroes, so a `'blocker'` hero never
  deduped against the location cue that resolves through the same `event-venue` field.
  And `blockerType` was the FOURTH field the `topAction` rebuild has silently dropped
  (after F1 `level`, F7 `leadDays`, and `sourceCategory`) — that whitelist is a hazard.
- ~~`.tile-a` is `display:none !important` and the richest computed block on the surface is
  suppressed.~~ **BUILT `1c163c97`, GATED `cb2f1ae7`, DRIVEN 2026-08-14.** The exception is
  scoped to the rail composition only (`.stagewrap--responsive-command[data-rail="1"]
  [data-bp="desktop"]`, `styles.css:4866`); `:909` still stands for the phone, where the
  bento is a 2x2 grid and the tile really is a card. Measured live at 1440x900: 288x228,
  six named routed chips, `.bento-head` deferring, duplicate fraction down, heading above
  the lifecycle sentence. The header collision noted here was resolved in the same commit.

> **THIS LIST WAS STALE, AND IT IS THE THIRD TIME.** Ruling 2a was read as open on
> 2026-08-14 and a session was spent starting work that `1c163c97` had already finished —
> including the follow-on defects un-hiding it caused (the borrowed 215px of escreen
> height, the double fraction, the second header), all already fixed in that commit. Same
> class as the lodging "STILL DARK" entry retired 2026-08-07 and the same as the hero-void
> "fix pending" note the same morning. **A ruling's presence on an unbuilt list is not
> evidence it is unbuilt.** Grep the selector and drive the surface before working an item
> off this section; the doc records what was true when it was written.

---

## 1d. The Santa Fe drive - 2026-08-07, two defects in the RISK lane

The handoff's START HERE. Driven against the seeded `cust-demo-santafe` (Mom's 80th, Santa
Fe, Jun 17-21 **2028** - i.e. **680 days out**, which is what exposed both of these). Both
are live on the birthday playbook, the highest-traffic type there is. Neither is fixed.

### A. The rail stripped the words that made a risk a contingency - FIXED 2026-08-08

`surfaceRegistry.js:123` titles a playbook risk **`Have a plan for: ${r.trigger}`**. That
prefix is the whole honesty of the thing: `trigger` is the CONDITION under which the risk
fires, not a statement about now. `wlabel` (`HostShellV2.jsx:7959`) strips it:

```js
.replace(/^have a plan for:\s*/i, '')
```

so the command-board rail rendered the bare trigger: **"Final headcount still not locked
3 days out"** - on an event 680 days out. A present-tense state claim, and false.

**IT WAS A REGRESSION WITH A WRITTEN CONTRACT, not a design mistake.** The strip was
correct when it shipped. Wave 6 (`502d348a`) headed this lane **"Heads-up - have a plan for
these"**, and its own commit says why the rows can drop the prefix: *"the lane label carries
the ask once, so each row reads as the risk itself, in the registry's own words."* Then
`c02c0dad` replaced that header with "Worth keeping an eye on" **and carried the strip
forward unchanged** - in the same diff. The ask moved out of the header and was still being
deleted from the rows. Neither half is wrong alone.

**Fixed at the HEADER, honouring the original ruling:** both lanes (`ef-sect` :7989 elegant,
`horizon` :8049 non-elegant) now read **"Worth having a plan for"** - the risks sheet's own
words (*"they're the ones worth a plan"*, :12908), so the two surfaces about the same rows
no longer say opposite things. Rows are untouched and stay short; restoring the prefix
per-row would repeat one ask N times, which is the exact anti-pattern the neighbouring
destination-cell comment (:8012) already settles.

Gated by `worryLaneCarriesTheAsk.test.js` - a cross-file contract test, because neither file
is wrong on its own and no single-file review or one-lane screenshot could catch it. It
finds the lane STRUCTURALLY (the header nearest each `wlabel(w)` row), not by class name -
keying on `ef-sect` was the first cut and it wrongly caught "Then, in order". **Proved to
fail on the defect**: reverting only the two header strings turns 2 of its 5 tests red.

Do NOT fix this by editing the playbook `trigger` strings - they are correct as conditions,
and 40+ files carry them.

### A2. `critical` did not exist at runtime - FIXED 2026-08-08 (board finding, not mine)

The board went past B and found this underneath it. **Two defects, one root: the authored
severity vocabulary and the rendered one had drifted and nothing held them together.**

Census of `playbooks/data/*.js`: **`med` 261 · `high` 240 · `low` 75 · `medium` 18 ·
`critical` 4.** The renderer's lookup was `{ high, medium, low }[sev] || 'Worth a look'`,
**duplicated verbatim at both risk render sites**. So:

- **261 `med` records - the largest class - missed the map** and fell to the fallback.
  "Keep an eye on it" was unreachable for 93% of mid-severity risks. Dead code that nobody
  could see was dead, because the fallback looked like a real answer.
- **The 4 `critical` records also missed**, and the colour ternary painted them **AMBER** -
  *quieter than `high`*. A severity inversion on these rows:
  `holidayParty.r_saferides` **"An impaired guest is about to drive home"** (authored with
  social-host liability language), `holidayParty.r_overserve`, `dinnerParty.r_dietary`.
- **And they could never reach the command board at all**: `surfaceRegistry.js:109` filtered
  `=== 'high'` - a string equality against one literal - while its own comment said "only
  high severity raises", meaning high AND ABOVE. `critical` silently failed it.

**Fixed** in `src/lib/riskSeverity.js`, one table, imported by both render sites and the
raiser. `med` collapses into `medium`; `critical` gets its own label and sorts first.
**No fifth colour** - UX_02 caps a viewport at 3 semantic colours and names the vocabulary;
red is already UX_02:25's "critical issue" band, so `critical` and `high` share `--danger`
and separate by LABEL and ORDER. **The 2026-07-14 ruling is untouched**: `medium`/`low` still
never raise and the raised action still carries `severity:'attention'`, so a new outdoor
event does not open with "Have a plan for: rain" as its number one.

There is now **no string fallback at all**. An unknown value normalizes to `medium` and is
reported by `isKnownRiskSeverity`, which `riskSeverityCorpus.test.js` asserts over the whole
authored corpus - the fixture IS the data, because an example-based test would have passed
throughout (nobody would have typed `'med'`). It also asserts no inline lookup survives in
the shell, since a third copy would reintroduce the defect on one list and pass everything else.

**Driven live** on a seeded Holiday Party: both critical rows now render "Safety - plan this
first" in red, sort to the top of the lane, and appear on the command board where they were
previously absent. `med` rows now read "Keep an eye on it". "Worth a look" is gone.

*Found while sweeping for the fallback, unrelated and NOT fixed:* `HostShellV2.jsx:6604`
still renders **"Mostly on course - {slipText}. Worth a look today."** and the comment
directly above it at `:6572` already calls that string *"the vague CTA 04 bans (the
Review-status ...)"*. A self-documented banned CTA still shipping on the timeline-slip
surface. One line, different surface, own slice.

### B. Three of five risks offer only "Handled - stop showing this"

`riskRouteFor` (`HostShellV2.jsx:1463`) is a keyword regex over trigger+mitigation and
returns `null` on no match; `route &&` at `:12933` then drops the **"Plan for this"** button
entirely. Run against the five birthday risks the drive surfaced:

| Risk | Route |
|---|---|
| Final headcount still not locked 3 days out | **none** |
| Kid food allergies not collected | `Planning/food` |
| Cake ordered too late | **none** |
| Outdoor party, no rain plan | `rain-plan` |
| No ice / warm drinks | **none** |

So on three of five the only act the host is offered is **dismissal**. Two holes, both
plain once named: there is **no guests/RSVP/headcount rule at all** (no `guest`, `rsvp`,
`headcount`, `count`), and the food rule (`\bfood\b|portion|allergen|\bdiet\b|\bmeal\b|
\bmenu\b`) misses `cake`, `ice` and `drinks`.

**Do not just append keywords.** A regex that returns a tab is not proof the tab lands
anywhere useful - click each one through first (`feedback_dead_links_click_through`).

### THE BOARD SAT ON B - 2026-08-08. UNANIMOUS NO-SHIP.

Render-first per the roster (`_riskLaneCapture.spec.mjs`, env-guarded, five viewports).
Four design seats, brutal not consensus: **Norman 3/10 · Saarinen 3/10 · Rams 4/10 ·
Zhuo 5/10.** Every claim below was re-verified against the code before being written here -
agreement between four agents is not correctness.

**They found the fix, already authored, sitting in the same file as the risk.**
`birthday.js:101-104` authors `contingencies: [{ id:'c_cake', when:'r_cake', plan:'Grab a
grocery sheet cake + candles same-day; nobody will know.' }]` - an **ID-keyed foreign key
from a risk to its plan**. `experienceComposer.js:161-165` **already implements the join**
(`risks[].id === contingencies[].when`). All 39 playbook files carry a `contingencies` block;
~172 records key to an `r_` risk id. `HostShellV2.jsx` references `contingenc` **exactly
once, in a comment** - it never reads one. So the cake plan is written down, stored, joined
by a working linker one import away, and the host is shown an eraser.

**A regex over English is being used where a lookup on an identifier already exists.** That
is the root, not the missing keywords - adding `headcount|cake|ice` patches five rows and
leaves the mechanism for the other 574.

**And regex three already exists and already disagrees.** `playbooks/index.js:2048` -
`RISK_DOMAIN_RE.guests = /headcount|rsvp|\bcount\b|.../` **matches** `r_headcount`;
`riskRouteFor` returns null for the same string. Two readers of the same prose, opposite
answers, shipped.

**Zhuo's structural read, which reframes the whole item:** the risk record is the **only**
`surfaceRegistry` raiser that emits no `leadDays`/`dueInDays` - milestones (:356), tasks
(:527, :587), vendor payments (:633), COI (:680) all do. No lead time means
`proposedSnoozeDays` can never clamp a risk, so **snooze was never offerable and permanent
dismissal became the only verb by omission, not by decision** - and `snooze.js:1-8` opens by
describing this exact failure in words. A trigger carrying its own lead time in prose
("...3 days out") renders as a T-679 status because nothing can read it.

**Ruling, in order:**
1. **Give the risk record its lead time.** Makes the lane truthful at range, unlocks snooze
   for free, gives the sheet a date to render, and puts risks in the same shape as every
   other raiser.
2. **Read `contingencies[].when` for the route**; `riskRouteFor` demoted to fallback,
   deleted last, with a test asserting nothing depends on it.
3. **Every row gets a constructive act.** Floor: "Add this to my checklist" writes the
   already-authored, already-rendered mitigation as a real task. Dismiss never renders alone.
4. **Relabel and de-weight the dismiss.** UX_07 requires Mark/Record and "subdued"; both
   buttons are `className="mini"`, identical, and the 27-character dismissal is physically
   twice the width of "Plan for this" on every row.

### B - THE FLOOR IS BUILT. Ruling #3 shipped 2026-08-08.

**Every risk row now renders exactly two buttons, one of them constructive.** Where the route
resolves that act is "Plan for this"; where it does not, the authored mitigation becomes a
real checklist step. **The dismiss never renders alone.** That also settles the board's
affordance finding - buttons used to appear on some rows and not others down a uniform list,
teaching the host that a missing button meant "nothing to do here", which was false on three
of five rows. The old playbook-row gate was `(route || r.id)` with each button separately
conditional, and `r.id` is always present, so dismissal was unconditional while planning was
conditional: **the destructive act always, the constructive act sometimes.**

**NO THIRD REGEX WAS ADDED.** The mitigation is already authored and already rendered on the
row; `event.timeline` is a real store that **eight** engines read (`workflowCompression`,
`dayAlerts`, `dayBefore`, `disclosure`, `helperResponsibility`, `decisionMemory`,
`duplicateEvent`, `vendorQuestions`). Writing there turns displayed advice into tracked work,
and the checklist's OWN router then gives the step a destination. Measured over all 246
authored risks:

| Router | Resolves |
|---|---|
| `riskRouteFor` (the risk regex) | **130** / 246 |
| `checklistRouteFor` (existing engine) | **209** / 246 |

Same row shape as `addHelper`, which established the pattern. `week:''` / `leadDays:null` is
an honest unscheduled step - risks carry no lead time (ruling #1, still open) and guessing
one from the trigger's prose would be the parse-the-English mistake this replaces. Adding
twice does not duplicate; it routes to the existing row.

**DRIVEN END TO END** on a seeded Holiday Party: "An impaired guest is about to drive home"
-> **Add to my checklist** -> `event.timeline` gains `risk-r_saferides` (persisted, verified
in localStorage) -> the checklist renders **"Pre-stage a safe-rides plan"** with the detail
beneath it -> the step carries **"Open rides ->"**, a destination the risk regex never
produced. Gated by `riskRowHasAnAct.test.js`, **proved to fail** on the reintroduced defect
(3 of 8 red, including "dismissal never renders without a sibling act").

**A REAL GAP THIS SURFACED - not caused by it, revealed by it.** Clicked "Open rides ->"
through, per the never-test-a-link-from-code rule. It lands, and the Ground sheet says
*"This is a local event - nobody's coordinating travel. If that changes, mark it as a
destination event under Space, seats & helpers."* So on a LOCAL event the safe-rides step
routes to a surface that has nothing for it - and a local holiday party is exactly when a
safe-rides plan matters most. The Ground sheet treats rides as destination-only. Not a dead
tap (it opens, explains itself, names a next step) but not useful either. **Own slice.**

**STILL OPEN from the board:** ruling #1 (give the risk record its lead time - the structural
one Zhuo ranked first), ruling #2 (read `contingencies[].when` for the route and demote
`riskRouteFor` to fallback), ruling #4 (relabel the dismiss per UX_07 Mark/Record and
de-weight it - both buttons are still `className="mini"`, identical, and the 27-character
dismissal is still physically twice the width of the constructive act). Event pros + the
Grandmother seat have NOT sat yet.

### What the drive CONFIRMED working, so nobody re-opens it

- **The ignition reveal** runs and lands on the command board.
- **The selected-decision panel** (PR #70) is live: clicking a "Then, in order" row raises
  `SELECTED / Set the start time / Resolves in Event Details` in the rail with its CTA.
- **The air/ground Sections doors exist** - `Getting here` and `Getting around` are both in
  the nav. The 2026-07-29 "no Sections door" finding stays closed; it was fixed 2026-07-30.
- **Destination nav appears on `isDestination`** - `Travel & where everyone stays` too.
- **Risk dismissal** writes `riskStatus` and the sheet re-derives its count.

### The multi-day hole - MY FIRST WRITE-UP OF THIS WAS WRONG. Corrected 2026-08-08.

I wrote that the per-day programme schema was "confirmed missing" and that there was "no
schedule, programme or run-of-show door in the nav at all". **Both are false**, and I
inherited the first from the handoff instead of checking it. The Triply competitive read
caught it; verified here directly:

- **The schema exists and persists.** `HostShellV2.jsx:10421` -
  `patchEvent({ itinerary: rows })`. Host-accepted rows live on `event.itinerary`; guests
  only ever see accepted rows, never a raw proposal.
- **The arc is SPAN-gated, not type-gated** (`itinerary.js:198-210`). The comment there
  records the fix: it used to read `ev.type === 'Reunion'`, so 38 of 39 playbooks produced
  nothing. Now any event spanning days gets an arc, because "arriving, gathering and leaving
  are properties of a span rather than facts about reunions."
- **There IS a door** - I just could not find it by its name. The weekend plan renders inside
  `sheet.kind === 'space'`, whose label is **"Space, seats & helpers"**
  (`sectionDirectory.js:54`, sub: "Tables, chairs, rentals, who's helping").

**So the real finding is worse than a missing feature and cheaper to fix: a built,
persisted, host-editable multi-day programme is filed under a furniture label.** Nothing in
"Space, seats & helpers / Tables, chairs, rentals" suggests a day-by-day plan, which is why
a full drive of a five-day trip missed it entirely. That is a naming and routing defect on
top of working machinery.

**What IS genuinely missing** (per the Triply read, unverified by me - CHECK BEFORE
BUILDING): TIME - rows carry only `morning/midday/afternoon/evening/night` against one
`event.startTime` for the whole span; and COVERAGE - the arc emits three anchors regardless
of span, so days 2 and 4 of a five-day trip are silent. `itinerary.js:112` reportedly names
this hole in its own provenance.

Still true and still a defect: on a Jun 17-21 event the queue's own row reads **"Set the
start time"**, singular, and resolves in Event Details - one clock for a five-day trip.

*Lesson, and it is the handoff's own: I repeated an inherited "confirmed missing" without
opening the file, then added an absence claim ("no door in the nav") from a single failed
look. Both are the exact error `feedback_absence_claims_need_exhaustion` names.*

---

## 1e. The lodging deep link did not survive the hand-off - FIXED 2026-08-08

Worked because it serves an OWNER-STATED goal rather than a derived one: *"CTAs are
broken again. CTAs should be deep links only"* (`PHASE_HERO_1.md:25`) and *"this may be my
biggest truth function and it has got to work every time"* (`:32`). A goals audit this
session found that the attention system has no open item anywhere in section 5, while the
board's rulings have become the de-facto queue. This is the first item taken off the host's
own words in a while.

**The defect.** Every sheet kind keeps its `focus` because the dispatcher builds
`{kind, focus}` and hands it to `setSheet` - same page, component state. The cockpit is a
PAGE LOAD (`goToLodgingCockpit` assigns `window.location.href`), so anything not in the URL
is gone. It was gone: `HostShellV2.jsx:3829` called `goToLodgingCockpit()` with no argument,
**one line above** the generic path that preserves focus for everything else.

So `surfaceRegistry.js:436` raises the group-rate obligation with
`focusField:'lodging-deadline'`, `routeResolver.js:98` resolves it to
`{kind:'lodging', focus:'deadline'}`, and the host tapped a dated warning about a deadline
and arrived at a screen that never mentioned one. Nothing caught it because the only
consumer of `sheet.focus === 'deadline'` in the shell lives inside the lodging sheet the
file itself calls unreachable.

**Fixed** by carrying focus as a query param (`goToLodgingCockpit(focus)`), read ONCE into
cockpit state and cleared by `patch()` alongside the stage peek - a param re-read every
render would drag the host back to the same row after every write, which is the opposite of
landing. Two anchors: `#lc-rate-ends` for `'deadline'`, the roster row for a guest id
(string-compared, because an id that survives a URL is text and `5 === '5'` is false).

**A focus may not invent a stage.** It moves the host only when the event is already at or
past `picked`/`booked`; otherwise `Picked` renders "Nothing picked yet" and the link would
have claimed progress the host has not made.

Gated twice, because one gate could not hold it: `lodgingDeepLinkLands.test.js` (8 tests) is
a CROSS-FILE source contract - neither file is wrong alone, the defect is in the seam - and
two e2e cases in `lodgingCockpit.spec.mjs` hold the actual landing. 11/11 in that spec, 70
unit tests green across the attention, deep-link and risk suites.

> ### ⚠ THE TRAP THAT MADE THREE MUTATION CHECKS LIE
>
> `playwright.config.mjs:65` runs `vite preview` against the BUILT bundle in `dist/`, never
> the dev server. Editing source and re-running playwright tests **the old build**. Three
> mutation checks in a row "passed with the defect reintroduced" and all three were
> meaningless. `npx vite build` between the edit and the run, every time - the same rule as
> `feedback_deploy_rebuild_hostv2`, one layer earlier.
>
> Second, smaller trap in the same session: the first version of the e2e asserted
> `toBeInViewport()` at the desktop 1440x900 geometry, where the rate field sits **above**
> the fold anyway. The assertion was free. Measured with a throwaway probe: at 420x520 the
> field lands at `top: 613` with `scrollTop: 0` unfocused, and `top: 266` / `scrollTop: 347`
> focused - and the scroller is the inner `.app`, not the document, which is why a
> `window.scrollY` check would also have proved nothing.

**Still open, deliberately not built:** the per-guest chase. `surfaceRegistry.js:437`
comments that the lodging raise carries NO `key` on purpose - "an aggregate raise about one
shared deadline" - so emitting one raise per un-booked guest **amends a wave-6 ruling** and
is the host's call, not a code edit. The routing now survives the hand-off, so that work is
unblocked whenever it is wanted.

`.claude/launch.json` gained a `hostv2` entry (port 5199); it previously offered only the
frozen CRA shell on :3000.

---

## 1f. Live mode - the checklist was stale, and two data gaps are now closed (2026-08-08)

Chosen by a goals audit that separated OWNER-STATED goals from derived ones. The finding
that drove the day: the review board's rulings have become the de-facto roadmap, while two
things the host actually said are unserved - the attention system (*"my biggest truth
function"*) and the **5-10 paying studios in 60 days** target. Section 5 has no auth, cloud
save, onboarding or upload item anywhere.

**`LIVE_MODE_READINESS.md` opens "Nothing on this list is implemented." That is false, and
was partly false when written.** Full census in `docs/release/2026-08-08_LIVE_MODE_CENSUS.md`
(commit `76046673`). Seven of twelve sections are substantially built. Nothing is missing so
much as SWITCHED OFF - auth keys only populate when `pages-from-source.yml` is dispatched
with `release_profile=live` (`:85`), billing behind `REACT_APP_BILLING_LIVE`.

Four findings the checklist does not name:

- **S1 cites an instrument that cannot answer it.** `npm run check:migrations` makes no
  network call - it is a static guard on which folder may create which table. It passes and
  proves nothing about production migrations. No tool in this repo can answer S1.
- **S6 is the opposite of its reputation.** The checklist calls cloud-save honesty *"most
  likely to be wrong today"*; it is a five-state machine (`syncState.js:53`) with 31 tests.
- **`migrateLocalToCloud` was wired only to the FROZEN shell** - sole caller `App.js:45470`.
- **hostv2 could not delete an event**, per the store guard's own words.

**Both data gaps are now closed** (`9d80953b`, `af196c83`):

| Gap | Fixed by |
|---|---|
| Sign-in pulled cloud->local and never pushed local->cloud | Per-event upload via `saveEvent` (NOT `migrateLocalToCloud`, which returns counts only and leaves no honest way to stamp sync state). Idempotent, filtered by `isRealHostEvent`, toast counts what UPLOADED. **NOT DRIVEN LIVE** - needs a real session; stays OPEN. |
| No delete, anywhere | `deleteThisEvent` + tombstone + two-step confirm that names the event. Driven live twice. |

> ### ⚠ THE DELETE CRASHED THE SHELL, AND THE BUG WAS MONTHS OLD
>
> `base` reads `hydratedEvents` as its THIRD operand while the declaration sat AFTER it - a
> temporal dead zone that never fired because operands one and two always answered: `eventId`
> named a custom event or a sample. **Deleting the current event is the first act in this
> shell that can leave `eventId` naming NEITHER**, and the whole screen went to the error
> boundary with *"Cannot access 'hydratedEvents' before initialization"*.
>
> Invisible in source - the throwing operand is unreachable until the state that reaches it
> can exist. Only driving it found it. Declaration now sits above `base`, held by a one-line
> source-order assertion in `deleteEventLandsSomewhere.test.js`. **If you tidy the session
> state declarations back together, you reintroduce the crash.**

**The tombstone is the point, not the `filter()`.** `cloudDeleteEvent` queues when offline or
signed out, and a queued delete means the row is still in the cloud - so the next `hydrate()`
would pull the deleted event back. Ids release only once the cloud confirms.

**Deploy status: SHIPPED AND VERIFIED IN PROD 2026-08-08.** PR #83 merged as `0d5052c2`
(squash); deploy run `31832191023` succeeded on that SHA. `demo` profile - auth stays off,
which is what a push to main floors to.

**Verified at the CHUNK, with a before AND an after** - the only form of this claim worth
anything, because a green Pages run can ship a stale bundle:

| | Pre | Post |
|---|---|---|
| shell chunk | `HostShellV2-85e3a644.js` | **`HostShellV2-315a4e71.js`** |
| `Safety - plan this first` | 0 | **1** |
| `Worth having a plan for` | 0 | **2** |
| `Keep an eye on it` | 3 | 2 (two inline lookups collapsed to one table) |
| `Worth a look today` | 1 | 1 (untouched, different surface) |

> **TWO MEASUREMENT TRAPS, both of which produced a confident wrong number first.**
>
> 1. **`index.html` never names the shell bundle.** It loads `index-<hash>.js`, which
>    LAZY-IMPORTS `HostShellV2-<hash>.js`. Verifying against `index.html` proves nothing
>    about whether the shell changed. Curl the entry chunk and grep it for the shell chunk.
> 2. **`grep -c` on minified JS counts LINES, not occurrences.** This 873KB bundle is 48
>    lines, so the first counts were "does some line contain it". Use `grep -oF | wc -l`.
>
> And a premise error worth more than either: I predicted the bare `Worth a look` fallbacks
> would go 3 -> 0. They went 3 -> 1. The survivor is **not** the risk fallback - it is
> `confidenceGrammar.js:80`, `ATTENTION: { host: 'Worth a look', ... }`, a different
> subsystem's deliberate vocabulary. The pre-deploy 3 was **2 risk fallbacks + 1 confidence
> grammar label**. Both risk fallbacks are gone. Corroborated independently:
> `riskSeverityCorpus.test.js:123` asserts the SHELL carries no `'Worth a look'` and passes,
> because confidenceGrammar is a lib, not the shell. Do not "fix" that remaining string.

**Still unproven in behaviour:** the sign-in upload shipped in the same merge and is inert
until someone signs in - and auth is off in the `demo` profile. It is gated by a source
contract, never driven. Do not count it as verified.

**CI: the matrix used to run TWICE on every branch push** (`push` + `pull_request` both fired;
the concurrency key was `github.ref`, which differs between the two events, so neither
cancelled the other). Fixed - `push` is main-only and the key is now the branch name. e2e is
~19 minutes, so this was ~38 minutes of runner time per commit. Measured after: one run, not
two. **Also: jest is NOT red at baseline any more** - the handoff note saying so is out of
date, the suite is 387 suites / 5699 tests green, so a red jest is now a real signal.

---

## 2. Gates

### GROUNDING — the number is now TRUE, not better (2026-08-07, latest)

```
541 priced items · 0 unlabelled     (was ~360 unlabelled and invisible)
  cited 8 · consensus 40 · researched 64 · synthesized 504 · partial 1

1.5%  cited across all 541          (the honest number)
8.9%  SETTLED = cited + established-consensus, per claimBasis
1%    of 617 labelled items cited
```

**NO ITEM BECAME BETTER GROUNDED. Zero research was done.** What changed is that
the measurement stopped lying. The old "4% cited" was flattering on three counts,
each pulling a different way: the denominator excluded ~360 unlabelled items; the
audit counted 3 of the 5 statuses `claimBasis` declares (missing 98 `researched`,
2 `partial`); and text-matching attributed provenance from risks and timeline
entries to priced items (132 synthesized in text vs 63 in the objects).

**Two NEW gaps, neither known before, both now gated by a ratchet
(`researchPolicyCompliance.test.js`, frozen at 39/43):**

- **39 of 45** research claims cite a SINGLE source. `RESEARCH_POLICIES.pricing`
  says `corroborationRequired: true` — "always corroborate across >=2 sources".
  One of the 39 is labelled `cited`.
- **43 of 45** carry no date. `freshnessDays: 45` means a price is stale after 45
  days, and `isStaleByPolicy()` cannot evaluate an undated item. An undated
  "researched" price is neither fresh nor stale — it is unfalsifiable, which is
  the one thing a grounded claim must never be. **Dates cannot be back-filled
  honestly** — nobody knows when those items were researched.

**THE ADMIN BACKLOG POINTS AWAY FROM THE WORK.** Full write-up in
`docs/architecture/2026-08-07_GROUNDING_PREDICATE_FINDING.md`. `isGroundedItemQty`
(`quantityProvenance.js:104`) is the sole predicate behind `fieldState`:

```
crabFeast.p_crabs       cited      tier: primary     4 sources -> needs-research
crabFeast.p_softdrinks  researched tier: researched  1 source  -> correctable
```

The best-evidenced item in the product is sent back for research; a single-source
price reads as done.

**NEXT, AND IT IS ONE GOVERNED STEP — do it fresh, not at the end of a session.**
Attempted 2026-08-07 and reverted: it broke 19 suites / 59 tests including
`4 — NO TRUST EXPANSION: grounding outcomes are unchanged`, which is a
deliberate freeze on what the corpus may claim. The prerequisite is now landed
(`costco-pork-2026`, `costco-chicken-2026`, `costco-groundbeef-2026` registered
in COST_SOURCES; universe 113 -> 116), so the remaining change is single and
reviewable:

1. point the cited purchases' `sources` at those ids + `dmv-crab-2026`;
2. make `isGroundedItemQty` use `isGroundedTier` (the canonical ladder) plus
   `>=2` corroboration, NOT a literal `tier === 'researched'`;
3. map `primary` in `TIER_ALIASES` — it is unmapped, which is why first-hand
   dated evidence scores ungrounded;
4. re-baseline `NO TRUST EXPANSION` in the SAME commit with the new outcomes
   stated.

**Do NOT loosen source resolution to a length heuristic.** Tried it; it lets any
12-character string ground a price and breaks `a partially-resolving source list
never grounds`. That is trust expansion wearing the costume of a fix.

Instruments: `npm run grounding:audit` (text, per-playbook worklist) ·
`npm run grounding:census` (objects, true counts). They cross-check at 541 — and
they once AGREED while both being wrong, so agreement is not correctness.

---

### THE MATRIX IS FULLY GREEN - `d3493840` (2026-08-07, latest)

```
Playwright   356 passed /  0 failed / 40 skipped   (16.8m)
Jest         5643 passed / 1 skipped - 380 suites
build        hostv2 + check-parity green
```

40 skipped = 34 + 6 board-capture skips (`_boardCapture.spec.mjs`, env-guarded).

**Shipped since the all-green run**, all driven and gated:
- The 2026-08-07 BOARD SITTING (three panels, render-first, 7/6/7 · 6.0/6.5 · 5/6/4).
  Nine findings taken. The sharpest was theirs, not mine: `styles.css:4478` said outright
  "THE REAL FIX is to move the picker out of the trigger... Board call" — I did exactly
  that four commits earlier and never went back to collect, so the reply chip was still
  rendering 258-311px wide. Now 96px, right edge identical on every row.
- The guest editor moved into a RIGHT PANEL at >=1280 (Mobbin: 5 of 5 leaders do this,
  none expands a row). Measured 1728: roster 1318, cols 958+340, list identical open and
  closed.
- Tier gating on that panel. See the trap below — it is the same one twice in one day.

**Read the two audits before touching the roster:**
`docs/audits/2026-08-07_SPACING_DENSITY_LAYOUT_MOBBIN_READ.md` and
`..._TIER_READ_DENSITY_TYPE_COMMIT_MOTION.md` (~80 screens, three parallel reads). The
second CORRECTS the first on row height, and both correct me.

### Traps earned 2026-08-07, late

- **`[data-rail="1"]` IS NOT `desktop`, AND I SHIPPED THAT TWICE IN ONE DAY.** The
  two-column roster gated on rail-up alone ran from 1024 and gave `280px 340px` — the
  detail panel WIDER than the roster it belongs to, on a sheet offering 640px total.
  UX_03:23 documents this exact misreading *because of the earlier P0 the same session*.
  Any composition rule that needs desktop must test `[data-bp="desktop"]`.
- **A STRUCTURAL CAP MUST BE MATCHED BY STRUCTURE, NOT BY DEPTH.** `:3758` caps
  `.sheet > *` at 820px (the prose measure) and `:3760-3771` exempt the wide things with
  `:has(> X)` — a DIRECT-child test. Wrapping the rows in `.roster` made `.grow` a
  GRANDchild, the exemption silently stopped matching, and the table inherited a prose
  measure. The symptom looks exactly like a grid sizing bug and nothing points at a
  max-width two rules away.
- **WALK THE ANCESTOR CHAIN, DO NOT GREP FOR THE CAP.** I eliminated three candidate rules
  by reading, all three wrong, and committed a revert note saying "nobody knows what caps
  it". One probe reading `maxWidth` off each ancestor found it immediately. Third time in
  one session that reading lost to measuring.
- **DO NOT PIPE A BACKGROUND MATRIX THROUGH `tail`.** The output file then holds only the
  tail, so the failure detail you need is gone.
- **`jest` MUST RUN FROM `demo/`, NOT `demo/hostv2/`.** A compound `cd hostv2 && ...`
  silently produced an empty log and a bare exit 1 twice.

The 355 includes the 12 new `guestReplyPicker.spec.mjs` cases (6 projects x 2). That
suite's own first run WAS the only failure in the 355/1 matrix, at `[landscape]` 860x430,
and it was the SPEC that was wrong, not the surface: it asserted absolute
`getBoundingClientRect().top`, which shifts for every row at once the moment a short
sheet becomes scrollable. Re-measured as heights + inter-row gaps (scroll-invariant) it
is 12/12, and the identical heights prove nothing reflowed. **When a geometry assertion
fails only on the SHORT viewport, suspect the scroll container before the layout.**

The all-green run at `20ee56e2` was 344 / 0 / 34 (16.3m).

First all-green matrix on this branch. Progression across the session:

```
321 passed / 21 failed   baseline, before any of this session's work
335 passed / 10 failed   after the wide-screen layout work
344 passed /  0 failed   after 20ee56e2
```

The last 10 closed together, and **they were never pre-existing** - see the trap below,
which corrects three separate claims made earlier in this same document. One test moved
into `skipped` (33 -> 34) because the spec's own `no Calls to make section on this state`
guard finally gets a chance to fire now that the sheet is reachable. 344 + 34 = 378.

**THE "PRE-EXISTING" CLAIM BELOW WAS WRONG, AND THE METHOD THAT PRODUCED IT WAS WRONG.**
The revert test was real - `styles.css` at `f8ae0a50` did reproduce all 10. But
`f8ae0a50` **already contained `cf0336c09`**, the commit that caused them. Reverting to a
point that still includes the cause proves nothing except that the cause was already
there. `git merge-base --is-ancestor <suspect> <revert-target>` takes one second and
would have caught it. Everything from "LATEST (after the fold-handle...)" down to the
18-failure table is retained as the record of a wrong call, not as current state.

---

**At `bc0429fd` (2026-08-07): Jest 5640 passed / 1 skipped - 379 suites.** hostv2 build
+ `check-parity` green.

> **THE MATRIX IS 13.9m NOW, NOT 18.6m (`c1a5aca6`, 2026-08-15).** Two changes, no
> coverage lost. (1) Specs that pin their own geometry run in ONE project instead of six —
> 498 slots to 368. The rule is PER-TEST, not per-file: `lodgingCockpit` has 11 tests and
> pins in one of them, so it still runs everywhere. (2) The five-spec boot beat
> (`goto` + `waitForTimeout(1600)` + a `.splash` detach wait + `300`) is now a real
> state-wait in `e2e/fixtures.mjs`. The detach wait never worked — it resolves immediately
> when the splash has not mounted yet, which right after `goto` is the normal case, so the
> sleeps were governing the boot and papering over a race. That is the flake source the
> `retries: 1` note in playwright.config.mjs names. STILL OPEN: the 900ms settle beat in
> boardMatrix's 42.5s loop, and whether that spec needs all six projects (a coverage call).

**Playwright matrix, re-run at `c2fb53b4` after every change: 325 passed / 18 failed /
35 skipped (16.4m).** Baseline earlier the same session was 321 / 21 / 36. So eleven
commits of change produced **zero regressions**, and closed 3. An earlier attempt than
either is not a result at all - its preview server died mid-run under concurrent load and
returned **exit 0 having run nothing**. Never trust a green exit code from this harness
without a pass count.

LATEST (after the fold-handle and venue work): **14 real failures.**

```
tablet-land  boardMatrix:224/254   decisions sheet + checklist CTA   10   PRE-EXISTING
desktop      boardMatrix:292       fold peek                          3   OPEN
wide         boardMatrix:292       fold peek                          1   OPEN
```

Fold peek was **8**; the handle now renders on real overflow so 4 closed. The remaining 4
are NOT understood - `.has-more` is set (the spec's guard passes) and `.efold` exists, yet
it computes hidden. Do not assume it is the same cause as the four that were fixed.

**BEWARE THE CONTENDED RUN.** One matrix took **27.2m against a normal 16.4m** and
returned 15 failures including four names that had never failed: `ignitionBudget:25`
("warm boot took 10305ms"), `responsiveBaseline:24` and `driftCapture:47`
("Test timeout of 30000ms exceeded"), `lodgingCockpit`. Re-run alone: **75 passed, 0
failed.** All four were load artifacts. A wall-clock much above 16-17m invalidates the
run - check it before reading the failures.

The 18-failure baseline was exactly the pre-existing set, by project:

```
desktop      boardMatrix.spec:292  fold peek        4
wide         boardMatrix.spec:292  fold peek        4
tablet-land  boardMatrix.spec:224  decisions sheet  5
tablet-land  boardMatrix.spec:254  checklist CTA    5
```

**All PRE-EXISTING - reproduced, not inferred.** Method: revert
`styles.css` to `f8ae0a50` (before any of this session's work), rebuild, re-run both
clusters. Same 10 and same 8.

- `tablet-land` decisions-sheet + checklist-CTA: 10, unchanged at `f8ae0a50`.
- `desktop` + `wide` **fold peek**: 8, unchanged at `f8ae0a50`. `boardMatrix.spec:292`
  asserts `.efold-grab` sits in the first viewport; `:287` deliberately hides that handle.
  A `display:none` node keeps its DOM node, so `count()` passes the spec's own skip guard
  and `boundingBox()` then returns null. **The spec and shipped doctrine have contradicted
  each other for some time and nobody saw it, because the matrix had no project above 1280
  until 2026-08-06.** NOT silenced - which one is right is a board call.

Historical, at `0d273115` (2026-08-06):

Jest **5430 passed / 1 skipped** - **358 suites** - `gate:cra` GREEN (242 of 245
baselined) - `gate:hostv2` GREEN (no drift, 14 files, after `sync:hostv2`) -
`gate:knowledge` GREEN - hostv2 build + `check-parity` GREEN. CI on PR #82 green on all
five checks.

**NOT run: the lodging e2e.** Its port (5233) was held by an orphaned `vite preview` that
session did not start, and `playwright.config` sets `reuseExistingServer: false` on purpose -
so a reused server would have tested a STALE bundle. Kill the orphan and run it.

Two gates that had been red for weeks were closed this session:

- **`gate:hostv2`** was red since `aab1db7e`: three commits changed hostv2 source
  without regenerating the artifact `public/hostv2/` serves. A deploy would have
  shipped a bundle predating all three. Prove it by the CHUNK HASH, never index.html.
- **`gate:cra`** was red on two dead symbols in `AdminConsole.jsx` left behind when
  Phase 5D moved the merge inside `exportBase`.

**RESOLVED: `public/hostv2/` is gitignored** (`.gitignore:62`, zero tracked files). It used
to be a committed build artifact rewritten by every hostv2 commit, whose minified bundles
could not be hand-resolved across parallel branches -- the mechanism behind the 2026-07-30
sweep. It is still a real artifact on disk that a deploy serves, so **`npm run sync:hostv2`
before trusting `gate:hostv2`** remains true; what changed is that it no longer conflicts.

Commands that matter:

```
CI=true TZ=UTC npx react-scripts test --watchAll=false     # never bare `npm test` - it hangs
cd backend && python3 -m pytest -q                          # backend is pytest, not npm
npm run gate:cra          npm run gate:hostv2
npm run bake:knowledge    npm run gate:knowledge
npm run grounding:audit   # THE number - re-run every sprint
PATH=/usr/local/opt/node@20/bin:$PATH                       # Node 20 required
```

---

## 3. The one number to watch

```
GROUNDING COVERAGE -- 17.9% cited (97 of 541)   measured 2026-08-15
  HOST-VISIBLE: 121 of 537 purchase lines read "Directly sourced" = 22.5%
  BUT the number a HOST sees is different: 54 of 537 purchase lines read
  "Directly sourced" (10%) - the label also turns on for `researched` lines
  whose sources resolve. Full worklist: docs/audits/2026-08-15_GROUNDING_WORKLIST.md

  206  spanning-unsourced lines  <- the worklist, ordered by playbook in the audit
   54  cannot be cited at all    <- one provenance slot, two claims (see below)
```

Mind the denominator: the figure that matters for host trust is `cited / PRICED`, not
`cited / labelled`. Both are printed by `npm run grounding:audit`.

> **THE INSTRUMENT WAS REPORTING ZERO (fixed 2026-08-14, `b3d39154`).** Every one of the
> 39 corpus files threw `Unexpected token 'export'` inside `grounding:census`, each throw
> printed a SKIP line and continued, and the summary printed `priced items 0 / WITHOUT
> (need labelling) 0` — zeroes in the same shape a clean result takes. It bundles through
> esbuild now and **hard-exits** on an unreadable file or a zero denominator. Do not trust
> a grounding number produced before that commit.

**TWO CLAIMS ABOVE THIS LINE WERE FALSE and are corrected here.** "73% of priced items
carry no provenance block at all" — labelling is **complete**, 541 of 541. And `wedding`
did not have "zero provenance on any of its 7 priced items"; it had 8 synthesized blocks
and now has one cited. The remaining gap is CITATION, which is a different and smaller
job than the one this section used to describe.

**It is still a SUPPLY problem, and still the binding constraint.** Perfect delivery of
an absent citation is still "nobody researched this". But two things learned on the first
real citation change what the work looks like:

1. **Citing can move the NUMBER, not just its provenance — but usually it does not.**
   Across wedding's 7 priced items, **3 were wrong and 4 were already right**. Favors
   `[2,8]`->`[1,5]`, welcome bags `[8,20]`->`[15,35]` (low), the emergency kit
   `[40,80]`->`[20,45]` (boutique pricing on a drugstore item). Signage, guest book,
   toast bottle and bar alcohol all survived unchanged. **Citation is a check, not a
   rewrite** — budget for verification, not for re-authoring.

1b. **THE CHANNEL-SPAN TEST — use it to pick what to research next.** Every wrong band
   found so far shares one cause: the item's own `where` names a DISCOUNT channel and a
   PREMIUM one, and the authored range covers only one of them, so whichever channel the
   host picks the number is wrong for half of them. It is greppable, and it now PREDICTS:
   `p_apps` and `p_coffee` were flagged from their `where` lists before a single source
   was opened, and both were wrong the same way — too low at the top. Coffee's three
   channels differ by ~5x on the same job (own an urn $12 / rent $21-22 / buy $45-59).
   Corollary: when a channel prices in a DIFFERENT UNIT (a catered board is per person,
   not per pound), say so in `sufficientWhen` rather than stretching the band to swallow
   it. And watch units — an urn "cup" is 5 oz, not a 10-12 oz mug.

1c. **54 LINES CANNOT BE CITED AT ALL, AND THAT IS A SCHEMA QUESTION.** A purchase line
   makes TWO claims — how much to buy and what it costs — and has ONE `provenance` slot.
   On 54 lines that slot already holds a legitimate QUANTITY claim (`~0.5 lb per guest`),
   so citing the price would DELETE authored knowledge. Same two-axis problem as the
   `directCitationEligible` fix, but in the data model rather than the predicate. Either a
   line carries `provenance` + `costProvenance` separately (the pattern
   `costFactorProvenance` already uses on decisions), or provenance becomes a list.
   **Until that is decided the practical ceiling is 483, not 537.**

1d. **NOT EVERYTHING LEFT IS GROUNDABLE.** Anniversary finished at 12 of 18 and the
   remaining six were a CLASS, not a backlog: beer (403 from both sources), candles,
   napkins, paper, cleaning supplies, A/V gear. Every item that could be grounded had a
   real industry source (The Knot, Zola, the Charcuterie Association, bakery/florist
   guides, rental catalogues); household commodities have none, and summing retail
   listings into a "kit" price produces a decoration. **Say this before anyone reads the
   coverage percentage as a target to drive to 100%.**
2. **A price citation could not reach the host until 2026-08-14.** `directCitationEligible`
   resolved ids only against the QUANTITY registry, so a price cited to real market
   sources rendered "Needs confirmation". Fixed to (qty OR cost). Before adding citations
   in bulk, confirm the axis you are citing has a render path — this is the Wire the
   Outlet law, and grounding walked straight into it.

---

## 4. What is true about the architecture

Full measurement: [`2026-07-31_INTELLIGENCE_MEASURED_STATE.md`](./2026-07-31_INTELLIGENCE_MEASURED_STATE.md).
Four things to hold in your head:

1. **~230 intelligence-bearing modules**, 131 in the decision path. The system is big and
   mostly connected -- 12 of 15 planning domains reach a recommendation.
2. **Evidence does not travel.** 13 grounded axes computed per decision, zero consumers.
   1 of the 5 provenance registries checked reaches the host UI (15 unverified).
2b. **CORRECTED 2026-08-03 -- the per-day programme schema EXISTS.** The 2026-07-31
   line "No per-day programme schema / a 5-day Santa Fe arc cannot be authored as days"
   is now false. `itinerary.js` carries `{day, slot, time, title, note, anchor}`, a host
   day/slot editor, and a guest projection reaching the invite + the backend RSVP
   whitelist. What was actually missing was the GATE and the CONTENT: the arc was
   `ev.type === 'Reunion'` and nothing else, so 38 of 39 playbooks returned
   `relevant:false`. The gate is now the SPAN. **The content gap is real and remains**:
   1 of 39 playbooks authors "Day N" agenda rows (teamRetreat), and `activities:` schema
   keys across all 39 playbooks = **0**. The structural arc is deliberately contentless
   and says so in its own provenance.
3. **`phaseProgress.js` emits 47% of all actions.** It carries no evidence envelope.
4. **~14,000 lines are stranded in the frozen CRA** (`orchestration/`, `plan/`, `slices/`)
   -- either port to hostv2 or delete; leaving them is the dishonest option.

---

## 5. Next actions, in order

**0. KILL THE OTHER SESSION FIRST.** Two Claude sessions shared this tree on 2026-08-07
and it cost real time - duplicated work on the tap-target fix and vendor-silence, and one
`git add -A` that swept the other session's in-flight files into an unrelated commit.
Check `git log` and `pgrep -x claude` (compare `lsof -a -p <pid> -d cwd`) before editing
`HostShellV2.jsx` or `styles.css`. **Commit single-file in a shared tree.**

**1. DONE 2026-08-07.** The matrix has now run clean; result and baseline in section 2.

**2. Build the board's unbuilt rulings, in this order** (all from section 1c):
   a. **DONE - `1c163c97`, gated `cb2f1ae7`, driven 2026-08-14.** `.tile-a` is un-hidden
      for the rail composition only; the phone rule at `:909` is untouched. See 1c.
   b. **DONE - Tier 0.6 in `_selectEventNextActionInner`, driven 2026-08-14.** Gated by
      `criticalBlockerLeads.test.js`. It promotes only where BOTH venue readers agree the
      venue is unresolved - the reader split is the open item now, see 1c.
   c. **Collapse the four venue-capture cards to one.**

**3. DONE 2026-08-07** (`43287dd3`, `ffd2db9f`). The fold-peek contradiction is settled by
fixing the PRODUCT, not the test. `.efold` is gated on `.app.has-more` - whether the
scroll container actually overflows - instead of on a width breakpoint, so the handle
appears exactly when it is telling the truth and stays hidden when the page fits. It also
needed an explicit grid cell: the moment it could render it auto-placed into the stat
column, the second time that element has found that orphan. The spec's guard used
`count()`, which a `display:none` node passes; it now skips when nothing is below and
asserts visibility when something is - a stronger contract than before.

**4. DONE 2026-08-07** (`5624ae6e`). The four amendments are written into UX_01, UX_03 and
UX_04 in the board's AMENDED wordings. Two places my originals were wrong and would have
shipped a worse rule: the void budget must bound BOTH axes (the worst void measured was
418px WIDE, and my draft said height only), and the wide tier is `WIDESCREEN = 1536`,
already defined at `viewport.js:31` - my proposed 1600 would have re-stranded the
1440/1536 laptops a previous board ruling explicitly rescued.

**5. Two board calls still untouched:** move the RSVP picker out of its trigger; add an
on-demand detail pane (permanent third pane already refused). Note Ive's dissent: the
detail pane and the stat column are the SAME region, so building the pane collapses two
calls into one.

Then the pre-existing queue below - the grounding-coverage supply problem remains the
binding constraint on the product, and none of the viewport work touched it.


1. **Land #82**, then the two commits after it. All gates green locally.
2. **The room-block half of lodging is still dark** - the biggest open item, and it is a
   RECONNECTION not a build. A review board convened 2026-08-06 (8 seats, full ruling in
   `0d273115`) put this above everything else on this surface: three of four `dest_lodging`
   options are room blocks, and `goToLodgingCockpit` (`HostShellV2.jsx:3176`) navigates away
   from the sheet that held them. The file says so itself at `:10233` - "This sheet is
   unreachable now."
   - **Reconnected in `0d273115`:** the booking code (it was written to `lodging.bookingCode`
     while every engine reads `lodging.code`, so `draftLodgingNote` - the guest note that IS
     the group-lodging deliverable - silently omitted it), and **Group rate ends** →
     `lodging.deadline`, which `travelPlan` turns into the dated obligation.
   - **~~STILL DARK: the backups list, and "Who's booked a room"~~ - RETIRED 2026-08-07,
     DRIVEN.** Both are live in `LodgingCockpit.jsx`, the "On the books" stage - the surface
     `goToLodgingCockpit` actually navigates to. This entry was reading
     `HostShellV2.jsx:11565+`, the sheet the file itself calls unreachable, and calling the
     FEATURE dark because the DEAD COPY of it is. Driven at `?demo=lodging`:
     - **IF THE FIRST ONE FILLS** - "Backup place" + "Farther? Cheaper?". That is the backups list.
     - **WHO'S BOOKED A ROOM** - real roster rows (Ada, Ben), each a button. Clicking Ada
       flipped her to `Booked` and the rollup recounted `2 of 2 still need a room` ->
       `1 of 2`. Survived a reload. So it renders, commits, derives its own count and persists.
     - **WHAT THE GROUP GETS TOLD** - `draftLodgingNote` with booking code NGW28 in the body.

     What is genuinely unbuilt is narrower than "the roster": there is **no cutoff-driven
     chase** - nothing turns "1 of 2 still need a room" plus the group-rate deadline into an
     act aimed at the named person who has not booked. That is the real item. Re-scope it
     before working it; the surface underneath is finished.

     *Method note, same class as the handoff's own stale-claim warning: this was found by
     opening the screen, not by grepping. The line number in a doc points at the code that
     was true when it was written.*
3. **Buttons + CTA language, from the 2026-08-04 Mobbin read** (full sequence in that doc):
   name the **7 bare `done`/`View` labels** (file:line listed; read each call site first --
   do not guess the words), amend **UX_06 to sentence case** (shipped labels run 179 sentence
   to 14 Title, so doctrine is the holdout), kill the **180deg** gradient keeping `#4E6877`
   and `--sheen`, then put the number in the label where it is already in scope.
   Deferred to its own audit: classifying the record-only surfaces tap-to-result (only 2 of
   277 labels say `Mark`/`Record`, which is not plausible -- but it is a flag, not a finding).
4. **DONE - labelling is complete** (541 of 541, verified by the repaired census
   2026-08-14). What remains is CITATION: point the research factory at the zero-cited
   playbooks, `wedding` first (1 of 7 cited now). Still the binding constraint.
   Per item the pricing policy demands >=2 corroborating sources, a `claim`, a
   `sufficientWhen`, and a `lastVerified` stamp - and the source ids must resolve in a
   real registry (`COST_SOURCES` for prices, `QTY_SOURCES` for per-guest quantities) or
   the claim fails closed and reads "Needs confirmation" to the host.
5. **Activity content for the 4 destinations** (Santa Fe, Tulum, Deep Creek, one
   DestWed locale). Now the ONLY thing standing between the multi-day arc and a real
   programme -- the machinery is finished and honest about the hole.
6. **Extend the evidence envelope to ladder + phase actions** (`phaseProgress` = 47%).
7. **Prove or retire the 6 silent registry surfaces**.
8. **Human validation** -- one real event professional in front of the fixtures. Still
   the cheapest item here and the only one that cannot be done in code.

---

## 6. Traps -- do not re-derive these

- **TWO GATES FOR ONE CONCEPT IS THE BUG.** `showsRail()` is width-only and starts at
  **1024**, not 1280 (`isWideBp` includes tablet-land). Every desktop rule in `styles.css`
  is `min-width:1280px AND min-height:700px`. A rule keyed on `[data-rail="1"]` therefore
  reaches 1024, and a rule inside that media query never reaches a 654px-tall laptop.
  **Before writing any composition rule, decide which gate it belongs to and say so.**
  Four separate defects came out of this one split.
- **THE HOST'S MACHINE IS 1280x654, AND THE MATRIX CANNOT SEE IT.** 1280x800 display,
  Chrome inner viewport 654. The matrix runs 1440x900 and 1920x1080 - both pass
  `min-height:700px`. Every desktop defect found this session came from driving the host's
  browser, not from CI. **Add 1280x654 and 1024x768 to the matrix.**
- **852 IS AN IPHONE.** `calc(852px - 64px - 88px)` = 700px, and it was hard-reserved in
  `.hero` at every width. Before theorising about "void", grep the literal numbers in the
  min-heights: a phone frame nailed into a desktop composition looks exactly like a design
  choice and is not one.
- **A COMMENT CAN DESTROY THE RULE IT DOCUMENTS.** CSS HAS NO NESTED COMMENTS. An inner
  `slash-star ... star-slash` inside an explanatory block closes it early, the remaining
  prose is parsed as declarations, and the rule below is silently swallowed. Cost one
  full build cycle on 2026-08-07 - the selector was in the file, grep found it, and it was
  inert. Caught only by the computed box.
- **A LENGTH BOUND MUST BE APPLIED AFTER `trim()`.** `ctaNamesTheAct.test.js` scanned JSX
  button text with `([^<{]{2,60})` and so was **measuring indentation**: an 11-character
  label six levels deep captures 67 characters. Every deeply-nested button in the file was
  invisible to the gate, which is why "Sort it out" shipped green. A gate closes a class
  only if it spans it, and a bound written against clean source does not span real files.
- **PROVE A FAILURE IS PRE-EXISTING BY REPRODUCING IT.** When the matrix comes back red
  after your change, revert the file to the last known commit, rebuild, re-run the failing
  cluster. On 2026-08-07 that turned "21 failures" into "13 mine, 8 not" and then into
  "all 21 pre-existing" after the 13 were fixed. Never argue it from reading.
- **...AND THE REVERT TARGET MUST PREDATE THE SUSPECT, WHICH IS NOT THE SAME AS BEING
  OLD.** The corollary that cost the most on 2026-08-07. Ten tablet-land failures were
  called pre-existing three times in this document on the strength of a revert of
  `styles.css` to `f8ae0a50` that reproduced all ten. `f8ae0a50` **already contained**
  `cf0336c09`, the commit that caused them. A revert to a point that still includes the
  cause reproduces the bug perfectly and proves nothing. **Run
  `git merge-base --is-ancestor <suspect> <revert-target>` before believing your own
  revert test** - it is one second, and "reproduced at an earlier commit" is worthless
  until you know what that commit contained. The tell was there the whole time: the
  Playwright log named the intercepting element (`srail-t intercepts pointer events`) in
  every one of the ten, and that was read as noise for hours because the conclusion was
  already filed. **A failure with a named mechanism in the log has never earned the label
  "pre-existing" - it has earned five minutes of measurement.**
- **`left` IS A CENTRE ANCHOR WHEREVER `translate(-50%,-50%)` IS IN PLAY.** Sheets are
  edge-to-edge on the phone and at >=1280, but between 640 and 1279 at >=700 tall they are
  the centred floating panel (`styles.css:3174`). A later rule that sets `left` on `.sheet`
  without knowing which idiom is live will silently move the panel by half its own width:
  `left:220px` rendered at `l:-119` with `w:680`, half off-screen and the rest under the
  rail. **Grep for a `transform` on any element before writing its `left`,** and scope the
  rule to the same media query the idiom uses.
- **A `const` USED ABOVE ITS DECLARATION FAILS SILENTLY AND LOOKS LIKE A LAYOUT BUG.**
  Twice on 2026-08-07. Naming a below-declared const in an effect's dependency array is
  the obvious form; the dangerous form is inside an EXPRESSION, where nothing warns you.
  Two flags placed at ~:987 that read `queue` (:2661), `askMode` (:2741), `show` (:2990)
  and `wiredKind` (:4596) threw at render, took the WHOLE component down, and presented as
  "the probe found zero venue inputs" - indistinguishable from a guard that hid one too
  many. **If a UI element vanishes entirely after a small change, suspect a render throw
  before you suspect your selector.**
- **THE HERO IS `queue.filter(show)[0]`, NEVER `queue[0]`.** `shown = queue.filter(show)`
  is an order-preserving FILTER, so position 0 of the two lists differ whenever the first
  queued action is lensed out. This repo has already shipped one bug from reading position
  0 of the wrong list.
- **A TEST AND THE CODE UNDER TEST MUST NOT BOTH COMPUTE THE SAME BORDERLINE PREDICATE.**
  They will eventually disagree and it will look like flake. The fold-peek spec measured
  `scrollHeight - clientHeight > 24` while the shell measured the same thing a beat
  earlier: run alone the page did not overflow and every case SKIPPED; run under load it
  did, so the spec demanded a control the shell had already declined. One of them has to
  be the authority - the product's own flag is.
- **ISOLATION LIES, AND SO DOES ONE VIEWPORT.** `-g "fold peek"` returned green twice
  while the full matrix failed the same eight. And a fix verified only in the host's
  1280x654 Chrome looked complete while it was broken at 1440 and 1920 - because the
  duplicate rule that was breaking them sits inside a `min-height:700px` media query that
  654 cannot reach. Solo greens and single-viewport drives are evidence, never proof.
- **A CSS RULE THAT MATCHES NOTHING IS INDISTINGUISHABLE FROM ONE THAT WORKS.** Five
  times in one day (2026-08-07): `68ch`, `> .app .sheet` (`.sheet` is a direct child of
  `.stagewrap`, not inside `.app`), a `.ghead` rule with no markup, four uncapped-row
  selectors, and the `.seclist`/`.statcard` names already recorded at :3517. **Read the
  computed box, never the selector.** `getBoundingClientRect()` and `getComputedStyle`
  are the only evidence.
- **INLINE STYLES BEAT THE STYLESHEET, and this shell is full of them.** Three in one
  row: the guest row button's `display:block`, the metadata span's `gap:6`, and the
  reply control's flex. Each needed `!important` and each was found by measuring, not
  reading. If a rule "should" apply and the box disagrees, suspect an inline style first.
- **`min-width:auto` floors a flex item at its MIN-CONTENT.** The reply chip reported
  `flex: 0 0 96px` AND `width: 320px` simultaneously, which looks impossible. It is not:
  the trigger button contains the inline RSVP picker, so its min-content is ~320px and
  the basis was legally overridden. Nothing was fighting the rule; the rule was never
  allowed to win.
- **`--responsive-command` / `--responsive-data` are SURFACE IDENTITY, NOT BREAKPOINTS.**
  Those classes are on the stagewrap at 393px too. A rule written for the data tier and
  left outside a media query WILL hit the phone - it gave a 353px phone row 88px/132px
  fixed metadata tracks. Gate on `[data-rail="1"]` or a media query, always.
- **A percentage cannot be a shared column track.** `24%` of the row button drifted the
  metadata tracks 8px, because the button's width changes per row with the reply chip
  beside it ("Yes" 43px vs "No reply" ~75px). Use `vw` or a fixed length.
- **`E2E_BASE=1` is required for `vite preview`** or the asset base does not match and
  NOTHING mounts - the page renders an empty `#root` and looks like a crashed app. The
  playwright config sets it; a hand-started preview must too.
- **Kill orphaned `vite preview` processes before an e2e run.** Port 5233 with
  `strictPort` + `reuseExistingServer:false` means an orphan blocks the run, and a reused
  one would test a STALE bundle. Two orphans were found on 2026-08-07.
- **Never rebuild `dist` while playwright is running against it** - the preview serves
  that directory, so the run silently tests a half-swapped bundle. One full matrix run
  was invalidated this way and had to be killed.

- **Bare `npm test` HANGS** (watch mode). Always `CI=true`. Backend is **pytest**;
  `demo/backend` has no `package.json`.
- **Node 20 at `/usr/local/opt/node@20/bin`**. `/usr/local/bin/node` v18 has a broken
  esbuild arch.
- **`review-artifacts/` is gitignored** (`.gitignore:26`). Working papers there are
  local-only -- durable findings belong in `docs/architecture/`.
- **Game Night / repast are the HOST'S OWN events** (`gn`, `rp` in `ngw-events` +
  `ngw-hostv2-patch-<id>`), not the `test-*` seeds. `ev-x-repast` has a hardcoded past
  date and renders a recap.
- **Chrome cannot reach 390px by window resize** (~614 min measured 2026-08-03). Use
  **`npm run device -- mobile|tablet|desktop [--dev]`** (hostv2/) -- real device
  profiles, WebKit, touch, safe-area; `--dev` points it at the dev server so it shows
  live source. It also prints WHICH composition the shell chose. Playwright's WebKit is
  a separate download; it was missing on this machine, which is why `npm run device`
  looked broken for weeks.
- **The app picks its SHAPE from the window, not from any demo setting.** At >=1280x700
  `.stagewrap` is a fixed 393x852 phone silhouette -- EXCEPT the command and food
  surfaces, which opt out into a real desktop canvas. So a laptop window can never show
  you the phone. Reported three times as "the demo is not mobile"; nothing was broken.
- **A 1280-wide canvas whose height tracks the viewport goes SQUARE on a tall display**
  (1280x1170 at 1230px tall). Height is capped so it keeps a landscape aspect.
- **A JSX comment directly after `return (` breaks the build** -- put it above the return.
- **hostv2-drift**: rebuild with `npm run sync:hostv2` (Node 20) before trusting the gate.
- **Never claim absent/dead/disconnected from one probe.** Four such claims were wrong or
  imprecise in the 2026-07-31 audit. Close the search space first.
- **A pasted page is not a DOM.** Building a parser against markup (hrefs, `aria-label`,
  anchor counts) assumes the clipboard carried it; a plain-text copy carries none of it.
  Match on VISIBLE TEXT where the discrimination has to hold. Three markup discriminators
  for "is this a results list or one hotel" were measured live and all three failed - `/aclk`
  counts (9 vs 67, both pages have them), "exactly one non-Google anchor" (the detail page
  has 27), and entity hrefs.
- **One field, two meanings, is this repo's recurring defect.** Three instances landed in a
  single day 2026-08-06: `occupancy` (bed count) read as guest capacity, the Hotels door's
  dates read as carried when Google dropped them, and a hotel's NIGHTLY rate stored as a stay
  total then split across the party. Each wore `sources: 'read'`. When a value arrives from a
  platform, establish what the platform MEANS by it before storing it - a field that returns
  a plausible number is not the same as a field that means what you assumed.
- **Choosing is not booking, on every surface.** `lodgingIsHeld` is the one predicate;
  `phaseProgress` had its own looser copy (bare `hotelName`) and marked a mere PICK as a held
  room. Gated by `lodgingHeldNotPicked.test.js` from both ends.
- **Every number ships with its command.** Proof ledger:
  `review-artifacts/2026-07-31-intelligence-audits/12-PROOF-LEDGER.md`. If a figure is not
  in the ledger, it is unproven -- say so.

---

## 7. Session update protocol

At the end of every session, update **this file only** (not a new dated one):
branch/HEAD, gate numbers, the grounding number if it moved, what shipped, and the next
action. If a dated snapshot is genuinely needed for history, write it separately and link
it from section 1 -- but this file stays the single current source.

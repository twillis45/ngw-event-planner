# Issues - New Year's Eve party for 25, private room at a restaurant

Run: 12/16/2026, iPhone 17 simulator (iOS 26.3, 390pt) on a local build of 09d3756df
(API pointed at a dead port, so nothing reached production). Screenshots in iphone/ and ipad/.
Severity: S1 wrong/misleading to a host, S2 broken or clipped UI, S3 polish.

| # | Sev | Where | Issue | Shot |
|---|-----|-------|-------|------|
| 1 | S1 | Intake "What I heard" | "renting a private room at a restaurant" is dropped. No venue row; the app never records that it is a restaurant. | iphone/01 |
| 2 | S1 | Invite card | WHERE reads "At home / Alexandria, VA 22314" for a restaurant event (I only gave a city). Venue type never asked before the invite was made. | iphone/11 |
| 3 | S2 | Invite card | Kicker text is garbled: "+ The time guests arriveReplies by ++ How guests reach you+ Hosted by" runs together at the top of the card. | iphone/11 |
| 4 | S2 | Result after intake | "Check and share invite" does nothing on tap (3 taps; page only scrolls). | iphone/02,03 |
| 5 | S2 | Result after intake | Result card does not show the date (Dec 31). | iphone/02 |
| 6 | S2 | Next step | "Whose midnight is it" is marked "6 days late" for an event 15 days out. | iphone/08 |
| 7 | S1 | Next step budget | Plan estimate ($776 for 25) assumes you cook and shop; no restaurant minimum, room fee, or per-head menu price. Options $500/$900/$1,300. | iphone/05,06 |
| 8 | S2 | Next step | Intake says "Your address: Where is your place?" for a restaurant event. | iphone/02,07 |
| 9 | S2 | Venue section | "Venues near Alexandria - Google..." button label is clipped on both edges. | iphone/16 |
| 10 | S2 | Venue saved | Title cuts the address to "Harbor Grill, Birch Room, 110 King" (drops "St"); the venue is never split into name and room. | iphone/18 |
| 11 | S2 | Venue section | After "A venue" + a saved name, the app still asks "Check the space" with 4 home-style rows; no restaurant rows (minimum spend, room fee, menu, deposit, end time). | iphone/19 |
| 12 | S2 | Your plan | Venue tile has no done mark after the venue was saved (Date got one). "1 of 12 sections done" counts Date only. | iphone/20 |
| 13 | S2 | Guests | Progress reads "0 of 5" with three answers already given (by name, no plus-ones, adults only). | iphone/24 |
| 14 | S2 | Guests, after adding a name | Page shifts sideways: "1 name" and "24 open seats" are cut at the right edge, and the cards run past it. | iphone/27 |
| 15 | S3 | Guests | Seat chip shows only "Test" for "Test Guest One" (first name only, two guests with the same first name would be identical). | iphone/27 |
| 16 | S3 | Food | Good: it recognized the restaurant ("The restaurant serves it", our pick). But the button reads "Go with the restaurant serves it" (broken grammar). | iphone/29,30 |
| 17 | S2 | Food | Header says "Decide what you're serving" cards overlap: the option row sits on a second outlined card behind it (double border). | iphone/29,30 |
| 18 | S1 | Food | With the restaurant serving, "How it's sourced" still says "Grocery one-stop", the list has Supplies for Decor/cleanup/rentals, and the serving styles offered include Drop-off, Pickup, Food truck, Potluck, BBQ pit master. | iphone/29,31 |
| 19 | S1 | Food | The estimate swings from $360-$1,100 to $585-$1,540 after one drinks pick, and the confirmation reads "Food: Sparkling wine..." for a drink. No restaurant minimum or per-head menu price is asked. | iphone/29,32 |
| 20 | S1 | Your money | $1,063 expected = Food + Drinks + Supplies only. No line for the private-room fee or minimum, deposit, service charge, tax, or tip, the biggest costs of a restaurant room. "Over budget by $163" is therefore understated. | iphone/33,34 |
| 21 | S2 | Your money | First fix offered is "Trim Flutes from the supplies run" ($57) for a restaurant event whose supplies the restaurant normally covers. | iphone/33 |
| 22 | S1 | People you're hiring | Home-party advice for a restaurant room: "a tray of sliders staged in your own oven at 11:45", "morning-after cleaning / staged cleanup kit". Nothing for a restaurant room (the venue coordinator, a photographer, music, decor). | iphone/35 |
| 23 | S3 | People you're hiring | Row copy starts mid-sentence ("or guests order their own...", "or a tray of sliders...") and one ends on "...not a driver's". | iphone/35 |
| 24 | S2 | Checklist | Counts do not add up: "2 of 19" checked, "15 still open, 2 already handled" = 17. | iphone/38 |
| 25 | S1 | Checklist | Home-party tasks on a restaurant event: "Give the near neighbors the date and the honest end time", "Test the countdown source on the actual screen and wifi", "Confirm your caterer". | iphone/38 |
| 26 | S2 | Checklist | "Up next" task is dated Thu, Dec 10, six days before today (Dec 16), with no overdue marking on the row. | iphone/38 |
| 27 | S1 | Calendar | "Buy the sparkling wine and zero-proof sparkler to the bottle-per-five math" (Dec 28) on an event where the restaurant serves the drinks. Also "Give the near neighbors the date". | iphone/40 |
| 28 | S3 | Calendar | Back link reads "Sections" while every other section says "Your plan"; the page has its own Done and Months buttons that crowd the title. | iphone/40 |
| 29 | S1 | Calls | Calls to make still asks "How is the food served?" (Drop-off, Pickup, Buffet...) after the restaurant was chosen to serve. | iphone/39 |
| 30 | S2 | Calendar | "Rest of this week" lists Mon Dec 21; today is Wed Dec 16, so that is next week. | iphone/42 |
| 31 | S1 | Calendar, Dec 31 | Tasks assume a house party: "Recruit two pourers for 11:40", "music down a notch, glasses distributed". The restaurant staff does this. | iphone/44 |
| 32 | S1 | Calendar, Jan 1 | "Get the bottles into recycling", "Check whether collection runs this week", "Sweep the popper confetti... through the whole house" for a restaurant room. | iphone/45 |
| 33 | OK | Calendar | Month view works: Dec 31 ringed, Jan 1 +N dots match the day list (4 tasks), 6:00 PM shown on the event card, late item flagged and "Catch up" offered. | iphone/43 |
| 34 | S3 | What could go wrong | Card has "Plan for this" twice: in the card and again as the bottom button. | iphone/41 |
| 35 | S1 | Next step, 7 days out | Next step is "Make the food call: How is the food served? Drop-off, Pickup, Buffet..." even though Food already said the restaurant serves it. Copy says "ask the caterer". | iphone/57 |
| 36 | OK | Time (Change the day to Dec 23) | App reacts: countdown "7 days", "6 days late" gone, Food becomes the lit tile with a Needs-you dot, Next step shows "due in 4 days". | iphone/55-57 |
| 37 | S1 | The Day, 7 days out | First moment is "The evening spread assembled and covered / the bar built, water station out" at 3:00 PM, "You run this". Home-host timeline for a restaurant room. | iphone/58 |
| 38 | S3 | Your plan, More | "Fewer" tile has no clear meaning next to Family, Co-hosts, Ask, Stuck?, Settings, Pass. | iphone/52 |
| 39 | Env | Messages | "Couldn't reach it just now" is expected here (API blocked on purpose). Not scored. | iphone/46 |
| 40 | S1 | Your plan, "What's counted" | Two counts disagree: header "1 of 12 sections done" vs panel "4 of 8 parts of your plan handled". It lists Venue address and Guests as "handled" while the Venue and Guests tiles show open (grey) and "0 coming". | iphone/66,63 |
| 41 | S3 | What's counted | Missing space: "Tap one to open it.What needs you today is at the top of the board." | iphone/66 |
| 42 | OK | Time (Dec 17, tomorrow) | Header "tomorrow", food call "2 days late", tiles gain words: Guests "final count", Food "11 to get", Checklist "17 steps", amber on the ones that need you. | iphone/62-65 |
| 43 | S2 | Next step, tomorrow | Still shows "10 steps before tomorrow" for the plan while the top item is already 2 days late; nothing says the event is 1 day away and tasks are being skipped. | iphone/64 |
| 44 | S2 | Change the day | Picker disables every past date (Dec 16 is the earliest), so "event already happened" cannot be reached by moving the date; After needs a real clock or a seeded past event. Not a bug, but a limit of this walk. | iphone/ (picker) |
| 45 | S2 | Time (event today) | Next-in-plan jumps from "How is the food served? 2 days late" to "No late-night food drop booked yet, 7 days late". An event today shows a task 7 days overdue as the lead item. | iphone/68 |
| 46 | S2 | Next step, day of | "Still to do today: 1 left" sits directly above "3 things need you today / See all 3". Two counts for one list. | iphone/70 |
| 47 | S2 | Next step, day of | "Up first 3:00 PM" is a 3-hours-out prep task for an evening event, shown as the lead at 1:10 PM with "Run the day". The restaurant event has no setup the host does. | iphone/70 |
| 48 | S2 | The Day, live | The "Up first" card floats over the checklist rows and covers "The neighbors already know" and part of the next row; rows can't be read under it. | iphone/71 |
| 49 | S1 | The Day, live | "Before guests arrive" has home items: "The neighbors already know", "The overnight setup is findable", "The midnight station is staged". | iphone/71 |
| 50 | OK | Time (event today) | Next step flips to "It's today." and The Day shows live clock "1:10 PM", "doors 6:00 PM", "planned for 25", 0 of 8 before guests arrive. Your plan header/legend drop away and Guests/Food/Checklist stay amber. | iphone/69-71 |
| 51 | S3 | After, before the event | Page shows only one collapsed row ("The money") and then about 60% empty screen; no preview of what After will hold (count, thank-yous, recap). | iphone/72 |
| 52 | S2 | After, money | After lists Food, Drinks, Supplies "$0 of $626 est." etc. Nothing for the room fee, deposit or tip, so the post-event reckoning cannot match a restaurant bill. (Same root as #20.) | iphone/73 |
| 53 | S2 | After header | Event name wraps to two lines and the switcher chevron sits above the title baseline, crowded by the sun and search buttons. | iphone/72 |

## Not covered on iPhone
- The event after it has happened (picker blocks past dates; needs a seeded past event). After's "how many came", thank-yous, recap were not seen.
- Real invite send, RSVP replies, travel and ride flow past the invite card, sign-in. All deliberately not done.
- Only 1 of 25 guests added (a fake name, no email or phone).

## iPad (landscape, iPad Pro 13-inch M5, iOS 26.3)
| # | Sev | Where | Issue | Shot |
|---|-----|-------|-------|------|
| 54 | OK/S1 | iPad intake | Honest: a "Didn't make it into the plan" box quotes "renting a private room at a restaurant ... the plan won't act on it yet. Handle it yourself." Confirms #1/#2: restaurant is a known gap, not a bug in parsing. The iPhone view (keyboard up) did not show this box. | ipad/03 |
| 55 | S3 | iPad sidebar | Sidebar still shows the earlier sample ("Margaret Adeyemi's Retireme... Thu, Jan 28") and its Your plan tiles while a new event is being created; Hiring is lit amber for the old event. | ipad/03 |
| 56 | S2 | Venue (iPhone + iPad) | Choosing "A venue" removes the "Confirmed" line about a second later and the input jumps up; a tap aimed at the input right after lands on nothing. | iphone/16,17 ipad/09,10 |
| 57 | S1? | Venue field (iPhone + iPad) | Tapping the input itself did not focus it (4 tries across both devices); tapping its label did. Simulator taps, so unconfirmed on a real finger; worth a check because it blocks typing a venue. | iphone/17 ipad/10 |
| 58 | S2 | Venue search | Typing "Harbor Grill" returned live OpenStreetMap results (Homer AK, Hewlett NY, Dana Point CA, Glen Burnie MD), none near the Alexandria town the event already has. Also means typed venue text is sent to a third party even with our own API blocked. | ipad/10 |
| 59 | S2 | iPad Venue saved | Title is cut to "Harbor Grill, Birch Room, 1" (stops inside the street number). iPhone cut it to "...110 King". Same text, so the cut is by width, not by meaning; no town shown. | ipad/11 |
| 60 | S1? | iPad Food | Same venue text as the iPhone run but no "The restaurant serves it" choice: Food offers "Make the menu call", an Evening spread and a midnight wave of sliders and pigs in blankets, and a grocery-sourced shopping list. The iPhone run did offer it. Unexplained: could be order of answers or stale state; needs a clean reproduction. | ipad/12 |
| 61 | S2 | iPad Money | Page header row is clipped behind the cards: the "Your money" title and the help icon show only as slivers at the top edge. | ipad/13 |
| 62 | S1 | iPad invite card | WHERE prints "Harbor Grill, Birch Room, 1": the guest-facing card carries the cut-off street number (typed "110 King St, Alexandria, VA"). Same garbled kicker as #3. | ipad/18 |
| 63 | S2 | Layout shift (widens #56) | Next step also re-flows after an answer: "Decided - Undo" disappears about a second later and the primary button moves up ~40px, so a tap on "Look at your invite" missed. | ipad/17,18 |
| 64 | S3 | Next step on iPad | Pressing Return ("does it") on the sidebar-focused screen navigated to Calendar instead of accepting the pick; the keyboard hint is shown but not reliable after a sidebar tap. | ipad/16 |
| 65 | S2 | iPad Space and helpers | "Destination event" flips on a single stray tap with no confirmation and adds 7 travel tasks (and flips off the same way). My tap aimed at the parking input landed on it after the layout shifted (#56/#63 class). Both directions are undoable and the app says so, but the row sits where a mis-tap lands. | ipad/26,27 |
| 66 | S2 | Venue > Booked | "Is it booked?" offers "Book the venue", which only reopens the place-name editor. Copy says "Booking is in the people you're hiring", but the button does not go there. Nothing in the app can mark the room booked from this step. | ipad/38 |
| 67 | S1? | Venue name stored cut | After typing ", Birch Room, 110 King St, Alexandria, VA" in a second chunk, the SAVED name read "Harbor Grill, Birch Room, 1" (and the invite WHERE line carried it). Retyping the whole address in one go saved it intact. Likely typing interrupted by the suggestion list re-rendering (#56/#57 family); a real keyboard user could hit the same. Needs a clean repro. | ipad/11,38,40 |
| 68 | S3 | Venue re-save | Saving a new address re-asks "Is this a private home, or a venue?" even though the answer was already given; the host answers it twice. | ipad/40,41 |
| 69 | S3 | Venue headline | "110" renders as "1 10" (gap after the 1) in the large title. | ipad/40 |
| 70 | OK | Date & time | Accepting "6 PM is right" completes the step and the flow moves on to Venue; "Date & time is done. Undo" confirms it. | ipad/37 |
| 71 | S1 | Hiring (no room category) | Hiring lists only Rideshare staging, a "Late-night food drop (the midnight wave, outsourced)" and Morning-after cleaning. Nothing for the restaurant room itself, so Venue > "Booked" ("Booking is in the people you're hiring") cannot be completed by any path. | ipad/43 |
| 72 | S1 | Hiring market | "Which market: National prices - no area set" with a saved Alexandria VA venue; also the estimates note says "venue options narrow" for a host who has already picked a venue. | ipad/43 |
| 73 | S2 | Hiring add | Tapping "Add" opens the vendor sheet with a blank left column and the card starting mid-way down (title/header off the top); needs a scroll up to see it. | ipad/44,45 |
| 74 | S1 | Hiring honesty | After "Locked in": header says "Everyone's locked in - confirms, times, and paperwork all set" (green), while the Paperwork tab shows "Certificate of insurance overdue - venue may hold them at the door" and Delivery and Pickup windows still to mark done. Green and overdue at once. | ipad/47 |
| 75 | S2 | Rideshare vendor card | A rideshare/car-service staging card asks for a COI, delivery window and pickup window, and its alert says "Final inventory list due tomorrow". Paid-vendor paperwork for a service guests book themselves. | ipad/46,47 |

## iPad issues, continued (#76 onward)

CORRECTION to #60: after the venue was saved as a venue type, Food DID offer "restaurant serves it". It was a sequencing effect, not a missing option.

| # | sev | area | finding | shots |
|---|-----|------|---------|-------|
| 76 | S1 | Food/Money | Ticking "Bought" books the ESTIMATE as actual spend ("spent is now $650"). 8 ticks = $1,121 "spent" with no receipt. Money then flags "7 items still counted at an estimate". | ipad/6x, 88-89 |
| 77 | S1 | Money | Estimates alone took the plan to $1,121 vs $900 budget; tile turns amber and the step becomes "Bring the plan inside your budget". The Money screen has no way to edit the budget inline (tapping Budget does nothing). | ipad/88-90 |
| 78 | S2 | Food | List says "Catering - the caterer provides the food - 26 guests" for 25 guests at a restaurant (off by one, and "caterer" is wrong for a restaurant). | ipad/6x |
| 79 | S2 | Food | Estimate jumped $380-$1,165 to $615-$1,620 after choosing "restaurant serves it". A restaurant choice should narrow the range, not widen it. | ipad/6x |
| 80 | S1 | Food | Menu questions are all caterer-phrased ("The caterer needs this answer before the date") for a restaurant: Courses, Servers, Service timeline, Final headcount date, Food needs sent, Tasting, Leftovers. "How the food is served" re-asks 15 options (drop-off, boxed lunches, food truck, potluck). | ipad/69-77 |
| 81 | S3 | Food | Answering a menu question spawns new ones one at a time (Deposit or minimum, Food needs sent, Tasting, Leftovers). The count of "open" never settles, so progress cannot be judged. Deposit or minimum is the only restaurant-relevant one and it appeared last. | ipad/70-75 |
| 82 | S2 | Food | Dietary needs: entering counts (1 vegetarian, 1 pescatarian, 1 gluten-free) leaves the step blue ("Note dietary needs") and the Food tile grey. "Note dietary needs" only reopens the same counters. No way to mark it done. | ipad/79-86 |
| 83 | S3 | Food | A toast total looked inconsistent ($874 then "$906" for a $15.50 item). Not reproduced. | ipad/6x |
| 84 | S3 | Hiring | Insurance "Not needed" adds a new "Contract not on file" alert. | ipad/6x |

## Green status (iPad, local build, API blocked, nothing sent)

Goal: every plan tile green. Result: 1 of 12 sections green (Date). Reached by driving the screens; none of these were forced.

| Tile | End state | Why it is not green |
|------|-----------|---------------------|
| Date | GREEN | 6 PM confirmed. |
| Venue | grey, 3 of 4 | "Booked" needs a Hiring room category that does not exist (#71). Not completable. |
| Hiring | grey, 4 of 5 | Last step "They have the details" needs a real text or email send. Not done. |
| Food | grey, 3 of 4 | Dietary needs cannot be completed (#82). |
| Money | amber | Over budget from estimate-as-spend (#76, #77). |
| Space & helpers | grey | All 5 rows Set but the tile stays grey. |
| Guests | not finished | Invite send, replies, count need real sends. |
| Seats, Checklist, Calls, Calendar, Risks, Make it yours | not driven | Ran out of walk time after the dead ends above. |

NOT checked: real send, RSVP, travel flow, post-event state, More tiles. Environment: local Vite build, API pointed at a dead port, date 12/16/2026, iPhone 17 and iPad Pro 13-inch (M5), iOS 26.3.

## iPad pass 2: remaining tiles (#85 onward)

| # | sev | area | finding | shots |
|---|-----|------|---------|-------|
| 85 | S2 | Seats | "No one to seat yet" until a guest replies yes. Cannot complete without a real invite and RSVP. The "Set the tables" step (4 tables, our estimate) is a blue step that leads to a floor plan with nothing to do. | ipad/91-92 |
| 86 | S1 | Checklist | 2 of 19 checked. Open tasks are real-world acts (send the invitation, tell the near neighbors, confirm your caterer and send the final headcount, test the countdown on the wifi). House-party and caterer flavored for a restaurant room. "Send the invitation" is dated Dec 10, already 6 days past on Dec 16. Not ticked: would falsely record things that did not happen. | ipad/93-94 |
| 87 | S1 | Calls | Headline "2 open" and the body "Every call is made." contradict each other. A nav pill also offers "Note food allergies on the plan" after dietary counts were entered (see #82). | ipad/95-96 |
| 88 | S2 | Risks | "Plan for this" and "I've covered this" both rotate to the next card; the count stays "13 open" every time. Nothing resolves, so the tile cannot turn green. Allergies risk stays open after dietary counts (#82). Risks are caterer and house flavored ("If a caterer is serving", "countdown source fails", "noise complaint"). | ipad/97-100 |
| 89 | S2 | Make it yours | The full form (opened from the hashtag step) shows Who is it for, Why this matters, and The one moment EMPTY after I saved those answers in the guided flow. Saved values are not shown back in the full form. | ipad/102-108 |
| 90 | OK | Make it yours | GREEN. 4 of 4 done (who, why, moment, hashtag #NewYearsEveParty2026). The only section that completed end to end besides Date. Toast says "Make it yours is done." with Undo. | ipad/109 |
| 91 | S2 | Design | USER NOTE: "those look like reskins". Seats, Checklist, Calls, Risks, Food, Money, and Make it yours all use one shell: kicker, large count or headline, one blue CTA, then a "Start to finish - N of M done" list. Different words, same screen. A host cannot tell a decision (Calls), a to-do (Checklist), a risk (Risks), and a form (Make it yours) apart by shape. Check against UX_04 zone hierarchy before ruling. | ipad/87,91,93,95,97,101 |

Status after pass 2: 2 of 12 sections green (Date, Make it yours). Seats, Checklist, Calls, and Risks are blocked by outward acts or by controls that never resolve. Calendar was driven earlier; see the iPad calendar notes above. Still not checked: real send, RSVP, travel flow, post-event state.

| 92 | S2 | Make it yours | USER NOTE: "make it yours looked like reskin". The guided flow (ipad/102,104,105,106) is the Calls/Checklist stepper again: big "N to answer", "Start to finish - N of 4 done" row, one question card, "Skip for now". Only the input type differs. The hashtag step breaks out to a separate full-screen form (ipad/107-108) with a different layout, so one section has two designs, and the full form loses the saved answers (#89). The section meant to feel personal reads as the most generic one. | ipad/96,102-108 |

CORRECTION to #91 and #92 (user, 13:34): "reskin" means the built screens do not have parity with the canvas artifact for the neumorphism design. It does NOT mean the shared Start-to-finish shell. Make it yours (#92) was the example. The shared-shell observation stands as a separate S3 note, but the reskin finding is design parity: built UI vs the neumorphism canvas artifact. NOT yet compared side by side; the artifact was not opened this session, so no specific deltas are recorded. Left as a logged finding per user.

## Parity vs canvas artifact (Dark Neumorphic, slug f9ee3104-00ca-4e05-a30e-e396f94d512f, v1797408597-139c)

Method: read project/Calls.dc.html from the artifact and compared to the built iPad Calls screen (ipad/95-96). 433 own files exist; 9 BX-* section boards (after, calls, checklist, guests, hiring, risks, seats, space, venue) plus Calls, Risks, Guests, Calendar, CalMonth, CalWeek. NO file is named for Make it yours, Food, or Money; file CONTENTS were not searched, so absence of a Make it yours board is unproven.

| # | sev | area | finding |
|---|-----|------|---------|
| 93 | S2 | Calls parity | Artifact: 28px/800 headline "3 calls open." + one sentence; "Open now" RAISED card holding the question, its option buttons, and ONE pulsing blue "Make the call" CTA; then an INSET "Also open" list (hollow dot rows with chevrons) and an INSET "Settled" list (green dot rows). Built: "2 open" hero, settled calls as RAISED chips across the top, an empty "Every call is made" card, and the two open calls never listed. The artifact's open-vs-settled hierarchy (raised = act, inset = reference) is inverted: settled items are raised, open items are absent. Root of #87. |
| 94 | S3 | Calls parity | Artifact uses back chevron + title bar and a 4-item bottom nav (phone). Built iPad uses a sidebar; not a defect, but the artifact has no iPad board, so iPad has no parity reference at all. |
| 95 | S2 | Make it yours | No artifact board located by filename. Built version is the generic stepper (#92). Needs a design board before parity can be judged. |

## The Day and After (iPad, Dec 16, event Dec 31)

| # | sev | area | finding | shots |
|---|-----|------|---------|-------|
| 96 | S1 | The Day | The whole 14-moment agenda is a home party, not a restaurant private room. 3:00 PM "the bar built; water station out", 4:30 PM "countdown source tested on the actual screen and wifi", 8:00 PM "pour crew recruited and briefed; midnight wave moved from refrigerator to oven-ready", 9:20 PM "couch guests claimed", 10:30 PM "food away, bottles out, flutes soaking". Nothing for arriving at the restaurant, final headcount or deposit, the host table, or settling the check and tip. Same root as the intake drop in #54. | ipad/110-113 |
| 97 | S1 | The Day | Day starts at 3:00 PM with "You run this" for a party whose guests arrive at 6:00 PM, in a room the restaurant sets. The host is told to prep a bar they do not have. | ipad/110,112 |
| 98 | S2 | The Day | "Before guests arrive" is 0 of 8, all home tasks (countdown source, midnight station staged, every guest has a way home, both food waves). "Start to finish" 0 of 5. | ipad/113 |
| 99 | S3 | The Day | Walk it: dial label "10p" and "9p" overlap the ring dots at the left edge on step 1 (ipad/110); step 2 relabels the arc. Reads fine, but the 4p/5p ticks crowd the title. "Menu" hamburger and "Reminders in your calendar" sit below with no hierarchy. Did NOT tap "Reminders in your calendar" (would write to the real calendar). | ipad/110-111 |
| 100 | S2 | After | Pre-event After shows one collapsed row, "The money", under "How it'll land." The intro promises "how many came, the thank-yous and gifts, a recap for guests, and one lesson" but none of those sections render. Column is about 490 px wide on a 1300 px iPad with the right two-thirds empty. | ipad/114 |
| 101 | S1 | After/Money | Expanded money shows Food $650 of $650 est., Drinks $399 of $399 est., Supplies $72 of $72 est.: every line "spent" is the estimate, a product of ticking Bought (#76). Expected total $1,121 against $900. No room fee, minimum, deposit, service charge, or tip line (see S1 restaurant entry). | ipad/115 |
| 102 | S3 | After | Footer hint "Up/Down move, Enter opens, / find, Esc goes back" is shown on a touch iPad with no keyboard attached. | ipad/114 |

Parity read (After): artifact project/After.dc.html is the POST-event board: kicker "Afterward - <event>", 36px/700 "How it landed.", a raised thank-you card (Text it pulsing, Email it, Mark thanked, Skip), then an inset list (Expected total, Recorded spent, "Preview - how it'll wrap up"). Built pre-event After is what the artifact's "Preview" row would open, so this is NOT a like-for-like comparison; the artifact has After boards AF0-AF6 that were not read. Visible deltas: artifact has a small kicker above the title, built puts the event name as a 2nd large title above "How it'll land."; artifact money rows are INSET with icons, built rows are raised with no icons.

## All-green pass (iPad), 2026-12-16

Header progress: 2 of 12 -> 4 of 12 (Date, Money, Checklist, Make it yours green).

103. Money goes green only by re-picking the budget on the Next step screen ("Covers your plan $1,200" then "Plan with $1,200"). Money itself has no inline budget edit (see #77). Path is discoverable only by accident. Money tile: amber -> green after the change. Screenshots ipad/119-125.
104. Checklist: 19 of 19 can be checked off with one repeated button; each says "Nothing was sent from here" (honest). The tile goes green and the app auto-advances to Calls. But green here means "the host tapped Check it off 19 times", not "anything happened" (e.g. "Send the invitation" is checked while the invite was never sent). Green status is self-reported, not verified. ipad/134-140.
105. Checklist copy says "twenty guests" for a 25-guest party (task "Recruit two pourers for 11:40").
106. Checklist after-party tasks assume a house (recycling bin, sweep confetti "before they get walked through the whole house"). Another face of S1 (restaurant private room not modeled).
107. Guests screen on iPad: the question headline is ~56px bold in a ~350px column, wrapping to 3-4 lines, with the right two-thirds of the screen empty ("Names you add show here, one at a time"). Layout does not use the iPad width. ipad/126-131.
108. Guests: answering the 4 questions (headcount, no plus-ones, adults only, reply-by Dec 21) moves the section from 0 of 5 to 2 of 5. The remaining three steps (Your invite, Replies, The count) need an actual send and real replies, so Guests cannot go green without an outward act. Not attempted by design.
109. Hiring flipped from grey to amber "Needs you" after the checklist finished, with no message saying why (checklist items about the food drop closed while the booking step is still open).

### All-green pass, continued (iPad)

CORRECTION to #88: Risks does go down. "I've covered this" (and "Plan for this" / "Add it to my checklist") each retire one risk; 13 -> 0 took 13 taps. My earlier "never decreases" was wrong (I likely hit a button that did not resolve). Risks goes green at "None open". ipad/141-154.
110. Risks card height changes with every risk (1-6 lines of body copy), so the primary button moves ~120px between cards. Tapping the same spot twice in a row retires nothing about half the time. A host working fast will double-miss. Same shape as the Checklist button.
111. Risks still lists "Kids at a family party melting down long before their countdown" after the host answered "Adults only" on Guests. A risk the host's own answer already rules out.
112. Risks assume a house: "Cleanup falls on you", "noise complaint... the neighbors", "Ice... keep one cooler just for ice", "Setup runs late... guests walk into an unfinished room". None fit a restaurant private room (S1).
113. Calls (#87 confirmed and explained): the body says "Every call is made" while the header says "2 open". The two open calls are the LAST two chips in a horizontal scroll strip, off-screen to the right, with no marker. Tapping one chip swaps the body to the two-column view; settling one drops back to "Every call is made" even with 1 still open. First paint lies, and it lies again after each settle. Calls goes green only after chasing the last chip off-screen. ipad/155-162.
114. Calls: "What runs the countdown - a broadcast, or your own clock?" defaults to "A live broadcast on the TV". A private room at a restaurant may have no TV; no option for "the restaurant's staff" or "none".
115. Hiring: Hire/DIY per role is a local toggle. Choosing DIY on two roles takes "Booked" and "Who you need" green ("3 of 3 covered"), but the section stays at 3 of 4 because "They have the details" needs a real text/email to the vendor (Hold to text them / Messages). Hiring cannot go green without an outward send. Not attempted by design. ipad/163-169.
116. Hiring detail panel for "Rideshare / car service staging" lists paperwork "Delivery window", "Pickup window" and "Final inventory list" (due Dec 17) with "Mark proof on file". Inventory lists and delivery windows do not belong to a car service. Template bleed from the caterer vendor type.
117. Hiring says "Booked: 1 of 2" then "1 of 1 booked" after DIY; the denominator quietly changes because DIY'd roles leave the count. Fine, but the header "2 of 3 covered" / "3 of 3 covered" appears before the section's own step count agrees.
118. Food > Dietary needs (#82 resolved): the counters (gluten-free, vegetarian, pescatarian) never complete the step. The step completes only with "That's everyone - noted", a small secondary button at the bottom of a scrolled sheet, below the allergies list, "+3 more", "+ Other" and the helper copy. Food then turned green and the app jumped to the Hiring send step. ipad/172-175.
119. Food estimate ($615-$1,620, "$25-$65 a head") is "National average - add your state for local prices". For a restaurant private room the cost model is a per-head menu + room minimum, not a shopping list of "Sides 1 of 1 est. $650 so far" (S1).

### Parity vs canvas artifact: Space, seats & helpers (user: "that's a reskin too")
Compared the built sheet (ipad/176-182) against BX-space-D.dc.html in "NGW Event Planner - Dark Neumorphic".
120. NO PARITY. Artifact = two raised cards side by side. Left: "7 seats" 38px hero, one-line context, ONE "What to bring" raised row with an accent dot, "Who's helping - 2" as an inset avatar well (48px raised initial circles, green confirmed dots, "+ Add" circle), then "Borrowed - 0 of 2 back" raised rows with "Mark returned". Right: "Who's helping" hero count, a raised list (initials, name, job, Confirmed / Not confirmed), ONE pulsing primary CTA ("Confirm Rae"), then "Add a helper" and "Draft helper messages" rows. Build = one long flat sheet: "The place - 5 of 5 set" five settled rows, Indoors/Outside/Both pills, Destination event, a Seating stepper, a "What to bring" table with inline number fields and Amazon/Walmart/Target buttons, and a bare "Who / What they've got" form. Missing: avatar well, Borrowed list, Draft helper messages, the pulsing CTA, the raised/inset hierarchy (everything is flat text on one plane), and the two-card composition. The artifact's "What to bring" is one row that opens a screen; the build inlines three accordions in a scroll.
121. "Overnight bedding" and "countdown room screen" are in What to bring for a restaurant room (S1), and the artifact's own sample copy ("A buffet needs a seat for each guest", pop-up canopies) shows the board was designed for a cookout, so even the reference is not restaurant-aware.

### All-green pass, final (iPad), 2026-12-16 -- result 9 of 12 sections done
Green: Date, Food, Money, Space & helpers, Seats, Checklist, Calls, Risks, Make it yours.
Not green: Venue (3 of 4), Guests (2 of 5), Hiring (3 of 4, amber). Calendar has no status and is not counted (12 sections = 9 + those 3).
122. Space & helpers goes green only after: three "you have" counts typed (30 / 1 / 2), one helper added, "Confirm Test Helper One" tapped (marks Confirmed locally, no message, the helper has no contact), and the Tables stepper touched (+ once: "4 tables - our estimate" becomes "5 tables - your number"). Estimate-vs-chosen is a hidden gate: the host must tap + to accept the number the app already shows.
123. Seats turned green as a side effect of the Tables stepper, with zero guest RSVPs. This contradicts #85 ("No one to seat yet" until a guest replies yes). Seats = "done" on a table count, not on seating anyone.
124. Adding a helper put "Welcome table" on the Checklist and un-greened it (19 of 19 -> 19 of 20). Correct behavior, but nothing says so; the host sees a tile go grey after finishing Space. Re-checking it off turned it green again.
125. Label grammar bug after counting: "Have the a screen everyone can see from the countdown room" (double article). The rewrite prepends "Have the" to a label that already starts with "a".
126. Quantity-of-glasses need is 30 for 25 guests (headcount + buffer) but the label says "to the full headcount".
127. "Confirm Test Helper One" marks the helper Confirmed with no message and no reply, so the green dot means "the host pressed a button", not "the helper said yes". Same shape as #104 and #115.
128. Venue cannot reach green for a restaurant room. "Is it booked?" -> "Book the venue" opens People you're hiring, whose only entry is the rideshare vendor "Unnamed". No venue / private-room role is offered under "Other roles this kind of event usually needs" (food drop, morning-after cleaning). Confirms #71. Nothing was added.
129. People you're hiring header says "1 hired - Everyone's locked in - confirms, times, and paperwork all set" while the card shows an amber "Final inventory list due tomorrow". Self-contradicting on one screen.
130. Calendar timeline carries caterer paperwork for a restaurant room and a rideshare vendor ("Vendor: Damage / loss policy", "Final inventory list", "Delivery window" Dec 24) and a Dec 27 step about "who takes the couch ... the bedding count" (house assumption, S1). Calendar is read-only; no way to complete anything, no status dot.
131. Layout: the Checklist screen and the "Is it booked?" screen use the two-card composition that matches the artifact; the Space sheet does not (see #120). So parity is uneven across sections built in the same pass.
NOT DONE on purpose (would transmit or need a real reply): Guests invite send + replies + final count; Hiring "They have the details"; Venue booking; "Reminders in your calendar"; "Hold to text them"; "Send the invite".

### LIVE pass (deployed preview, signed in), 2026-12-16 -- guest invite round trip
Recipient: f8stopped+demo@gmail.com only. New plan "New Year's Eve Party" (25, Dec 31) created from one typed sentence. Existing account plans were not touched. Screenshots ipad/208-239.
VERIFIED WORKING: create from text -> guest added with email -> invite confirm sheet -> "Emailed 1 guest" -> email delivered to the Gmail inbox (subject "You're invited - New Year's Eve Party", from events@noguessworksystems.com) -> RSVP link opens guest page -> "Yes, I'm in" -> "You're in" -> host Guests shows 1 coming after reload.
132. Host does not update live: after the guest replied Yes, host Guests still read "0 coming / 1 no reply" until the tab was reloaded. Hosts watching for replies see stale counts.
133. The email and the guest page both show "Where: 110 King St, Alexandria, VA" -- the venue NAME ("Harbor Grill Birch Room") is dropped. The host typed the name; the invite says only the street. For a restaurant room, guests get no name to look for.
134. The host's real email (todd@toddwillisphoto.com) is the visible host identity on the email ("via No Guesswork"), the signature, and the guest page ("Hosted by ..."). No display name was asked for. Privacy/UX: a first-time host exposes their address to every guest.
135. "Saved as typed - we couldn't find the ZIP" appears for a full street address with city and state; the address was accepted but the message reads like an error.
136. The Guests "Post an update" card says "No guest has asked for email yet, so nobody is emailed" while the invite had just been emailed to the one guest (before the send). Copy contradicts the page's own state.
137. Creation flow: four one-at-a-time Guests questions (names / plus-ones / kids / reply-by) each shift the layout under the next tap (notice banner appears then collapses); three taps missed. Same class as #110.
138. Reply-by default is Dec 24 ("That's Christmas Eve. Keep it, or pick another date.") for a Dec 31 party 15 days out -- the suggestion is honest but 7 days before a NYE event is early for a 25-person room.
139. Account scope: sign-in sits in Settings only where Supabase is configured; the local build hides it by design (explained to user). The "Demo" tools bar was armed on the signed-in account.
NOT DONE: Hiring "send the details" to a vendor (needs a vendor with the alias email; pass note: more than one vendor send needs the $39 pass -- not purchased), Venue booking, Reminders-in-calendar subscription.

### LIVE pass -- Hiring send (deployed preview), 2026-12-16. Screenshots ipad/240-254.
Vendor added: "Demo Rideshare" (rideshare role), contact f8stopped+demo@gmail.com. Only ONE vendor. No $39 pass touched.
140. "Send <vendor> the details" is NOT an in-app send. It builds a message + vendor link and offers Email / Share / Copy / Mark it sent. The Email button is a mailto: handoff; the card itself says "Nothing is sent from here." The vendor email field is never used to deliver anything. So the host's real send happens in their own mail app, and no receive-check in the app's inbox is possible.
141. FALSE RECORD: tapping "Email Demo Rideshare" on a device with no mail handler (the simulator) shows Safari "address is invalid", yet the app immediately logs "Noted -- you reached out to Demo Rideshare" and the card flips to a reached-out state. Nothing was sent. Same class as #127 (a local mark presented as an event).
142. The message text reads "Hi Demo Rideshare, it's todd@toddwillisphoto.com. I'm hosting..." -- the host's email stands in for their name (same root as #134).
143. The vendor page (?vendor=...) opens at /hostv2-next/ and works: details, day-of contact, "All good -- I'm confirmed" / "Something's off". Tapping confirm opens "Confirm your details" (on-site name, phone, note) whose final button is "Send to todd@toddwillisphoto.com". Vendor-side reply goes to the host's real email, which is outside the authorized alias, so it was NOT sent.
144. Hiring still reads "1 of 3 covered / No status yet" after the reach-out mark; the Rideshare vendor still carries the COI / delivery-window / pickup-window paperwork for a ride-share staging role (restates #128/#129).
NOT DONE: vendor confirmation (would mail the host's real address), so Hiring did not go green. Venue booking, calendar subscription untouched.

### LIVE pass -- vendor confirm (user authorized the send to the host's own address), 2026-12-16. Screenshots ipad/255-257.
Vendor page: "All good -- I'm confirmed" -> "Confirm your details" -> "Send to todd@toddwillisphoto.com" -> "You're confirmed -- thanks." (no contact details typed).
145. After the host tab reloaded, Hiring did not go green: the tile is amber and Next step now reads "Ask Demo Rideshare for proof of insurance." (a rideshare role asked for a COI, restates #128/#144). The vendor's confirmation did not clear the paperwork gate.
146. The confirmation landed in the host plan only after a manual reload (same stale-until-reload as #132).
147. Next step also shows "1 confirmed guest still needs a seat -- 0 of 1 confirmed guests are seated": the guest RSVP from the earlier round trip flows into Seats correctly (contrast #123).
NOT VERIFIED: that the vendor's confirmation email reached todd@toddwillisphoto.com (the Gmail connector reads f8stopped@gmail.com only).

### LIVE pass -- clearing gates after the vendor round trip, 2026-12-16. Screenshots ipad/258-260.
148. Picking "Not needed for this vendor -- skip it" on the COI ask clears the gate and the Hiring tile goes plain (works). The calendar still lists Demo Rideshare's remaining paperwork (damage/loss policy, inventory list, delivery window, pickup window), so the skip clears one item, not the vendor's template.
149. "Plan with $1,000" sets the budget (Money tile plain) and advances to the food call (works).
150. WRONG CTA: choosing "A caterer handles it" re-opens Hiring (tile amber again) with the hero "Book your late-night food drop (the midnight wave, outsourced)" and the button "Book Demo Rideshare". The only vendor on the plan is the rideshare one, so the app offers to book the ride-share vendor for a FOOD role. Same root as #128 (the one vendor is reused for any role).
151. The same hero says "Spending is $20 over your budget" right after the host accepted $1,000, with no figure shown for what pushed it over.
152. Choosing the food path creates a new Hiring gate the host just cleared; Hiring cannot stay green while the food role has no vendor, and the only way to close it is to add a second vendor, which the app says needs the $39 pass. Hiring therefore cannot go green on the free plan for this event.
STOPPED: did not tap "Book Demo Rideshare" (would attach the wrong vendor).

### LIVE pass -- all-green attempt, deployed preview, 2026-12-16. Screenshots ipad/261-303.
CORRECTION to #152: Hiring CAN go green on the free plan. Path: vendor card status "Locked in" (a local mark; not "Deposit paid"), COI "Not needed -- skip it", food-drop and cleaning set to DIY. Result: "Every step is done", 4 of 4, header 2 of 12 sections done (Date, Hiring). No second vendor, no $39 pass.
153. After the vendor confirmed through the details link (card shows "They confirmed the details -- confirmed, Answered Dec 16"), the vendor card still reads "isn't booked yet / No status yet". The confirmation does not move the status; the host must set "Locked in" by hand.
154. Venue stays 3 of 4. The Booked step says "Booking is in the people you're hiring", and "Book the venue" opens People you're hiring, whose only offerable roles are late-night food drop and morning-after cleaning. A restaurant room has no way to be marked booked on the free plan (confirms #128).
155. Guests stays 3 of 5. "The count" reads "After Dec 24" (time-gated on the reply-by date), and "Replies" shows "1 of 1 replied" but is not ticked while 24 of 25 are unlisted. Cannot go green without time passing or listing all 25 guests.
156. Who's helping: typed "Demo Helper", saved row reads "Demo Guest" ("Not confirmed"), while the toast says "Demo Helper has it". The helper's name was swapped for the existing guest's name.
157. Space sheet works end to end: Indoors drops Rain backup; Parking/Vendor setup/Venue contact/Venue rules save inline ("Saved" lines do not echo the typed text); the three "What to bring" counts go "covered" on Return. Text fields need the label tapped first to take focus (same as #110 area).
158. The Space sheet's helper group still says "Who's helping 0 / No one's helping yet" in the first column until the sheet is reopened.
STATE at stop: Date + Hiring green; Venue 3/4, Guests 3/5, Space & helpers all items set (tile not yet green), Money/Food/Seats/Checklist/Calls/Risks/Make it yours open. After/Day-of not reached.

### LIVE pass -- Money, 2026-12-16 (ipad/304-331)
159. Money "Find a way back under": tapping an option only marks it and prints "Picked: -$55 - still $25 over". It is a what-if tally; the header still reads $20/$80 over and nothing is applied. The real change happens only after "Open the list". Reads like a confirm step that is not there.
160. Setting a vendor's "Agreed to pay" ($60, unpaid, no payment made) raised the plan from $20 to $80 over budget. Correct, but it re-opened a gate I had just cleared with no warning at save time.
161. The shopping list's one-at-a-time sheet: "Low end - $108" is the downsize; the bottom "Skip" removes the whole line. After Low end the header already said "Inside your budget, $935", yet the sheet kept Skip as the big left button and my next tap hit it, dropping the evening bar for a 25-person NYE party ($108 off, $827). Undo toast lasted about 2 seconds. Easy to wipe the bar by accident.
162. "Flutes skipped - $8 off" although 30 flutes are listed as in hand; skipping and "have it" are the same outcome for cost but different on the list.
163. Header chip says "Inside your budget" with an amber dot (should read green by the colour doctrine).

### LIVE pass -- Food menu, Seats, Calls (ipad/333-355)
164. Food "Make the 3 menu calls" opens a caterer questionnaire for a restaurant PRIVATE ROOM: courses, servers, service timeline, final headcount date, deposit or minimum, food needs sent, tasting, leftovers. It keeps adding questions one at a time as each is answered (3 -> 8). A host cannot see how many are coming.
165. The deposit answer offers "Deposit paid" next to "Deposit due" with no payment having been made. Picked "Deposit due"; "Deposit paid" is a one-tap false record.
166. After the last answer the app says "that was the last call. The menu is fully priced." but "Bought: 0 of 7" and "Dietary needs: not noted yet" stay open. Bought needs real purchases; not faked.
167. Seats went green end to end (Tables 4 estimate, seated 1 of 1) and the app auto-routed to the Checklist with "Who sits where is done. Undo". Good. But 4 tables x 8 seats for 25 guests with 1 guest confirmed is an unexplained estimate.
168. Calls: header reads "2 open" while the body says "Every call is made." and the chip row is all green.
169. Checklist 2 of 20 has the first item "Up next Thu, Dec 10 - due now" although today is Dec 16 (6 days overdue) and "Send the invitation..." is shown green dated Dec 10. The plan dates are computed from the event date backwards, not from creation.
170. Money: "What's spent - Nothing yet" is the last step and needs a logged payment. Cannot be cleared without a real payment, so Money stays open by design.

### LIVE pass -- Risks, The Day, After (ipad/357-365), 2026-12-16
171. Food dietary: "That's everyone -- noted" cleared it in one tap (3 of 4). Last step "Bought 0 of 7" needs real purchases, left open.
172. Risks: 13 open (2 safety, 4 plan now, 7 watch). The safety risk "A guest who toasted drives home after midnight" -> "Plan for this" opens "Getting around": "This is a local event - nobody's coordinating travel..." with NO action. The top safety risk of a NYE party dead-ends. (Same family as #112.)
173. The Day (14 moments, 3:00 PM start, dial + Walk it/Full agenda) renders and is navigable with the plan as built.
174. After, 15 days before the event, shows only "How it'll land" and the money line ("$65 left in your $1,000 budget, expected"). Thank-yous, recap, headcount are not reachable until the date passes; the "walk the calendar" probe is the only way to see them without waiting.
FINAL STATE: 3 of 12 sections done (Date, Hiring, Seats). Blocked by design: Venue 3/4 (no way to mark a restaurant room booked, #154), Guests 3/5 (count after Dec 24, #155), Food 3/4 (Bought needs real purchases), Money (spend needs a real payment, #170). Open by volume/time: Checklist 2/20, Risks 13 open, Space & helpers (not re-checked after the helper), Make it yours, Calendar.

### LIVE pass -- finish-the-rest (ipad/366-382), 2026-12-16
175. Space & helpers: helper "Confirm Demo Guest" works (Not confirmed -> Confirmed) and the panel reads "All covered", but the tile dot stays gray. Header shows "Who's helping 1". Tile status disagrees with the panel (same family as #154/#155).
176. Make it yours: four one-tap questions answered in the panel. Tile went GREEN and header went 3 -> 4 of 12 sections done. Works. Full-form view still shows "Who is it for?" empty after saving it in the panel (stale read), and the first hashtag suggestion is built from the host's first name (privacy-leaning default).
177. Checklist is 3 of 20 (Dec 21 neighbors item next). All remaining items are dated real-world tasks; none can honestly be checked off today.
178. Risks "Plan for this": the food-temperature risk routes to Food > Shop the list (a real action, but it needs real purchases); the drive-home risk dead-ends (#172). "I've covered this" is a self-attestation with no evidence, left untapped on all 13.
FINAL: 4 of 12 sections done (Date, Hiring, Seats, + Make it yours counted in header). Remaining gates are real-world, not app defects: payment, purchases, Dec 24 count, no venue-booked role.

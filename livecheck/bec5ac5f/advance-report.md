# Owner 12/6: "Inside section to next not working" (#502). Live v2026.12.06.8 (bec5ac5f), checked 12:05–12:40 PM EST
Read-only, signed out, every non-GET aborted, 0 app sends, 0 page errors. Thanksgiving nudge fixture (made-up, @example.com).
Scripts: livecheck/advance-sweep.cjs (generic), advance-finish.cjs (per-section finishes), meaning-hashtag.cjs (the reproduction).

## Reproduced: a section turns Done but the app does not move (DONE-NO-MOVE)
**Make it yours, finished by its hashtag.** With who, why and the moment answered, the hashtag is the last open step ("3 of 4").
- The host taps "An event hashtag", which opens the "Make it yours" **sheet**, then taps "Use #GrandmasThanksgivingHosting".
- At both 1194 and 390, the row turns **done** and the hashtag is saved. The only toast is "#… is on your invite now. Undo".
- There is **no "✓ Make it yours is done."** and **no move**. After the sheet's Done, the app is back on the Make it yours page.
- Screenshots: meaning-hashtag/1…4-*.png.
- This matches the gate "not (inSheet && !settles)": the step that settles the section is done inside a sheet, and that sheet doesn't count as settling.
- Owner-facing: the hashtag is *always* Make it yours' last step once the three questions are answered. So a host who answers in order and adds the hashtag last never moves on.

## Works (Done → "✓ X is done. Undo" → moves)
| Section | Finishing action | 1194 | 390 |
|---|---|---|---|
| Calls to make | "Go with wine with dinner, sparkling cider for everyone" (the page action) | → What could go wrong ✓ | → What could go wrong ✓ |
| Your checklist | Draft my checklist, then **Check it off** ×25 (on 1194 inside the step's side sheet; on 390 the page action) | → Calls to make ✓ | → Calls to make ✓ |
| Make it yours | the three questions answered on the page (b502 A3, earlier) | → Venue ✓ | → Venue ✓ |

## Not finished by the sweep (each needs multi-step or sheet work; no verdict)
- **Venue**: "A private home" was accepted ("3 of 4"). The last items, Parking & access and Rain backup, are checked in the **Space, seats & helpers** sheet that "Check the space" opens. That sheet is another section's, so the Venue page can't see the settle, which is the same risk as the hashtag. Not completed here.
- **Guests & invite**: a series of questions ("Can guests bring someone?" …), then replies and a nudge, which needs sending. Not completed.
- **Food** ("Open the food plan" → sheet), **Your money** ("Log a payment" → sheet), **People you’re hiring** ("Add who you’re hiring"), **Space** (sheet), **Who sits where** ("Open seating" → sheet): all finish inside sheets. Not completed. These are the next to test for the same no-move.
- **What could go wrong**: "Plan for this" jumps to Your checklist without a done line (navigation, not the advance).
- Sections without a done state (Calendar, Messages, Split the costs, Share with family, Co-hosts, Ask, Pass, Settings, Feeling stuck?): not applicable.

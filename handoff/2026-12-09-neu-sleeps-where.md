## 2026-12-09 · neu-sleeps-where · Who sleeps where lands on the rooms

- Owner screenshot 10:57 PM ("doesn't go to correct place"): "Plan who sleeps where" sent focus=rooms, but the room plan lived only in On the books, and a focus may not invent a stage, so a trip not yet booked landed on the town search.
- LodgingCockpit renders the room plan (RoomsFirst) above the current stage when focus=rooms; with a count and no names it says the rooms need names and gives the way back. routeUpNext passes the row's focus to the cockpit.
- Open: the hero read "18 days late" on a plan created today 17 days out (the playbook lead is 35 days); taskLead's reachability policy should have forgiven it. Not yet traced.
- Test: `hostv2/test/whoSleepsWhereLandsOnTheRooms.test.mjs`.

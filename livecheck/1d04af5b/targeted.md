# 1d04af5b (live 15:16 EST): reach fix (#368) and step alerts (#353) — both PASS

- **"Add how to reach them" (#368), guests-e2e in hostv2 and hostv4 at 390 and 1194:**
  - It opens the first silent guest with the cursor in Phone.
  - 0 page errors in all 4 cases. On bbf8c94b it threw "reading 'id'".
- **"Add to my calendar" .ics (#353), calics-353, hostv2 at 390 and 1194:** a plan 30 days out with steps on 8 days.
  - Every step alert is TRIGGER:PT9H, i.e. 9:00 AM on its all-day date.
  - A day with 1 or 2 steps gets one alert per step (12/26: 2 steps, 2 alerts).
  - A day with 3 or more rings once, with the count: "3 things due today for …" (12/19), "4 …" (12/28), "7 …" (12/29).
  - The finished step has no alert and isn't in the file.
  - The Calendar says: "Each step rings at 9:00 AM on its day in Apple Calendar; Google Calendar keeps the dates but not the alerts."
  - 0 page errors.
- **Not checked signed out:**
  - the subscribed feed (calendar_feed.py), which needs a saved calendarCode;
  - the Monday "This week" email.
  - Both are in the signed-in batch.
- **b65a1e3e:** that pass stopped after 19 probes, all matching bbf8c94b. 1d04af5b replaced it, so the full pass moves to 1d04af5b.

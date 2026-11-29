# #353 pre-merge (37c06e4e, carries #351): 9:00 AM alerts and the Monday "This week" note — PASS (signed-out surface)

- **section:Calendar, hostv2:** pressing every control at 390/1194/1440, dark and light: 0 errors, 0 writes, no floor problems.
- **Workflow:** 0 questions; 7/6 controls at 390/1194; condensed. It's a view, not a question flow.
- **hostv4:** there's no Calendar plan row there, the same as on #358. I'm checking it against live 11ef7c2b.
- **The only UI change** is two sentences in CalendarSheet:
  - each step alerts at 9:00 AM in Apple Calendar, and Google keeps the dates but not the alerts;
  - turning off "Remove Alerts" on a subscribed calendar.
  - My section log doesn't capture that text. The PR's own e2e (theCalendarSaysWhereAlertsRing) covers it.
- **Not covered:**
  - the backend parts (the Monday "This week" email, and VALARM in the feed). They need the server and a signed-in host.
  - the .ics file content. A later probe could download the file and look for VALARM at 09:00.

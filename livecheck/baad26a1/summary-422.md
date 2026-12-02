# v2026.12.02.10 / baad26a1 (#422, The Day page, behind ?parts=new): quiet, smoke-checked

Checked 10:56–11:02 AM EST on https://events.noguessworksystems.com. Signed out, non-GET aborted. Probe: `livecheck/day-422.cjs`.

- **Version line:** "Version 2026.12.02.10 (baad26a)" at 390 and 1194.
- **What's New unchanged:** .9's three entries are on top ("Change what you paid right on the row", "What you've spent, counted from your shopping list", "What could go wrong now covers what your party involves", 9:46 AM EST). 47 entries, no new one.
- **The Day without the flag (8/8 runs, no page errors):** as before. The bundled "Dinner T-1, vendors" sample and a made-up plan with four timed rows of its own both show the old Day: weather, reminders, and the spine "Setup · 14 beats to go". There's no "Start to finish" path and no "Before guests arrive" row.
- **The Day with `?parts=new`:** the Day page and path show.
  - Made-up plan, own timed rows: "Start to finish · Before guests arrive 0 of 6 · Setup 5 to go · Doors 2 to go · The event 6 to go". The spine now reads the host's own rows as Setup · Doors · The event, as the PR says (before the fix they all fell into "The event").
  - Sample: "Start to finish", "Before guests arrive", and the start-time question "Is 6:00 PM right? …" (spec Q2), because its start time is still ours to propose.
- **Not checked:** the live-day (now-card) states and "More for today". Those need the event's own day.

# 777d3339 · v2026.12.08.7 · behind the flag (?neu=1, #540) — 11:27 PM EST 12/8
Signed out, read-only, 0 sends, 0 page errors. Script: livecheck/neu-flag.cjs (fake plan, vendor balance overdue).
- Flag OFF (390 and 1194): the hero is the normal "Mark as paid" tap button; 0 neu-* nodes, no lights strip. Nothing changed.
- Flag ON (390 and 1194): hero button becomes a hold ("Mark as paid", hint "Hold to mark paid · let go to cancel"); 17 neu-* nodes.
  - Hold ~0.6 s: fill 0.51-0.54, label "Keep holding". Let go: fill back to 0, label back to "Mark as paid", button still there, 0 writes (cancel works).
  - Lights strip "Your plan 4/7": 7 lights (4 done, 2 open, 1 late in red). The red light is the part the top ribbon marks as current.
  - No horizontal scroll.
- Not done on purpose: a full 1.2 s hold (it would run the paid write), Enter/Space hold, tapping the strip, reduced motion, light theme.
- Seed note: the balance hero needs payDueDate on the vendor, a venue, and a total budget; earlier seeds landed on other heroes.

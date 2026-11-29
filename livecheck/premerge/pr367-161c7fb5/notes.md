# #367 pre-merge (161c7fb5): step-by-step part pages behind ?parts=new — PASS with one finding (behind the flag)

## Default (no flag): unchanged
- **Set:** full, with run.cjs using `EXTRA_QS=&guests=old`. run.cjs: 0 failing steps.
- **Compared with live 1d04af5b,** every probe matches once the local server's Sentry and 401 read lines are dropped. That includes guest-sheet, header, import-flow, replies, batch, invite (both apps), signedout, v2kit and the kit probes.
- sheets-esc is still at its 13-BAD baseline.
- **Regression probes:**
  - calics: ok at 390 and 1194.
  - palette-361: all 12 hostv2 cases ok.
  - e2e reach: hostv2 and hostv4 at 390 and 1194 focus Phone, with 0 page errors.
  - The guestPath.js changes in #367 don't change the default Guests path.

## ?parts=new and ?parts=new&shell=new (parts-367, hostv2, 390 and 1194, a made-up plan 30 days out)
- **Food, Venue and Money** each open as a part page, through doors, the rail, the shell tab and the shell sidebar.
  - 0 page errors, no sideways scroll, no unnamed controls.
  - Back leaves the page.
- **Venue** opens on one question, "Where is it?". **Money** opens on one question, "How much do you want to spend?". That's the one-question pattern.
- **FINDING (Food): the lit step and the button disagree.**
  - The path lights **Bought** ("0 of 26 bought"), while The menu ("2 to decide") and Dietary needs are "later".
  - The bottom button reads **"Plan food"** and opens the plan-food sheet.
  - **Cause:** partPath takes `ctx.engine`, the plan's next action "Plan food" (gx_catering), and lights the step that action maps to. Here that is "bought". The food part's own action for 'bought' would be "Shop the list".
  - So a host sees "Bought" lit and is asked to plan food, before the menu is even decided.
  - **Suggested fix:** map gx_catering to 'approach' or 'menu' rather than 'bought'. Or don't let the engine override when its step comes after an open earlier step.
  - Screenshot: FINDING-food-lit-bought-button-plan-food.jpg

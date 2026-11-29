# Live check bbf8c94b (#358 calendar stack, #365, #366) vs 978f097c — 2026-11-29, EST

hostv2 + hostv4, 390x844 / 834x1194 / 1024x1366 / 1194x834 / 1440x900. Signed out, every write aborted.

**Timing note:** the first 17 probes ran on bbf8c94b. The run hit the 30-minute default time limit and was resumed. b65a1e3e (#361 only) went live at 14:32 EST, so the last probes ran on b65a1e3e: calendar, e2e, swipe360, What's new and palette.

## Regressions
- **#365 "Add how to reach them" throws on live** (guests-e2e, hostv2, 390 and 1194).
  - Steps: "I already sent it another way" → mark one Coming → press the button.
  - Result: pageerror "Cannot read properties of undefined (reading 'id')". No guest opens, and Phone doesn't get the cursor.
  - The fix is ready: branch v2-reach-fix at 5dc92c4a, pre-checked PASS (livecheck/premerge/v2-reach-fix-5dc92c4a). It merges after #361.

## Expected changes
- **Calendar (#358):** "+ Add a date" now opens a sheet (sheets 1/7, was 0/6). In that sheet, Save is off until it's filled in.
  - One more control in the Calendar workflow (9/8, was 8/7). Still not a one-question flow.
- **What's new (#366):** the newest entry is "Check things off on your calendar" (28 entries). No clipping.
  - It's marked BAD only because no expected headline was set for this run; that's not a site problem.
- **Food rename (#361, already on b65a1e3e by the time palette ran):**
  - hostv2 at 390 and 1194: every name is "Food, drinks & supplies".
  - The palette ranks it first for spread, shopping, supplies, rentals and food, and opens it.
  - The palette's 12 BAD lines are all hostv4, which this probe doesn't cover (no Ctrl+K palette and no Food row), the same as before.
- **e2e:** the hostv2 1194 Guests pane has 2 more controls. The new reach step is recorded.

## No change
- run.cjs: 0 failing steps.
- These all match 978f097c: hostv4, the kit probes, swipe, batch, reach-289, tags, replies, v2kit, signedout, import, header, list2, floors, keys, invite (both apps), couples, lock, sections, pane, rulings, old Guests and leavekit.
- sheets-esc is still at its 13-BAD baseline.

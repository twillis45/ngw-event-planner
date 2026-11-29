# #361 pre-merge (81f2eca8): "Food, drinks & supplies" — PASS (and a #365 bug found on main)

## #361 itself: PASS
- **Names match** (palette-361, hostv2 at 390 and 1194). Every food door says "Food, drinks & supplies": the rail, the section doors and the palette row. The opened sheet's title matches too.
- **Palette search:** spread, shopping, supplies, rentals and food all rank it first. Pressing it opens the section.
- **run.cjs** (`EXTRA_QS=&guests=old`, new name in DOOR_NAME): 0 failing steps.
- **section:Food:** no errors on any press.
- **Workflow:** unchanged at 0 questions and 21/20 controls. Food is still not a one-question flow.
- **Old names in source:** none outside comments, CSS and .md (`_oldnames.txt` is empty).
- **hostv4 isn't covered,** the same as before: it has no Food plan row, and Ctrl+K doesn't open the palette there.

## BUG (from main / #365, live in bbf8c94b): "Add how to reach them" throws
- **Steps:**
  1. 3 names with no email or phone.
  2. "I already sent it another way".
  3. Mark one guest Coming.
  4. Replies shows "Add how to reach them". Press it.
- **Result:** pageerror "Cannot read properties of undefined (reading 'id')". Nothing opens; see guests-e2e/390x844-hostv2-reach-landed.jpg.
- **Cause:**
  - guestPath.js:106-107 counts noReach with the shared-invite fallback.
  - GuestsPage.jsx:580 opens `nudgeRecipients(ev).unreachable[0]`, which is empty when nobody had their own invite.

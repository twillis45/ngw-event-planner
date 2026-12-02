# #442 batch 6 live check: v2026.12.02.11 / 61157f4e

Live at 1:08 PM EST, Dec 2 (meta ngw-build 61157f4e, built 18:06 UTC). Checked 1:15–1:55 PM EST. Signed out, with made-up `E2E_TEST_` plans. Every non-GET request was aborted, and share, clipboard and window.open were stubbed. Ticking a list row and pressing "Record it" changed only the plan in local storage; nothing was sent. Probe: `livecheck/batch-442.cjs`.

**Version line:** "Version 2026.12.02.11 (61157f4) · What's new". **What's New:** the three .11 entries come first ("Starting a new plan reads more clearly", "Your shopping list says what's bought", "The Day follows your own times"). Nothing was clipped at 390 or 1194 (`whatsnew.log`; its BAD flag is only the probe's old default headline).

**Result: 43/43** at 390, 1194, 1440 and 1920.

| Check | Where | Result |
|---|---|---|
| Create: "What I heard" as rows | No flag and `?shell=new`, 4 sizes | 8/8. Labels are Occasion · Guests · Dates · Who it's for · Town · Budget · Travel · Staying over. They read Birthday, Jun 20 – Jun 24, and Budget "Add". The box is a textarea that shows the whole sentence. On a phone, "Put my plan together" spans the column and stays on screen (bottom 670/844 default, 690/844 new shell). From 1440, the panel and the button sit to the right of the box. |
| Create: unreadable sentence / past date (390) | Both shells | "Which occasion is it?" shows with no button. A past date turns the button off, with "That's 639 days ago — pick a future date." right above it. |
| Shopping list footer and bought row | `?parts=new&shell=new`, 390/1194/1440 | 3/3. The footer reads "nothing bought yet" before anything is ticked and "$36 bought (est.) · $400 still to buy" after one tick. The row reads "est. $36" in the muted colour, plus "bought". The words "in the cart" are gone. |
| "essential" tag | Same | Supplies (10 lines): none. Drinks: Soft drinks, Juice, Bottled water and Ice are tagged; Beer / wine is not. Food: 2 of 4 lines. This follows the commit's rule ("stays where it tells a group's lines apart"). It is wider than "only Soft drinks / Juice". |
| The Day spine, own timed rows | No flag, `?parts=new`, `?shell=new`, both: 4 sizes each | 16/16. The phases are setup · doors · program ("Setup 4 beats to go"), shown without the flag. |
| After | `?parts=new` (both shells) | 8/8. It shows "How it landed.", one button "Write the thank-yous" on screen, money as rows, no other lit `.cta`, and steps thanks:now, recap/turnout/lesson:later. |
| After, no flag | Default and `?shell=new` | 8/8. The old stage (thank-you log) shows, with no part page. "Record it" on an empty count gives "Add a count." and nothing is recorded. |

No page errors, and no requests apart from Sentry and Cloudflare.

## Notes (not failures)
- **"essential" on a one-line group.** Dessert has one line (Cake or cupcakes), and it still wears "essential". The rule only drops the tag when a group has 2+ lines that are all essential. A tag on a group's only line tells nothing apart either, so the owner may want it gone. This is a question, not a regression.
- **Spine, After and Record it ran on .11.** The pre-deploy baseline (`baad26a1/batch442-base-straddled.log`) straddled the deploy. Only the first three Create runs (390/1194/1440, default shell) hit .10, and they failed as expected: an `<input>`, no rows and "New event" above. Everything after about 1:09 PM ran on .11.

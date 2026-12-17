## Couples trip: does Meals & groceries work? (walk read from the screen, 12/16/2026)

Builder record, branch `neu-playbooks-r1`. Every cell below was read from captured text and screenshots of this branch's build (desktop project, dark theme, 390 and 1440), through `hostv2/e2e/couplesFoodWalk.spec.mjs` and `couplesFoodMoney.spec.mjs` (record-only specs; the captures were read, then deleted). A Couples Trip, 2 travelers, 4 days. Stay set by the one stay record (`stayType`). Nothing was looked up; no vendor names, prices, or phones are shown anywhere.

**Short answer.** Yes for the four stays that have a stay table row (hotel, all-inclusive, rental, cruise) plus family: the page now follows the stay (kitchen or no kitchen, meals included or not). It is not yet a good couples page: three small copy gaps (group words, "at the house" on a hotel, sourcing row on a hotel), and the money sheet says the same thing for every stay.

### The words the host taps (390 and 1440 identical)

| Where | Exact words | Pass/gap |
|---|---|---|
| Rail tile / door | "Meals & groceries" | Pass: says meals and groceries |
| Part title | "Meals & groceries" | Pass |
| Meal plans sheet | "Your days", then "How do the other meals work?" | Pass |

### Stay x step

| Stay | What the Food page asks first | Shopping list / grocery | "How do the other meals work?" offers | Dinners out / reservations | Budget sheet | Pass/gap |
|---|---|---|---|---|---|---|
| Hotel | Hero "Eaten out"; "Start to finish" 0 of 2; key "Make the 3 menu calls" | None: "No shopping list here: no kitchen on this trip, so meals are eaten out." | Two plans: "Everyone's on their own", "A group dinner each night" (sub: "Lunch on your own · breakfast at the house when there's a kitchen") | The stay's own calls include "dinners out" and a food budget (3 calls) | "Food across the trip $0", "Meals on the trip, 8 meals, not planned yet, plan them" | Pass on logic. Gaps: "How it's sourced: Grocery, one-stop" row still shows (hotel has no kitchen); "group dinner" and "at the house" are not couples words |
| All-inclusive | Hero "Meals included"; "Start to finish" 0 of 2; key "Make the 3 menu calls" | None: "No shopping list here: the stay serves the meals."; no sourcing row | None: "Meals are included. The all-inclusive resort serves the meals, so there is no meal plan to build. What is left is on the Food page." | "Any dinners out to reserve?" among the 3 calls | Same card as every stay: "Meals on the trip, plan them" | Pass on page and plans. Gap: budget card offers "plan them" for meals that are included |
| Rental or Airbnb | Hero "$0" (nothing priced yet); "Start to finish" 0 of 3; key "Make the 3 menu calls" | Yes: "How it's sourced: Grocery, one-stop" and "The shopping list: Nothing to buy yet" | Three plans, including "We cook together at the house" (needs the rental's kitchen) | Not asked (kitchen stays ask who cooks) | Same $0 card | Pass for a rental. Gap: "group dinner" and "Nobody plans a group meal" read as a group trip |
| Cruise | Hero "Meals included"; 0 of 2; key "Make the 3 menu calls" | None, same line as all-inclusive | None: "The cruise serves the meals..." | Same reservation call | Same | Pass on page and plans; same budget gap |
| With family or friends | Hero "$0"; 0 of 3; key "Make the 3 menu calls" | Yes (a kitchen is assumed) | Three plans incl. "We cook together at the house" | Hosting call ("How will you thank the people hosting you?") | Same | Pass on logic. Gap: "at the house" fits; "group dinner" does not |
| Not told | Hero "$0"; 0 of 3 | Yes, as before (an untold kitchen keeps its food money) | All three plans | "Where you stay decides whether the food plan is a grocery run or a set of reservations." | Same | Pass (negative control: unchanged from today) |

Selected stay: the stay card is an option list, the chosen row pressed in and raised siblings, at 390 and 1440 in dark and light (spec `playbooksR1Keys.spec.mjs`, 8 variants). The card's intro line prints the table's label ("A hotel or room block", "A house we rent") while the list says the couples wording ("A hotel or resort", "A rental we book"): two names for one pick on one card (gap a).

### Leaked words on this part (known tripCopyLeak)

On the Food page itself and on "Your days", none of "vendors", "caterer", "your event", or "the party" appeared for any stay at either width. The only hits were "Guests" and "hosts" in the rail (Guests part, Co-hosts door), which are other doors, not this part. Within this part the wrong-audience words are "group dinner" / "group meal" (every stay that offers the plans) and "at the house" (hotel). The failing `tripCopyLeak` specs (Couples 1440 and 390) leak "your vendors" in the calendar, risks, and help parts, not here.

Not read on screen: the wording of the three menu calls themselves (the dinners-out, hosting, and budget calls above are named from the stay table, which the page's "3 menu calls" count matches; I did not open the calls in this walk).

### Gaps, ranked

1. (a code, small) The hotel keeps the "How it's sourced: Grocery, one-stop" row. The all-inclusive and cruise stays hide it via the stay table's `hideSourcing`; a hotel with `kitchen:false` should too.
2. (a code) The budget sheet's "Food across the trip $0 / Meals on the trip, plan them" card ignores the stay: all-inclusive and cruise should say the meals are included, hotel should not offer to plan groceries. Not touched: the money graph is off limits for this round.
3. (a code, copy) "A group dinner each night", "Nobody plans a group meal", and "breakfast at the house" are written for a group; a couples trip should read "dinner out each night". One label source: `tripMeals` MEAL_PLANS, voiced per type in `tripCopy`.
4. (a code, small) The stay card's intro line and its option list print two names for the same stay on a Couples Trip.
5. (b owner) Restaurant picks: the app asks "any dinners out to reserve?" but does not list or hold reservations, and does not look up restaurants (rulings: no outside lookup). Confirm that a typed list of dinners is the wanted ceiling.
6. (b owner) A cruise or all-inclusive couple gets three calls but no per-person food budget; the budget stays the host's own typed number.

None of these were fixed here.

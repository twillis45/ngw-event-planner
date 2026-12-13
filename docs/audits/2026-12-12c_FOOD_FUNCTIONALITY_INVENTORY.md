# Food functionality inventory (2026-12-12c)

Written before the food parity rebuild (branch `neu-food-parity`, off `origin/neu-trips` 2f78ce6e6) so that nothing a host does with food today is lost in it. One row per capability. Lines are `hostv2/src/HostShellV2.jsx` unless a file is named, read at commit abc6bd26e (they drift; search the symbol). "Test" names the spec or unit test that fails if the capability breaks; **NONE** means no test names it. "Touched" says whether the rebuild's rows (SH9, W15, W3 and any later row) change code on that capability's path. Photo-receipt reading (RP*, SH6, W13, RC1 to RC4) lives only on `origin/main` (PR #580) and is not inventoried here.

How it was built: every food-related spec under `hostv2/e2e`, every unit test under `hostv2/test` and `src/lib/__tests__` that names food, and the code. It is a reading, not a proof of completeness: a capability found only in code is listed with test NONE.

## Shopping list

| id | What it does | Where | Test | Touched |
|---|---|---|---|---|
| F01 | The list by category plates (main, side, drinks, dessert, supplies), bought lines last | 27878 (?neu=1), `src/lib/shoppingCategories` | theListHasCategories.test.mjs; theStoreHeaderAndTheCart (category plates) | no |
| F02 | Tick a line bought from its own big target, without opening it | 10077 `toggleGot`, 26992 | theShoppingRowOpensInPlace (the check is its own target) | no |
| F03 | Bought count and pinned total agree on hero, list row and footer; a supply moves the count | 9479 `shopTally` | pinnedTotalCountsWhatItPrices; theStoreHeaderAndTheCart | no |
| F04 | Swipe right buys (Undo), swipe left skips or removes; mouse drag never swipes | 27157, `src/rowSwipe.js` | theStoreRunIsSwipedAndDone | no |
| F05 | Skip a line out of the total; tap its row to bring it back | 27307, 26988 | theShoppingRowOpensInPlace (Skip is last; skipped row restores) | no |
| F06 | Remove a line she added | 27311 | theStoreRunIsSwipedAndDone (Remove deletes her own) | no |
| F07 | "+ Add an item you're bringing or buying", with who brings it picked from the guest list, optional cost | 28100, 18228 | bringersComeFromTheGuestList (Add an item); theStoreHeaderAndTheCart (cost optional) | no |
| F08 | Change an amount (stepper, or type a number in the ?neu=1 sheet) and the list re-prices | 27295 `setQty`, ?neu=1 sheet amount line | theStoreHeaderAndTheCart (amount is one line; without ?neu=1 the stepper) | W15 adds a meter under the amount line |
| F09 | An amount moved off the aim shows "Back to N" (?neu=1) or "aim ~N / reset" (old) and one tap restores it | 27296 `resetQty`; 27502, ?neu=1 amount line | **NONE** (characterization test `characterizeFoodParity.spec.mjs`, F09) | W15 (same sheet region) |
| F10 | Type what she paid: saves on Enter or pause, keeps cents, ArrowDown to the next line | `paidEl` 27377 | thePaidPriceSavesAndMovesOn; aTypedPriceKeepsItsCents | no |
| F11 | Two prices for one item ask which to keep | `conflictEl` 27359 | twoPricesAskWhichToKeep; characterizeFoodParity F11 (?neu=1 pick saves and clears) | SH8 (two raised keys, "Counting now" line); same pick, same patch |
| F12 | Low end, High end, Back to the estimate | `setEnd` 27061 | theStoreHeaderAndTheCart (Low end and High end carry the range) | no |
| F13 | Buy it at: store tray with a range per store, repricing the line | `pickStore` 27302 | theStoreHeaderAndTheCart (a protein line shows each store's range) | no |
| F14 | "Where this number came from": sources, checked date, confidence | ?neu=1 sheet, `src/lib/priceSourceView` | theStoreHeaderAndTheCart; neuFoodParity SH10 (cards, sources, footnote) | SH10 (two inset cards, Sources list, no-source line; same facts) |
| F15 | Or buy instead: pick a swap, the line re-prices at its own or this line's price; one tap goes back | `swapChips` 27437; ?neu=1 `[data-swaps]` | theStoreHeaderAndTheCart (a swap says why); swap apply and back: **NONE** (characterization test, F15) | **SH9** |
| F16 | Find it on Instacart: the app's own per-item search, new tab or same tab on Apple touch | 10134 `openInstacart`, `src/lib/instacart.js` | theStoreHeaderAndTheCart; instacartStepsTheList | no |
| F17 | The list-level Instacart stepper: first item, then Next, a sticky notice, "The list" has it too | 10216 to 10344 | instacartStepsTheList | no |
| F18 | Whole list as one Instacart cart (needs the key; honest fallback without it) | `instacartCart`, `instacartConfigured`, 10349 | instacartStepsTheList (fallback only); cart with a key: **NONE** | no |
| F19 | Copy the shopping list, Print (by store in ?neu=1), Share; the export is the list on screen | 18028 `copyList`, 23147 `shoppingRunText` | shoppingTakeaway; theStoreHeaderAndTheCart (Print by store) | no |
| F20 | A store run: pick a store, "I'm at X", Done at the store marks the rest and offers the next store | `src/lib/shoppingStoreRun.js` | theShoppingRowOpensInPlace; theStoreRunIsSwipedAndDone; theStoreHeaderAndTheCart | no |
| F21 | Receipt after Done: draft kept, refuses a total below what she typed, Money lists it, Edit and Delete with Undo | `src/ReceiptSheet.jsx` | aReceiptIsKept; aReceiptOpensInThePane | no |
| F22 | Friends split costs from receipts; a guest's dish is not split | `src/lib/*split*` | friendsSplitTheCosts | no |
| F23 | A store's own price, looked up by her and typed per unit | 27788 | aStoresOwnPriceIsLookedUpByHer.test.mjs | no |
| F24 | Shelf price layers: nearby store, what it priced, store total leads only in the same unit | `shelfRow` 27330, `productRow` 27349 | threeLayersOfPrice; whatItActuallyPriced; aStoreTotalLeadsOnlyInTheSameUnit | no |
| F25 | Diet tags in plain English on the list; a flagged line is one quiet line in the sheet | `src/lib/dietTags*` | dietTagsSpeakPlainly.test; aShoppingRowSaysItsTagsInWords.test; theDietaryTagKeepsItsColumn | no |
| F26 | The estimate in the part page: "Sized to a typical guess until you have a count", How we got this | PartsKitV2.jsx 80 | everyPartSaysWhy; thePlanPartsReadAsEnglish | no |

## Who is bringing what

| id | What it does | Where | Test | Touched |
|---|---|---|---|---|
| F30 | Name who brings a dish from guests who have not declined, or someone off the list; Escape leaves it as it was | 9226 to 9307 | bringersComeFromTheGuestList; theShoppingRowOpensInPlace (typed name gets a lit Save) | no |
| F31 | "I'll make it myself" and "Not serving it", with "Hand it back" | 9295, 9305 | oneRecordForWhoBrings | no |
| F32 | One record: a name on Bringing shows on Shop, Plan and the guest row; a brought dish is not bought or skipped | `foodOwner` | oneRecordForWhoBrings; friendsBringTheSides | no |
| F33 | Bringing section absent when nothing is brought; counts "N of M spoken for" | 26508 | oneFoodPageNoTabs; theBarIsOnEveryFoodTab; characterizeFoodParity F33 (bring step opens Bringing, phone) | W6 (dish tokens at the bring step; each opens the same Bringing editor) |

## The menu, the bar and the part page

| id | What it does | Where | Test | Touched |
|---|---|---|---|---|
| F40 | The approach question ("How is the food happening?") with our pick lit, and "Go with <pick>" | PartsKitV2.jsx 63 to 75, `src/lib/partPaths.js` `goWithLabel` | eachPartHasItsPage; theCallButtonReadsAsASentence.test.js; theFoodAskSaysItOnce | no |
| F41 | Open menu calls: one is the lit step ("Make the N menu calls"), opens the choices sheet; the hero rolls to the next question | PartsKitV2 `goMap`, `partPaths.js` 77; `a.choices` | theMenuHeroRollsToTheNextQuestion; decideTheMenuBeforeTheShop; oneFoodPageNoTabs (a menu question open) | W3 (also past 600px; tiles, one key takes every pick) |
| F42 | Settling a call writes `foodChoices` and its source; Undo brings the ask back | `settleChoicePatch` (`src/lib/choiceProvenance.js`) | anUndoBringsTheAskBack.test; oneUndoAndAnHonestQuiet | W3 |
| F43 | The bar counts what is bought, shows "Choices set", and is the one exit from a drill-in | `PartPage` | theBarIsOnEveryFoodTab; nothingRestsUnderTheBottomBar; nothingShowsAroundAPinnedBar | no |
| F44 | Sourcing tier row ("How it's sourced"): grocery by default, butcher when picked | PartsKitV2 `sourcingEl` | foodDefaultsToTheGroceryStore | no |
| F45 | No kitchen: no list, no invented restaurant number, the span said once | `noKitchen` 9451 | noKitchenNoShoppingList | F8 (neu card replaces the one-line note; withholding unchanged) |
| F46 | A finished food part says what that means and hands over | `partDone.js` `foodDoneCopy` | aPartHandsOver.test.mjs | no |
| F47 | Dietary needs recorded on the food page; meal types ask how many; two restrictions at once; a mis-tap is correctable | `a.diet` | dietaryHoldsTwo; theDietaryAnswerAsksHowMany; characterizeFoodParity F47 (new need keeps the diet step open) | C24 (reopen card above the page), W4 (step sentence); no change to what reopens the step |
| F48 | Food spend: Your money's Food row, trim mode, budget reads local prices | `trimMode`, 4041 | trimModeBringsTheListInside; theBudgetPartReadsTheLocalPrices; everyFoodDoorAsksTheRule | no |
| F49 | The wide food page (tablet, desktop): question plate, step card, list well, Bringing | PartsKitV2 `wideAfter` | moneyAndFoodOnABigScreen; foodAndGuestsAsTheirBoards; theDepthLookMoneyFoodBigScreens.test | W3, W4, W6, W9 (step sentence in the step card; Bringing marked as the tokens) |
| F50 | Portion meter: the amount against the plan's aim, with one sentence (new, W15) | `src/lib/portionMeter.js` | thePortionMeterIsEnough.test.mjs; neuFoodParity.spec.mjs W15 | W15 (amber fill when it may run short; aim named; "for 14 (planned for 12 ...)"; a line with no aim says so) |
| F51 | "What's in the estimate" toggles and holds the meal counts the guests gave (and, new, the six biggest lines) | HostShellV2 `estOpen` | characterizeFoodParity F51 (passes on origin/neu-trips); neuFoodParity F4 | F4 (adds the biggest lines; the toggle and the Meals line are unchanged) |
| F52 | On the phone the step's one lit key is `data-part-action` (the docked key) | `PartPage` action, PartsKitV2 `plate` | eachPartHasItsPage; decideTheMenuBeforeTheShop; theMenuHeroRollsToTheNextQuestion; neuFoodParity plate tests | W4, W6, W9 (the key moves into the Next-step plate and keeps `data-part-action`; the docked key is off for those steps) |
| F53 | "Price you found, per unit": a price per lb is counted x the pounds, in whole dollars; a non-number changes nothing | HostShellV2 `[data-store-found]` | priceYouFoundPerPound.spec.mjs (first two tests pass on origin/neu-trips) | Price-found fix 12/12 (field keeps the typed price, "Counting $63 ($4.50 a lb × 14)" readout, "Your price · $63" in the keys row, why a non-number did nothing; the Back to the estimate key fits) |

## Not covered, and why

- **Offline behavior of food edits.** Food edits go through `patchEvent` and the shared offline queue (`src/offline/`); no food-specific offline test exists (F-OFFLINE: **NONE**). The rebuild does not touch the queue, and no characterization test was written, because the offline harness is not food-specific.
- **Instacart cart with a real key** (F18): the live path needs a key and network; only the honest fallback is tested.
- **The kit's list import** (theKitImportsAList), the day-of list (theListShowsBeforeTheDoorsOpen) and backup restore counts (restoreCountsTellTheTruth) are food-adjacent and covered, and not touched.

# Calls part page: redesign mocks (12/17/2026)

MOCKS ONLY. Nothing here is in the app. Each PNG is the real app (built from `neu-preview` 5857a6add, `?neu=1`, made-up
"Todd's Winter Cookout" plan) with the Calls page's content replaced by static markup that uses the app's own classes,
`--neu-*` tokens and fonts. The mock spec is throwaway and is not committed. Every shot asserts `<html data-theme>` and reads
the page background (dark 0.014 luminance, light 0.812) so the light theme is proven applied.

File names: `calls-<option>-<width>-<theme>.png`. `-full.png` is the whole 390 page (the viewport grown to the page's height).

| option | what it is |
|---|---|
| `current` | the page today: two plates, chip row, Up next, Start to finish, Then, in order |
| `a` | **A, the ledger**: one list, one row per call (full name, one-line status). The call in front of you opens in place on a phone, and beside the list from 760 wide. Tap an answer to settle, as today. |
| `b` | **B, one call, then the rest**: the page asks one call, large, our pick chosen, one lit key "Go with our pick". "Also open" lists the next three (full names). The rest sit behind "See every other call". From 1280 the list stands beside the call (UX_13). |

Widths: 390x844, 820x1180, 1440x900, each dark and light (6 shots per option, 18 in all), plus 6 `-full` shots of the 390 page.
`measurements.json` holds every number below, per shot.

## What both options do differently from today

- Every call's full name is wrapped, never cut (today: 7 of 7 names are cut with an ellipsis, in a row that also scrolls sideways at 390 and 820).
- Each call's own status is said once, in its row (today a call says "Was due N days ago" twice, in the card's top line and its foot).
- The count lives only in Start to finish (today "7 open", "6 more" and "7 to settle" are three statements of the same count at 1440). The plates' "7 open" and "6 more" figures are gone; the page's own title is the headline.
- The lead call comes first: the engine's lead, then the board's order. Today the lit chip is second and "Up next" is the first.
- "Start to finish" and "Then, in order" are kept exactly as the app draws them (the 12/17 ruling), only moved.
- Rows are keys with a status light (amber = past its easy window, grey = open, green = settled, in tokens only). The one selected row (A, wide) wears the one-selected recipe (`neu-selected.css`). No eyebrow bars anywhere else.

## Measured (script, not by eye)

| | current | A | B |
|---|---|---|---|
| call names cut off by an ellipsis | 7 | 0 | 0 |
| sideways-scrolling strip inside the page (390, 820) | 1 | 0 | 0 |
| page scrolls sideways | no | no | no |
| shortest tap target, height (px) | 44 | 52 | 46 |
| text under 12px | none | none | none |
| lowest text contrast, dark / light (against the page ground) | 6.19 / 5.89 | 6.19 / 5.89 | 6.19 / 5.89 |
| lit keys on screen | 2 to 3 | 1 | 1 |
| bottom edge of the first action at 390 (fold = 844) | 559 | 369 | 526 |
| bottom edge of the first action at 1440 (fold = 900) | 670 | 310 | 491 |
| count statements on the page (390) | 7 open, 7 to settle, 2 of 9 | 7 to settle, 2 of 9 | 7 to settle, 2 of 9 |
| "Was due" said twice for one call | yes, every card | no | no |

Contrast was measured against the nearest opaque background, so text on a key's gradient face is measured against the page
ground, not the face; the lowest value is a token (muted ink), the same in every option.

## Recommendation: B

1. UX_12 section 1: one screen, one thing, one action. B is a single question with one lit key; A is a list plus a card plus a pick, three things to read before acting.
2. It matches Next step (UX_13: the question with a panel beside it from 1280, the panel stacking under it below), so the host meets the same shape on every page.
3. The first action is above the fold at every width (526 of 844 at 390), and the "do this next" key names what happens.
4. B's "Also open" rows are A's rows, so choosing B does not lose A's fix for the cut-off names; A's master-detail can still be used at 1440 only if the owner wants all seven calls on screen at once.

A is better when a host wants to scan and jump between calls (all seven visible at 1440 with no tap). It keeps today's tap-an-answer-to-settle.

## Owner decisions this needs

- B changes the interaction: pick an answer, then "Go with our pick" (UX_12 section 6: a choice is a row with a radio, the lit key says what happens). Today, one tap on an answer settles it. A keeps today's tap.
- The made-up board shows "Settled 2 of 9" in Start to finish but no settled call (the call rows are 7 and none is settled), so no settled rows are drawn here. Unclear what the 2 are (food steps?). Not decided here.
- "Was due 11 days ago" (the call) and "18 days late" (the engine's step in Then, in order) are two lateness numbers about the same grill call. Both are real data and both are kept; they may confuse.
- The rest key's label has no count ("See every other call") so the count stays in one place; the owner may prefer a number on it.

## Option C: "Best of both" (12/17/2026)

Owner after seeing A and B: "Best of both". `calls-c-<width>-<theme>.png` (6 shots), `calls-c-390-<theme>-full.png`, and two extra 390 dark
shots that show the interaction: `calls-c-390-dark-picked.png` (tapped a different answer) and `calls-c-390-dark-swapped.png` (tapped the third
row). Numbers are in `measurements-c.json` (the page layout is unchanged on current `neu-preview`: no Calls file differs from 5857a6add).

What C is: B's question on top (large, our pick chosen, one lit key "Go with our pick"), then A's list of every open call with full names and
one status line each. No hidden rest and no "See every other call". The current call's row wears the one-selected recipe and stays in its place
when you tap another row (the card above swaps; the order does not move). Two-step settling as in B: tapping a different answer only chooses it,
the key then reads "Go with this one"; nothing settles until the key. From 1280 the list stands beside the question (360 wide), Then, in order
under the question, Start to finish under the list (as B). Under 1280 everything stacks. Start to finish and Then, in order are the app's own.

| | current | A | B | **C** |
|---|---|---|---|---|
| call names cut off by an ellipsis | 7 | 0 | 0 | **0** |
| sideways-scrolling strip inside the page | 1 | 0 | 0 | **0** |
| page scrolls sideways (390, 820, 1440) | no | no | no | **no** |
| shortest tap target, height (px) | 44 | 52 | 46 | **52** |
| text under 12px | none | none | none | **none (smallest 12)** |
| lowest contrast dark / light | 6.19 / 5.89 | 6.19 / 5.89 | 6.19 / 5.89 | **6.19 / 5.89** |
| lit keys on screen (see note) | 2 to 3 | 1 | 2 | **1** |
| first action's bottom edge at 390 (fold 844) | 559 | 369 | 526 | **500** |
| first action's bottom edge at 1440 (fold 900) | 670 | 310 | 491 | **465** |
| count statements (390) | 7 open, 7 to settle, 2 of 9 | 7 to settle, 2 of 9 | 7 to settle, 2 of 9 | **7 to settle, 2 of 9 (plus "0 of 2 done", the app's own)** |
| "Was due" lines | 2 per call | 1 per call | 1 per call | **1 per call (6 lines for 6 calls, 0 outside a row)** |

Note on lit keys: the earlier table counted `.neu-key.is-lit` only. B's "Go with our pick" is a `.neu-af-cta`, which that count missed, so B
really shows 2 lit things (the preselected answer and the key). Recounted the same way as C (visible `.is-lit` keys plus the lit CTA): A 1, B 2,
C 1. C gets to one because the preselected answer wears the one-selected recipe (pressed in, 3px bar) instead of the lit ring; only "Go" is lit.
Contrast is measured against the nearest opaque ground, as before. The theme is asserted on `<html data-theme>` and the body ground (dark 0.014,
light 0.812 luminance) in every shot. Tap test (390 dark, measured): tapping "Host grills" chose it, key read "Go with this one", still 1 lit key,
7 rows, same card; tapping row 3 swapped the card to "Where do the elders and the babies sit" and kept the order of all 7 rows.

Where C departs from the brief, and why: the card has no status line of its own (B had "Was due 11 days ago", which the focused row would
repeat), so each call's lateness is said once, in its row. The cost: on a phone, the lateness of the call in the card sits just below it, in
its row.

Owner decisions C still needs: (1) the "Go with this one" wording for a non-pick answer (host-centric alternatives: "Go with Host grills" reads
oddly for long answers); (2) whether the card should show lateness itself (then the focused row drops its status); (3) the earlier open items
(the "2 of 9" settled, the two lateness numbers for the grill call).

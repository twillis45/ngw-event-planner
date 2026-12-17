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

# Space sheet: two workflow options (mocks only)

No app code changed. Every PNG is the real built app (`?neu=1`, made-up data, `@example.com`, nothing sent) screenshotted by Playwright. "Current" is the app untouched. The two options are the open sheet's DOM rewritten live with the app's own classes (`panel`, `nsp-hero`, `nsp-group`, `nsp-row`, `nsp-state`, `nsp-mini`, `nsp-stepper`, `neu-key is-lit is-big`) and the app's tokens; a few layout rules (the two-column grid, the selected-row tint, the back key) are mock-only and would need real classes in `space-sheet.css`. The generator is throwaway and not committed. `measurements.json` holds every number below.

Owner direction (12/17): the earlier mock only pruned rows (21 to 8) and stayed one long scroll. This round changes the workflow, not the row count.

## What the host is doing

Decide the room, line up what is needed and who does it, then chase confirmations and returns. Today the sheet is organized by topic (Seating, What to bring, Borrowed, Who's helping) in one scroll, and the chasing items sit at the bottom: the first helper row is 1.75 screens down at 390.

## Option 1, "Next thing, then the rest"

- Hero names the one thing that needs the host now: "Next / 2 to confirm / Jordan Example and Rae Example haven't confirmed." with one lit key, "Confirm helpers".
- Below it, four status rows in workflow order (Seating, What to bring, Who's helping, Borrowed), one line each: name, a one-line sub, a state word, a chevron. The row the hero points at says "Next".
- Each row opens its own focused view. On the phone it is a pushed screen with a back key; the header takes the view's name. At 820 and wider the list sits on the left and the chosen view on the right (default: the hero's area).
- Screens: `opt1-390-*`, `opt1-view-helpers-390-*`, `opt1-view-borrowed-390-*`, `opt1-{820,1024,1440}-*`.

## Option 2, "People and things"

- One "Waiting on" list on top: each unconfirmed helper, each borrowed item not back, and the supplies still needed (one row, "5 supplies still needed"). One key per row does the job where it stands: "They confirmed", "It's back", "See list". "Draft helper messages" (an existing row) closes the list.
- Then a quiet "Set up" area: the seating stepper (result and plus/minus), All supplies, Add a helper, Add something borrowed.
- Rows leave the list as they are done. All done reads "Nobody is waiting on you."
- At 820 and wider, Waiting on is the left column and Set up (seating stepper, the full supplies list, the two "add" rows) is the right column.
- Screens: `opt2-390-*`, `opt2-{820,1024,1440}-*`.

## Measured (script, not by eye). Current vs Option 1 vs Option 2

Rows are `.nsp-row` (Current also counts `.fstat` and borrowed rows, as in the earlier round). Option 1's 390 rows are the main screen; its four focused views have 1, 5, 4 and 3 rows and each fits one screen.

| Measure | Current | Option 1 | Option 2 |
|---|---|---|---|
| 390: rows on the screen | 21 | 4 (views: 1 to 5) | 9 |
| 390: screens of scroll | 3.06 | 1.00 (each view 1.00) | 1.26 |
| 820: rows / screens | 21 / 1.96 | 8 / 0.59 | 13 / 0.88 |
| 1024x768: rows / screens | 21 / 3.03 | 8 / 1.00 | 13 / 1.35 |
| 1440: rows / screens | 21 / 2.56 | 8 / 1.00 | 13 / 1.05 |
| 390: taps to confirm a helper | 1 | 2 | 1 |
| 390: taps to mark a borrowed item back | 1 | 2 | 1 |
| 390: taps to change seating | 1 | 2 | 1 |
| 1440: confirm / back / seating | 1 / 1 / 1 | 1 / 2 / 2 | 1 / 1 / 1 |
| 390: first control for confirm-a-helper | 1.75 screens down | on screen | on screen |
| 390: first control for mark-back | 1.18 screens down | on screen | on screen |
| 390: first control for seating | 0.51 screens down | on screen | on screen |
| Controls under 44px (all runs) | 0 | 0 | 0 |
| Rows under 52px, 390 / wide | 3 / 5 | 0 / 0 | 0 / 0 |
| Smallest text | 13.5px | 13.5px | 13.5px |
| Lowest contrast, dark | 5.33 | 6.19 | 6.19 |
| Lowest contrast, light | 4.99 | 4.99 | 6.28 |
| Sideways scroll | none | none | none |

- Taps were played with real clicks on the real app and on the mocks, and the state change was checked after each (the unconfirmed count, the not-back count, the table count).
- Option 1 costs a tap per job (open the area, then do it), except the 1440 helper job, where the hero's area is already open. It does not save taps. What it saves is the hunt: the first control is always on the first screen.
- Option 2 keeps 1 tap and also brings the first control onto the first screen. Its inline keys, and the seating stepper, are 46px tall (floor 44, ideal 52). Option 1's lit key is 58px.
- Theme proven in every run (`data-theme` plus body background luminance: dark 0.0144, light 0.8122). Zero text under 12px, zero controls under 44px, no sideways scroll, in all 24 runs plus the four Option 1 views at 390.
- Contrast is approximate where backgrounds are gradients.
- Heights at wide widths are limited by the sheet's own scroll box (a dialog at 820), so "screens" there is the sheet's scroll height over the viewport.

## Recommendation

Option 2 as the base, with doubt.

- Chasing is the job after the room is set, and Option 2 puts every chase on one screen with the action on the row: 1 tap, nothing hidden below the fold, 1.26 screens at 390 against 3.06.
- Option 1 follows UX_12 ("one thing per screen") most strictly and is the calmest, but it adds a tap to every job and its "Next" rule is invented (see below). Its focused views also leave empty screens (the borrowed view is three rows).
- The risk in Option 2 is the opposite one: five keys on one screen is not "one thing". I read the one thing as "what you are waiting on", but that is an owner call under UX_12.
- A stronger shape than either, not mocked: Option 2's list with Option 1's hero rule dropped (the count is the hero, no lit key), which is what Option 2 already is. If the owner wants a lit key, it would sit on "Draft helper messages" only when a helper is unconfirmed.

## States I had to invent (everything else is a state the app already knows)

- Option 1's "Next" rule: unconfirmed helpers first, then borrowed not back, then supplies still needed. The app's only "next" today is the place checks, which this sheet no longer shows. The order is mine.
- "Next" as a row state word, "5 needed", "4 tables" and "0 of 2 back" as row state words. The counts are derived from data the app has; the words are new. "0 of 2 back" keeps the earlier round's neutral dot, which the app does not have yet.
- Row subs such as "Plates, coffee mugs and 3 more" and "Runs the welcome table and 1 more" are summaries built from existing rows, not stored text.
- Option 2's key wording "They confirmed", "It's back", "See list", and counting the supplies as one waiting row ("5 open" is 2 + 2 + 1). The app's own wording is "Mark that X confirmed" and "Mark returned"; I shortened for 390.
- The app has no per-person nudge and no borrower contact, so neither option has a per-row nudge. Option 2 uses the existing "Draft helper messages" group row. A per-person or borrower nudge would be new data and new behavior.
- Nothing in the mocks shows a sample drafted message.

## Departures and uncertainties

- UX_13 gives 601 to 1023 one pane at a time. The owner asked for the list beside the focused view at 820, so both options use two columns from 700 wide. At 820 the list column is about 340px, so some subs wrap to two lines ("one line each" holds at 390 and 1440, not at 820). UX_13's 400-wide list was not used; the columns are a 1.2 to 1 ratio.
- Each fact once holds on a phone screen. On tablets the list row and the detail pane both say something about the same area (Option 1: "Who's helping" row and the helpers pane; Option 2: the supplies summary row and the supplies list). That repeat is the cost of list-beside-detail.
- The sheet is only reached from the Space part page's More ("Everything on one page") below 1100 wide; the page behind it already has its own hero ("5 still to get") and rows (visible in the 820 shots). I did not check whether the workflow belongs on that page instead of a sheet. This may be the larger question.
- The lit key: `neu-key is-lit is-big` is styled for the date sheet's scope, so outside it the key has the app's lit shadow (`--neu-lit-hi`) but not the glow and LED. Real code would look more lit than the mock.
- The mock's selected-row tint is `--steel-tint`, a flat fill, no left bar (UX_12 bans the bar). Rows in the light look show the app's own rounded row borders; I did not touch them.
- Mock layout switches by a width check at render time (700px), not a media query; real code would use the app's breakpoints.
- The seating stepper wraps to two lines at 390 in both options ("25 guests · tables of 8 · 4 tables"); this wrap exists in the app today.
- Only the helpers and borrowed views of Option 1 were screenshotted; the other two were measured, not photographed. Option 2's doors (All supplies, Add a helper, Add something borrowed) are shown as rows and open nothing in the mock.
- Unrelated, not fixed: `space-sheet.css` `.nsp-segkey[aria-pressed="true"]` still uses an inset left bar, which UX_12 bans on shapes.

## Owner decisions needed

1. Option 1, Option 2, or Option 2 plus a lit key on the draft row.
2. Is five keys on one screen "one thing" under UX_12 (Option 2), or must each chase be its own screen (Option 1)?
3. If Option 1, confirm the order of "Next": helpers, then borrowed, then supplies.
4. Is the Space sheet the right home, or should this workflow live on the Space part page itself?
5. Two columns at 820 (this mock) against UX_13's one pane under 1024.
6. A neutral "not back" state for borrowed items, and the new state words above.
7. Whether per-person nudges (new data and behavior) are wanted at all.

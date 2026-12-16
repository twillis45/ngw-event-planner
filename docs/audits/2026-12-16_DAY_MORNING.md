# The Day, the morning (canvas TD4): evidence before the rebuild

Builder record, branch `neu-day-morning`, 12/16/2026. Owner ask: "go for the rebuild of the morning screen". Phase 1 is this record; phase 2 is the rebuild and is recorded in `handoff/2026-12-16-neu-day-morning.md`.

## 1. What the board draws (design canvas Xs2NMYKQ9LpKQv4iwF2nUv, read by path, `project/TD4.dc.html` and `project/TD3.dc.html`)

Boards are dark only. TD4 is one 390 x 844 frame ("The Day · morning"); there is no 1440 morning board (TD5-D is the live Day, after the doors).

TD4, top to bottom:

| Piece | What it draws |
|---|---|
| Head | Left: "Today · starts soon" (13px, muted) over the clock "9:12 AM" (38px, weight 800, tabular). Right: "doors 3 PM" (12px, muted) over one 40px round raised key with three dots, `aria-label="More for today"`. |
| Handled chips | Three carved wells (inset), each with a 7px green dome: "Handled: 7 coming, locked", "Handled: Food bought", "Handled: Jordan on the grill". No "planned for N" pill. |
| Weather | ONE raised card (r18): cloud glyph, "Weather at 3 PM", the line "The forecast from your weather source · not drawn here", and a single door "If it rains ›" on the right. No advice paragraph, no checks, no note key in the morning. |
| List | Label "Before guests arrive", then a 10.5px note that the items are sample. NO count ("0 of 9" is not drawn). Rows are 46px, r15. Done = a carved (inset) row, green check, muted text. Open = a raised row, an empty dome dot (7px), ink text. One line each, no second line of gray text. Four rows drawn: two done, two open. |
| The one lit key | "Up first · 10:00 AM", 58px, pulsing blue bar (motion = the lit key only, off under reduced motion), a blue dome dot, pinned to the foot (`margin-top:auto`) above the places bar. |
| Places bar | Next step, Your plan, The Day (pressed in), After. |

What is the ONE lit key at 2:23 AM before doors open: "Up first · <time of the first moment>". Everything else is raised or carved, none lit.

TD3 ("Full agenda") is the preview/walk-it tab: a segmented Walk it | Full agenda control, raised moment rows with a time and a "Surprise?" tag, a carved "Worth a spot on the schedule" well with "Add it". It does not draw the morning; it is the day-before tab and is left alone. TD1 ("Is 3 PM right?") and TD2 ("Walk it") do not define morning rows. TD5-D, TD5-IL and TD5-IP are the live Day after the doors (already built in `NeuVpDay.jsx` and `neuLive`).

Parity scan said "TD4 no mapped code". That is wrong in part: `DayPage.jsx` already has `neuMorning` (comment "THE MORNING (canvas TD4)"), the chips, the up-first key and `.neu-day-*` rules. What is missing is the head and the page as one component.

## 2. What the built screen does today (measured, `e2e/_dayMorningAudit.spec.mjs`, Cookout "Test - Cookout (day of)" seeded, clock 2:23 AM, doors 3 PM, forecast mocked at `/api/weather/onecall` via `page.route`, outdoors, `?elegant=1&neu=1`)

Rendered at 1440x900, 1180x820, 820x1180 and 390x844, dark and light (8 runs). Raw JSON and full-page shots live in `hostv2/review-artifacts/day-morning/` while this record is open.

| Measure | Built today | Board |
|---|---|---|
| Old-page classes inside the morning section | `eyebrow`, `clock`, `pills`, `ev-eyebrow` (+ `eb-menu`, `eb-text`), 10 to 13 distinct non-`neu-` class names; 22 `neu-*` classes on 43 nodes. The list, weather card, chips and lit key are already neu; the HEAD is the old page. | none |
| Clock | `.clock` from `styles.css`: 76px (70.2px at 390), weight 200, `margin:12px 0 30px` | 38px, weight 800 |
| Eyebrow | `.eyebrow` 15px/600, carries the full date | 13px muted, "Today · starts soon" |
| Doors time | not shown | "doors 3 PM" |
| "More for today" | a 132 x 46 key under the lit key | a 40px round key in the head |
| Count | "0 of 9" beside the title; 4 rows drawn plus a "5 more ›" row; the count and the rows come from the same `dayOfList` (one source), but the count is not drawn by the board at all | none |
| Rows | 4 buttons, 49px high, each with a title and a 12px (390: 1 line, clipped with an ellipsis) second line of gray text; dots 9px | 46px, one line, 7px dot |
| Surfaces that state the rain risk | 5: the weather line ("Light rain · 42–48° · 100% rain"), the "If it rains ›" key, the advice paragraph ("Rain slows the drive…"), the wet-coats check, and the "Weather plan" row's detail ("Cover and a rain fallback set before guests arrive…"). They agree in meaning; the row repeats the advice's rain-plan half. | the weather card only |
| Lit keys | 1 ("Up first · 10:00 AM"), at y 853 to 911 at 1440x900: the key starts inside the first screen but is cut by the fold; at 390 it is under the places bar | pinned above the bar |
| Hit targets | smallest visible control 44 (If it rains), rows 48 to 49, key 58: all at or over 44 | 46 |
| Overflow | none at any of the 8 runs (scrollWidth equals clientWidth) | n/a |
| Dots | 7px (now) and 9px (open, done); all `neu-light` with the one `radial-gradient` bead from `neu-dot.css` | 7px |
| Type | clock 76/200 and eyebrow 15/600 are raw `styles.css` sizes; the rest of the neu-day rules write `font-size` in px (47 declarations in `neu-day.css`), not the role tokens (`--neu-ty-*`) | n/a |

## 3. The defects the rebuild closes

1. The head is the old page's (`.eyebrow`, `.clock`, `.pills`), not the board's.
2. The rain risk is stated five times; the board's weather card is the one owner.
3. The "Weather plan" row's second line repeats the advice above it.
4. The rows carry a gray second line the board does not draw; at 390 it is clipped.
5. A "0 of 9" count and a "5 more" fold are not on the board.
6. "More for today" is a lower-page key; the board puts it in the head.
7. No spec holds any of this (`theLiveDayIsTheDial.test.mjs` reads source strings only).

## 4. Owner decisions this record cannot make

- The board draws no count and no "N more". The rebuild draws every row (nothing hidden) and keeps a count because the owner's own words ("Before guests arrive 0 of 9") treat it as part of the screen; if the board is the rule, drop it.
- "planned for 40" is not on the board (it draws "Handled: …" chips). The chips are the app's own facts (`dayWhispers`); the rebuild keeps them as the board's carved chips and does not add the word "Handled:".
- The board's weather card is a link; the built card also carries the advice, the wet-coats check and the note to guests (the day-before plan shares `dayWeatherCard`). The rebuild keeps that card as is, since it is shared with the day-before and owned by the weather builder's neighbors.

## 5. Composite (BOARD | BUILT before), opened and read

`hostv2/e2e/_dayMorningSideBySide.spec.mjs` (`DM_SBS=1 DM_TAGS=before`) wrote `review-artifacts/day-morning/sbs-before-dark-1440.png` and `sbs-before-dark-390.png`; both were opened and read. They agree with the numbers above and add three things the numbers did not:

- The board's chips wear the word "Handled:" and a hairline ring; the built chip is "planned for 40" with no ring.
- The board's done rows are carved with a green check mark; the built done dot is the same bead as the open one, only green (the done-check bead has not landed in `neu-dot.css`).
- At 390 the built list runs under the places bar before the lit key is reached; the board pins the key above the bar. At 1440 the key starts at y 853 of 900.

Pipeline note: slots 1 and 2 of `scripts/pwslot.sh` could not start while orphaned `vite preview` servers from the `done-mark` worktree (started about 4.5 hours earlier, ports 5333 to 5388) held their ports, so every Playwright run in this branch waited 20 to 35 minutes on slot 0.

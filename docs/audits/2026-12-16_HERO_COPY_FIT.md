# Next step hero: does the copy fit (12/16/2026)

Owner, 12/16 03:03, a 1440 screenshot of the Next step page (Cancun Couples Trip sample, `?neu=1&demo=1`): "does this copy fit nicely". Branch `neu-hero-copy-fit`, builder record (not scored by the builder). Phase 1 is static; the browser numbers are added under "Measured" as they land.

## (a) Where the headline is authored

| Step | File | What happens |
|---|---|---|
| The words | `src/lib/playbooks/data/couplesTrip.js:306` (and 936 other steps in 49 playbooks) | `t_budget` label: "Sit down together and decide the budget before you pick the destination: a number you both agree to and will stick to" (115 characters). A playbook step is its act plus its sources in one string (median 101 characters, p90 163, longest 442). |
| The card | `src/CommandCenter.jsx` tier 2 (~3523) | A late step becomes the action: `title` = label + ".", `stepTitle` = label, `consequence` = "The steps after it wait on it.", `taskId`. |
| The ask | `src/lib/heroAsk.js` `heroAskFor`, step branch (~130) | `words = a.stepTitle \|\| a.title` spoken back whole. This is the only producer that speaks a step. A lone item and a bundle's first item also spoke their whole title. |
| The size | `hostv2/src/askSize.js` `fitAsk` (12/15 ruling: "text is never changed or clamped") | Shrinks the type so the headline fits 4 lines or 30 percent of the screen. A 115-character headline at 1440 therefore keeps display-size type and wraps to five lines. |
| The render | `hostv2/src/HostShellV2.jsx:14865` `<h2 className="ask">{heroAskText}</h2>` | One string, `heroAskText`, computed at ~6407 through `normalizeAsk`. |
| The line under it | `heroRecord` (`heroAsk.js`) → card title | The step's first 90 characters minus the headline's words; `shortLead` since 12/13. |

The 12/13 fix (`test/everyHeroTitleIsShort.test.mjs`) shortened the record under the headline to 90 characters. It never limited the headline itself.

## (b) Static census: every headline the builders can produce

Produced by calling the real builders (`test/everyHeroHeadlineIsShort.test.mjs`): `heroAskFor` for every playbook step (937), the authored decision asks the board projects across all 49 playbooks at T-180/60/30 (451), and the ask table (`ASK_KINDS`, 22 wordings; vendor verbs speak "Verb your noun.", at most 34). Before the fix, 1,410 strings.

| Characters | 0-19 | 20-39 | 40-59 | 60-79 | 80-99 | 100-149 | 150-199 | 200-299 | 300-499 |
|---|---|---|---|---|---|---|---|---|---|
| Headlines | 175 | 178 | 192 | 181 | 200 | 365 | 66 | 40 | 13 |

- Words: median 12, longest 83. Over 60 characters: 855 of 1,410 (steps 841, decisions 14, ask table 0). Over 80: 677 (all steps).
- Worst 10 (all steps): Juneteenth Cookout `t_moment` 442; Couples Trip `t_passport_valid` 383, `t_europe_entry` 374, `t_insure_windows` 367, `t_global_entry` 357, `t_book_stay` 351; Birthday `t_choking` 363, `t_kid_count` 351, `t_host_rules` 324; Couples Trip `t_older_doctor` 318.
- Decisions: the longest authored question is 72 characters (New Year's Eve `midnight_model`); 14 run past 60.
- Every non-step producer is short (the ask table's longest is 34). The problem is the step branch alone.

## (c) Type role and measure

- Role: `h2.ask`, the display role (`--t-display`, 800, letter-spacing -0.03em, line-height 1.05). At the desktop rail (`neu-dn.css:67`, `neu-ip.css:30`): `font-size: var(--ask-fit, var(--neu-ty-dnAskD))`, `max-width: none`, so the measure is the plate's width.
- Board NV1-D draws the same plate at 46px / 800.

## (d) Alignment

| Surface | Alignment | Source |
|---|---|---|
| Headline `.hzone .ask` | center | `neu-dn.css:67`, `neu-ip.css:30` |
| Line under it `.hzone .truth` | center | `neu-dn.css:68` |
| Card `.eanswer .hero-card` (the record, "N days late", the consequence, the budget eyebrow and figure) | left | `neu-dn.css:70`, `neu-ip.css:33` |
| `.grounding`, `[data-budget-why]` | center | `neu-dn.css:146-147` |
| The key's row | center | `neu-dn.css:74` |

So the plate has three alignments: a centered headline, a left card, a centered footnote. The owner's read is correct.

## (e) The board (canvas NV1-D, artifact Xs2NMYKQ9LpKQv4iwF2nUv, `project/NV1-D.dc.html`)

The plate is one centered column (`align-items:center; text-align:center`, 576px inside). Eyebrow "Food · 3 left" 13px; headline "Shop the list." 46px, 800, -0.03em (12 characters, one line; about 23 characters a line, so three lines is about 60-70); sub "Ribs, chicken and patties · about $60" 14.5px, centered; ONE lit key ("Shop the list", 360x58, pulsing, accent lip); then the "↵ does it  L later" hint. No second key on the plate. Rows under it ("Then, in order") are left-aligned list rows, titled "Map the spread: meat + mac & cheese, potato salad, baked beans,…" (cut at about 60 characters with an ellipsis).

**Limit derived: HERO_HEAD_MAX = 60 characters** (headline plus closing mark): 60 / 23 characters a line = 2.6 lines, three lines at the widest measure; it matches the board's own list-row cut.

## Findings on the screenshot (the owner's five)

1. Headline length: confirmed, see (a)-(b).
2. Alignment: confirmed, see (d).
3. Keys: "Change the number" (`HostShellV2.jsx:12743`) and "Mark done" (`:15917`) are both `mini` keys, in two stacked rows; the plate has no lit key at all.
4. Calendar says "Vendor: Scope of services confirmed" on a couples trip: the known tripCopyLeak. Listed, not fixed.
5. "Mark done" on the budget step: the key shows because the step's row is open and the step is the hero (`:15905`, `stepRowIdOf(a)` finds an open timeline row). The budget here is recorded ($6,500, the panel is the "set" state); the step is open only because nobody ticked it. So the key is correct, and it is the one real next act on a recorded budget: the lit key. Where the budget is not yet set, the panel's own key ("Use this" / "Set your budget") is the act and "Mark done" is a second small key; see the decision list in the handoff.

## Overlap with `neu-key-names-work`

That branch's audit changes hero key labels (`heroWorkKey`, `litKeyFor`, `partPath`, `phaseProgress CUE_ACTIONS`, `stepTarget`). This branch does not edit any of them; it edits `heroAsk.js` (the headline builder and `heroRecord`), playbook strings, and the hero plate's alignment CSS. Overlap risk: the plate's lit key, if both branches restyle `.cta` in `.eanswer`; resolved by merge order (this branch changes alignment and the key row, not labels).

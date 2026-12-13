# Calm "Your plan" top, depth look: independent re-score

Date: December 13, 2026. Branch `score-calm` off `origin/neu-preview` at `208f8d45f`. Scored on the code, rendered and measured. No builder claim was trusted.

**Score: 7.0 / 10. Not blessed (bar is 10+).** The copy is honest and the structure is clean. The phone, the main surface, loses the plan count and beads entirely, and one declared type role is dead code.

## What was run

- `AUTH_BYPASS=false npm run e2e:build`, then `theCalmTopInTheDepthLook.spec.mjs` (desktop project): **5 of 5 pass**. Note: the spec sets its own viewports, so one project is enough.
- My probe `hostv2/e2e/zzScoreCalm.spec.mjs`: 390x844, 820x1180 and 1440x900, dark and light (`?theme=`), plus 11 seeds and the old look. Output is in `hostv2/review-artifacts/score-calm/` (measure.json, probe-*.json, PNGs). I read the 390 dark, 390 light, 820 dark, 1440 light and old-look shots, and probe D.
- Red-proof: 2 faults in one build, run against the spec.
- The first version of my probe reused one page across seeds, so every seed silently ran seed A. I caught it (all 11 showed "Jan 10"), rewrote it as one test per seed, and re-ran. Only the second run is reported.

## Leaders, and the three structural properties (Mobbin, iOS: Craft "You are all done for today!", Rover "You're all caught up!", How We Feel "You're all caught up / Be kind to yourself today", Slack "No tasks assigned to you")

1. **One sentence is the state.** A single short line states the all-clear, with at most one muted sentence under it. No second control competes.
2. **One quiet mark carries the mood** (a sun, a bell, a character), and the rest is air. No bars, tables or counters.
3. **The next thing is a muted aside, not a button-and-table.** The nav stays the only action. Where there is an action, it is one.

Against these: property 1 is met (head plus status). Property 2 is missed: no mark, and on the phone about 560px of empty page under the block with nothing in it. Property 3 is partly met: one key, one muted fine line. The depth-look plate with beads, a count and part names (desktop only) is more than the leaders carry; the owner's pasted text asks for it, so I count it as a deliberate departure, not a defect.

## Measured

| Check | Result |
|---|---|
| Hero | Headline, 30px / 800, ink. Largest type in the block at all 6 renders. One hero. |
| Type sizes in block | 30 head, **17 verdict**, 13 count line, 12.5 names/fine, 15 key. 13 and 12.5 are not visibly different. |
| Contrast dark / light | head 13.53 / 14.59; verdict 6.19 / 6.28; count line 10.57 / 9.92; names 6.41 / 5.89; fine 5.33 / 5.62. All at or above 4.5. Lowest is 5.33. |
| Distinct text inks | 4 (ink, ink2, muted, faint) at 1440. The rule is 3 tiers. Muted and faint differ by about 6 percent in dark (`#9AA0A8` / `#8E949C`), so they read as one tier. |
| Tap targets | One control, the key: 350x58 (390), 284x58 (820), 504x58 (1440). Nothing under 44px. |
| Overflow | `scrollWidth == innerWidth` at all 6 renders. |
| Lit keys | One. `.neu-af-cta` plus a 7px accent LED (`#4DA3FF`); the LED is the only accent in the block. Only raised or inset shadows are the key, the carved plate and the beads. |
| Spacing rhythm | Every gap between siblings is 12px (head to status, status to key, key to fine). Uniform, but the 30px hero sits 12px from its sentence, same as a footnote sits from the key. No hero air. |
| Block top | 112px (390), 232 (820), 150 (1440). Never below the fold. |
| Repeats | See "Same fact twice" below. |
| Old look (no `?neu=1`) | Unchanged: "Quiet until Jan 10.", "See what's below ▸", `.cp-prog` present, zero `[data-neu-cm]`. Spec test 3 agrees. |

### Same fact twice
- Seed A: head says "Quiet until Jan 10." and the fine line says "Jan 10 is when the shopping list opens." The date appears twice on every viewport that shows the fine line (390, 1440). The sentence gives the reason, so it is defensible, but it is the same date.
- "Quiet" is said twice in two lines: "Quiet until Jan 10." and "All quiet — only the heads-ups below." The spec caps "All quiet" at one, not "quiet".
- 1440 only: the right-hand rail reads "Nothing due today — next is Friday" (Jan 15) beside "Quiet until Jan 10." I could not tell from the code whether these are meant to disagree; they are two readers of the schedule. A host could read them as conflicting.

## Honest-copy probes (390x844, one fresh page per seed, today December 13, 2026)

| Seed | Calm screen shown? | What it said |
|---|---|---|
| A. all answered, event in 35 days | yes | "Quiet until Jan 10." |
| B. a step due tomorrow | yes | "Quiet until Dec 14." (tomorrow, from the real next-due date; fine line still says Jan 10) |
| C. no event date | no | ask "Add the day." |
| D. rain plan and food answers missing | no | "Make the food calls." |
| E. event tomorrow | no | "What are you cooking on?" |
| F. event in 3 days | no | "Make the food call." |
| G. step overdue | no | "Book the grill rental." |
| H. budget overspent | no | "Bring the plan inside your budget." |
| I. no guests | no | "Add who's coming." |
| J. event in 7 days | no | "Make the food call." |
| K. event in 60 days | yes | "Quiet until Feb 4." |

**I could not make it lie.** The headline date moved with the data in B and K, and every seed with something open or missing left the calm screen. B's "Dec 14" is the real next-due date but is a date for "tomorrow", and it sits above a fine line dated Jan 10, so the two dates can look inconsistent (finding 6).

## Red-proof (2 of the spec's asserts)

One build with two faults, one per viewport, so neither masks the other:
1. `NeuCalmTop` head forced to "You're ahead." below 600px wide: the 390 test **fails** on the headline-regex assert (received "You're ahead.").
2. `.neu-cm-names` colored `--neu-c-well` at 1024px and up: the 1440 test **fails** on `.neu-cm-names contrast` (received 1, expected 4.5 or more).

The 820 test **passed** in the same run, so the faults are scoped and the check is not just failing everywhere. Faults reverted with `git checkout`; the shipped files are unchanged.

## Findings, ranked

1. **The phone calm screen has no plan count and no beads (a).** At 390 the block passes `hideProg` (the phone's "ribbon"), but under `?neu=1` `.pp-prog-b{display:none}` (`neu.css:375`). So "7 of 8 · Food open" and the part names appear nowhere on the screen. The old look showed them, and so does the neu look at 820 and 1440. The code comment says "the count is said there"; at 390 it is not. Probe D (non-calm, 390) also shows no strip, so the neu phone has none at all. The spec cannot catch it because it asserts `hasLine == (width >= 1024)`, which encodes the gap as the rule. **Fix:** measure that exactly one element on screen carries the "N of M" count at every width, and red-proof it by hiding the plate line at 390. The strip's "Plan parts · 7 of 8" is that count at 820 and 1440 only.
2. **The verdict line's size token is dead (a).** `neu-calm-top.css` says `font-size: var(--neu-ty-sub)` (13), but `styles.css:10333 p.verdict{font-size:var(--t-verdict) !important}` makes it 17. 17 is not on the neu role ladder (28 / 14 / 12.5 / 13 / 30 ...). The spec only checks that the head is the largest, so it passes. **Fix:** a token-drift check that the computed verdict size equals the declared one, red-proofed by removing the `!important` override.
3. **Four ink tiers (a), possibly (b).** ink, ink2, muted and faint in one 280px block. Muted and faint are near-identical in dark; collapse to two secondary tiers. The owner may want to rule whether the count line should be muted (it is ink2 today).
4. **Tablet and desktop block sits off-center in its card (c).** At 820 the card is 740px wide and the 284px column starts at x=268 with left-aligned text, so the left third of the card is empty. Seen in the 820 shot. A real-player check, or a rule on the card's content axis, is needed.
5. **No hero air and a dead lower page (b).** Every gap is 12px, and at 390 the block ends at 281px of 844. The leaders use one quiet mark and space. The owner decides whether the calm state gets a mark (property 2 above).
6. **Two dates when something is due tomorrow (b).** Seed B reads "Quiet until Dec 14." over "Jan 10 is when the shopping list opens." Honest, but two dates in one block. The owner may want "tomorrow" worded, or the fine line dropped when the head date is within a day.
7. **"Quiet" said twice (b).** Head "Quiet until..." and status "All quiet...". The status is the app's own sole-author string, so changing it is an owner ruling.

## Do the 8 known-failing older specs touch this screen?

I did not re-run them (the lock queue was 30 minutes deep). `noSmallCapitalsOnTheBoard`, `typeParity` and `neuOpensAndAnswer` (GA10) are not on the calm block by name, but I did not check their selectors, so I cannot say they do not touch it.

## Could not verify

- The 8 older failing specs, as above.
- Real devices: iOS Safari and the owner's phone were not used. All renders are headless Chromium.
- Why the 17px verdict wins. I traced the `!important` rule by grep and the 17px computed size, not by DevTools cascade inspection.
- Whether "next is Friday" against "Quiet until Jan 10" is a real conflict at 1440.
- Mobbin gave me four apps' empty states, not Things or Linear inbox zero. I did not scan further, so the three properties come from those four.
- Seeds for "due today", "snoozed" and "waiting on a call" were not tried; only the 11 above.

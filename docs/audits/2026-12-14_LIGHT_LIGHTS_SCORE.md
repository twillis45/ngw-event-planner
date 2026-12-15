# Light theme lights: independent score

Date: 12/14/2026. Scorer: independent (not the builder). Branch scored: `origin/neu-light-lights` (`1a5163508` lip, `03756d247` amber) against live `origin/neu-preview` (`d4cd44ba4`). Note the branch was cut at `0f7849681`; `origin/neu-preview` has since moved ahead by the backup-cap commits only (no CSS), so the live build below is the current tip and the diff the scorer measured is the two light-lights commits plus those unrelated commits. Both were built with `AUTH_BYPASS=false npm run e2e:build` in separate worktrees and measured in Chromium with Playwright (scripts in `hostv2/review-artifacts/light-lights-score/scripts/`, raw tables in `.../data/`).

Owner request: in light, the lit lip at the bottom of the key/panel buttons looks washed out, and "the first I'm noticing is the amber". Rulings kept: accent `#4DA3FF` stays; the rail bar is 3px with no tint; the focus halo is a different item; bar this go-round is 8.0.

## Score: 6.5 / 10. Below the 8.0 bar. The lip half is done well; the amber half is only partly done and the measured evidence does not show it fixed.

| Part | Score | Why |
|---|---|---|
| Lip (blue light at the bottom of keys) | 8.5 | Measured on 7 key types at 4 viewports: every weak lip went from 1.33 to 1.36:1 to 1.85 to 1.92:1, painted and computed agree. The ceiling is about 2.1:1 even at alpha 1, because the accent is the owner's `#4DA3FF`. |
| Amber is no longer first | 4.5 | Chroma, size and the dark ring are down, but lightness contrast went up (1.75 to 2.25:1) and the amber dot's distance from its surround went up (about 20 to 23 dE). My saliency map still ranks the amber dot 2.4 to 2.7 times above the blue lip (was 3.0 to 3.2). The Money hero dot is unchanged. |
| No regressions | 9 | Dark identical on 32 state comparisons; no amber text pair got worse below AA; every amber fill moved toward more contrast, not less. One owner-rule tension (below). |
| Evidence honesty | 7.5 | The builder disclosed the unreached screens and the thin 2.01 margin. Its salience guard (c) is green on live too, so it cannot detect the complaint. |

## What held (measured by the scorer)

1. **Lip contrast, painted at 2x and computed, live to branch** (face sampled 5 css px above the key bottom; painted row 1.5 px up agrees within 0.05):
   - Decision card: 1440 1.35 to 1.89, 820 1.35 to 1.89, 1180 1.34 to 1.88, 390 1.34 to 1.86.
   - "Open" key (Plan and Money detail): 1440, 820, 1180: 1.34 to 1.88. (Not present on the phone.)
   - "Back to your plan" key (Money): 390 1.34 to 1.87; 820 1.34 to 1.88. "Open your money" key (820): 1.35 to 1.91. Sheet key "Fix them on Your plan": 1.34 to 1.86/1.87 at all four sizes.
   - Next step primary key: 1.80 to 1.85, unchanged at every size (its lip was already alpha .8).
   - Sheet keys that sit under the dimmed scrim (face about `#727375`) measure 1.25 to 1.65; they improved (alpha .85) but they are not on a light face, so I do not count them as light-face evidence.
   - Raw: `data/lip_table.txt`.
2. **Dark is identical.** 32 state comparisons (4 viewports x 2 trips x next, plan, money, invite): every lit key, every amber painter (element and pseudo, color, gradient, shadow, size, rect) and every amber-layer text run has the same computed values live and branch. `data/dark_diff.txt`. Tokens: dark `--neu-c-accent-lip` is `rgba(77,163,255,0.4)`, dark `--neu-c-warn-edge`, `--neu-c-led-warn-ring` and `--neu-status-needs` are all `#E3A54A`, the same as live ring and fill.
3. **The builder's spec is real.** `lightLightsAreCalm` passes on the branch (desktop and mobile) and is red on live (desktop: decision card 1.35, Open 1.34, sheet key 1.33 under the 1.8 floor). Same lip numbers as the builder.
4. **Amber fills moved toward more contrast, not less** (computed against the ground under them, gradient ends included; `data/amber_table.txt`):
   - Status dot `.of::before`, `.val.warnv::before`, `.bop-head::before` and the over-budget fill `.bop-over`: 1.75 to 2.25 on the page.
   - Dot on a key-row `.ef-row::before`: 1.64 to 2.11. Dot inside the warn pill `.pill-note::before`: 1.47 to 1.79 (low in both; its ground is the same amber wash).
   - Money well overrun hatch `.neu-wq-past`: 1.22 to 1.30.
   - Money hero dot `p.fig.warn::before`: `#B06400`, 3.69, unchanged (kept by `warnEdge`).
   - The money-meter fill ("short"), measured by `measureMeterColor` on both builds: fill vs track 1.64 to 2.11, ring vs track 3.46 unchanged, notch vs fill 8.33 to 6.48 (still well clear of 3). 6 of 6 pass on both.
5. **Ink on amber got slightly lower but stays far above AA.** The 30% wash pill ("Calls to make", "Worth a look"): ink `#2E3238` on the wash 8.89 to 8.40:1 (13px, 700 and 550). No text-on-amber pair is under 4.5:1 on either build, so nothing "got worse and failed".
6. **Tokens.** Live light: `--neu-c-warn-light` `#F0A12E`, ring `#B06400`. Branch light: `#CD9041`, ring `transparent`, `--neu-c-warn-edge` `#B06400`. The accent stays `#4DA3FF`; the lip is `rgba(77,163,255,0.85)`.

## What I found

### F1. Amber is still the first thing the eye hits on Next step, by the scorer's measure (the complaint is not shown fixed)

The builder's guard (c) is `amber score <= blue lip score`, where score = chroma x contrast x area, and the amber dot's area is a 7x7 circle while the lip is a 360 to 576 px wide strip. It passes on live too (41.0 vs 168.2), so it cannot see the complaint; a pop-out effect depends on local contrast against the surround, not on summed area.

The scorer's own measures, on the same Next step screenshots (1x), light:

- **Saliency map**: Itti-Koch style, OKLab L, a, b, center-surround at sigma 1 and 2 versus sigma 8 and 16, each channel normalized, summed, normalized to 1. The peak inside each region:

| Size | Amber peak live to branch | Blue lip peak live to branch | Amber over blue, live to branch |
|---|---|---|---|
| 1440 | 0.90 to 0.81 | 0.30 to 0.30 | 3.03 to 2.66 |
| 1180 | 0.90 to 0.81 | 0.30 to 0.31 | 2.97 to 2.61 |
| 820 | 1.00 to 0.80 | 0.32 to 0.33 | 3.14 to 2.41 |
| 390 | 1.00 to 0.79 | 0.31 to 0.32 | 3.20 to 2.50 |

  The branch moved the ratio down by 12 to 22 percent but amber still leads by 2.4 to 2.7 times. Over-budget trip B is the same (3.1 to 2.7). The decision-card lip rose from 0.17 to 0.30 (it now equals the primary key's lip).
- **Distance from the surround (OKLab dE x 100, core vs ring)**: amber dot 20.1 to 22.5 or 23.0, so it went up, because the new fill is darker. The blue lip is 25 to 27. Lightness contrast went up 1.75 to 2.25:1. Only chroma (0.152 to about 0.12), size (area 68 to 40 to 45 px) and the removed dark ring made it quieter.
- **Money**: the hero dot (`#B06400` with a 2px ring, 3.69:1) is the deepest, most saturated amber on the page and is unchanged on purpose, so on Money the request is not addressed. The over-budget hatch is slightly duller.
- **Measure caveats**: the saliency map is a model, not a person. It likely over-weights a compact blob against a thin 2 px line. Treat 2.5 times as direction, not as a verdict. Real eyes decide (item (c) below).

A better guard than the builder's: the peak of a center-surround map (or the smallest-window dE against the surround), compared per screen, amber peak at most 1.0 times the strongest blue lip. Today no variant I tried reaches 1.0 (below), so either the measure is too strict for a 2 px line or the amber must be quieter still. That calibration needs people.

### F2. What would move it (scorer experiments on the branch build, Next step, injected overrides, not committed; `data/experiments.jsonl`)

| Variant | Amber over blue peak, 1440 / 390 |
|---|---|
| Branch as is | 2.66 / 2.50 |
| Lip alpha 1.0 | 2.32 / 2.17 |
| Lip alpha 1.0 plus amber chroma .09 (`#C3955E`, L .70) | 1.88 / 1.74 |
| Lip alpha 1.0 plus amber L .78, chroma .09 (`#DDAE77`) | 1.70 / 1.62 |
| Amber L .78, chroma .09 only (lip stays .85) | 1.95 / 1.86 |

Lightness is the lever (contrast with the page), more than chroma. A lighter amber costs dot contrast (about 1.4:1 vs the page), which collides with the 12/9 owner pick B ("ringed so it holds on the pale plate"). That is an owner decision, not a scorer call.

### F3. Owner-rule tension: "light is never brown" and pick B

`neuTokens.json` `$light` (owner 12/9 9:44 AM and 8:29 PM, picks B and C) says amber in light is "ringed in warnRing #B06400 so it holds on the pale plate" and that a deeper amber reads brown. The branch removes the ring from every status dot (the 12/14 request is later, and the builder says so) and deepens the fill to `#CD9041` (OKLCH L .70, C .12, hue about 70). In the crops the dot reads as a dull ochre bead. The dot's edge contrast against the page fell from 3.69 (ring) to 2.25 (fill). The status is always paired with words, so the 3:1 non-text rule is not strictly in play, but this reverses part of an earlier owner pick. The stale test comment (`$light` regex) already fails on live, so nothing in the suite notices. I flag it; I do not rule on it.

### F4. Smaller items

- The Next step primary key (the strongest, most-seen key) has no change: the owner's "panel buttons" complaint is carried by the decision card, Open key and sheet keys. That matches the measured weak ones, so it is right.
- Lip ceiling: with the owner's accent, a solid alpha 1 lip is only about 2.1:1 on the key face; any further lip gain has to come from thickness or the glow below it, not color.
- Dot inside the warn pill: 1.79:1 against its own wash (live 1.47). Low on both.
- The builder's unit failures reproduce identically on live and branch (`amberReadsAmberInLight` stale `$light` regex; `theDepthLookWearsTheCanvasTokens` expected light accent), run with vitest; `theLitKeyIsOneList` passes (3 of 3 files: 9 pass, 2 fail, same on both).
- Branch drift: `origin/neu-preview` is ahead by unrelated backup-cap commits; a rebase before merge is needed (the diff against the tip shows them reversed).

## Crops opened (live on the left, branch on the right; `hostv2/review-artifacts/light-lights-score/compare/`)

Opened and read: `c1_light_1440_next_card` (decision card lip clearly stronger; amber dot smaller and duller, still the one warm saturated bead), `c2_light_390_next_card`, `c3_light_820_next_card` (iPad portrait), `c4_light_1180_next_card` (iPad landscape), `c5_light_1440_B_money` (hatch slightly duller), `c7_light_390_B_money` (hero dot unchanged), `c6_light_1440_A_plan_open` (Open key lip visibly stronger). That is seven; a frame that missed its target (`c8`) was not kept. Full-screen shots are in the scratch outputs, not committed.

## Not verified

The Ask surface, the Pass sheet and the Shop and food screens (the Shop "new" chip border was checked only at the token level: `--neu-c-warn-edge` equals live's ring, `#B06400`), Hiring, vendors, The Day and the Calendar (they use the same amber token; not rendered). The phone has no "Open" key. Touch coarse-pointer behavior beyond the iPad viewports. The webkit/Safari rendering of `color-mix` in the dots' halo. A real display and real eyes: all salience numbers are a model. The nav-rail selection (ruled; only the builder's bar value was re-read via the spec, 4.97:1 passes).

## Fix list, ranked

1. **(b) Owner decision, highest value:** decide the amber trade. Option 1: keep `#CD9041` and accept amber ahead. Option 2: lighten the dot toward L .78 (`#DDAE77`) and give it a hairline ring only on the page ground, trading the 12/9 pick B. The scorer's model says lightness, not chroma, is what moves the ratio.
2. **(c) Real people:** show 5 hosts Next step in light, live vs branch vs `#DDAE77`, first-fixation question ("what did you see first"), 3 seconds, phone and iPad. This is the only check that answers "is amber still first". Needed before calling the owner's second sentence done.
3. **(a) Code with a machine check:** replace guard (c) in `lightLightsAreCalm` with a center-surround peak comparison (as in `scripts/an3.mjs`), amber at most 1.0 times blue, or a calibrated threshold from step 2. Red-proof: it must be red on live and on the branch today (ratios 3.0 and 2.6), green only after a fix.
4. **(a)** Add the dot-on-wash pair (`.pill-note::before` on `.p-warn`, 1.79:1) and the Money hero dot to the amber spec so the "every amber" claim names them. Red-proof by restoring `#F0A12E` (the wash pair falls to 1.47).
5. **(a)** Rebase on current `origin/neu-preview`; re-run `lightLightsAreCalm` after.
6. **(a)** Fix the stale `$light` regex and the pre-12/11 `#2F86E8` expectation (independent of this change) so the amber test can fail for the right reason.
7. **(b)** If the lip needs more, thickness (3px) or the glow below it, not a lighter alpha (the 1.9:1 ceiling is the token).

## Leaders: how raised and tactile apps keep action above status (light research, one query; the Apple half was not confirmed from a primary source)

1. **Status has its own role and does not borrow the action's** (Material 3 color roles: error is a separate static role from primary). Both here are separate tokens, fine.
2. **Emphasis is rationed to the action** (Material guidance: reserve primary for important actions; error and status are the sole alarm, shown as tonal containers or small icons, not as a second saturated focal point). Here the status is a saturated opaque bead; the action's emphasis is a 2 px edge.
3. **Action affordance comes from area and elevation, not from a thin edge** (filled container, state layer, shadow). The lip is 2 px; the action's weight comes from the raised key.
4. **Status is redundantly coded with a word or icon, so it can be tonal.** Every dot here sits beside words ("late", "Worth a look"), so it can be quieter than it is.
(Apple HIG on tint for interactive items versus semantic status colors: I could not confirm from the search; treat as unverified.) Source: https://m3.material.io/styles/color/roles

## What I did not break

Read-only on product code. The scorer's spec files were run from throwaway worktrees and are archived here under `scripts/`; no product file was changed and no playwright config was committed.

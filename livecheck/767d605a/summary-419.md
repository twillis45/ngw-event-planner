# #419 live check: v2026.12.02.5 / 767d605a (a full bar buys the liquor)

Live at 6:38 AM EST (build stamp), and the watcher saw it at 6:42. Checked 6:42–6:49 AM EST. Signed out, every non-GET aborted, share, clipboard and window.open stubbed, made-up `E2E_TEST_` plans. Probe: `livecheck/liquor-419.cjs`. Before: `a3c6e2a6/liquor419-before.log` (8/24, reproduces the bug). After: `767d605a/liquor419.log`.

**Result: 32/32.** That's 4 cases × 390, 1194, 1440 and 1920 × no flag and `?shell=new`. No page errors, and nothing was sent apart from Sentry and Cloudflare.

| Case | Before (.4) | After (.5) |
|---|---|---|
| Watch Party, host buys, "Full cooler bar", 30 guests | No liquor or mixers. Bar / Beverage $290, the same as "Beer + soda + water" | "Liquor for the bar" 3 bottles at $13–$35 each, $38–$106 in all. "Mixers for the bar" 35 pours. No garnish, which is right for a cooler bar. Bar / Beverage **$375** against $290 for beer |
| Watch Party, BYOB | No liquor | No liquor anywhere in Food |
| Watch Party, guests bring drinks, Full cooler bar | No liquor | Liquor and mixers in **Bringing** (with "Add a name"), none on the host's Drinks list. Bar / Beverage $16, the same as for beer |
| Dinner Party, "Host provides full bar", 12 guests | No full-bar lines | Liquor 1 bottle, Mixers 13 pours, **Garnish 2 fruits**. Bar / Beverage $267 |

What's new: the top entry is "A full bar now buys the liquor", Dec 2, 2026 · 6:38 AM EST. The version line reads 2026.12.02.5 (767d605), which matches `through: v2026.12.02.5`. There are 42 entries. The .4 entry is at 5:27 AM and .3 is still at 4:16 AM. The bullets ("liquor and mixers… Lime and lemon garnish… cooler bar skips the garnish… guests bringing… their list") match what's on screen.

## Against the parent's expectations
- **Syrup and bitters: not added.** No line in Food mentions syrup or bitters in any case. The shared builder adds liquor, mixers and lime/lemon garnish only. Syrup and bitters appear only in the cost note of an older, unrelated "Mixers (tonic, soda, juice, simple syrup)" line on another playbook. This matches the PR and What's new, so it's not an app fault. The expectation was wider than what shipped.
- **Sentence-case notes: not met.** Opening "Liquor for the bar" shows "Directly sourced — **WHAT THIS NUMBER IS:** a purchasing allowance… **LIMITATION:** the 25% spirits share…". The existing Beer line shows the same capital labels (WHAT THIS NUMBER IS / LIMITATION / "THREE-hour"), so this is an older pattern the new line copies, not a new kind of fault. Mixers shows no note. I didn't capture the Garnish note because a panel intercepted the probe's click.
- **"Directly sourced"** is the label on the liquor amount, though the 25% share is described as a guide's figure. That's worth a look on wording, but it isn't a fail.
- **Guest count.** The amount line counts 35 guests for a 30-guest plan, and the Beer line does the same (140 drinks = 35 × 4). This is existing behaviour.

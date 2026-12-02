# #403 live check — v2026.12.01.16 / e6dc1165 (Wave 2 group C2, What could go wrong, behind `?parts=new`)

Live at 10:29 PM EST, Dec 1. Checked 10:40–11:05 PM EST. Signed out, with made-up plans (`E2E_TEST_`), TZ America/New_York. Every non-GET request was aborted, and share, clipboard and window.open were stubbed. Probe: `livecheck/risks-403.cjs`.

**Result: 44/44.** That covers 390, 1194, 1440 and 1920, with `?parts=new`, `?shell=new&parts=new` and no flag. There were no page errors, and nothing was sent apart from Sentry and Cloudflare.

Note: the parent's brief named "the Money part". #403's diff (330764f3..e6dc1165) only adds the What could go wrong page. Money comes from earlier work, so I checked it as a regression.

| Check | `?parts=new` | `?shell=new&parts=new` | No flag |
|---|---|---|---|
| What could go wrong page | "Worth a plan · 7 open" with the old sheet's sentence. Rows are 7 from 1024 and 6 + the lead card at 390. Tiers come only from the table, and nothing sits beside a name. One lit step. The bottom button is "Plan for this". More → Every risk shows "7 to know about", the same count. 4/4 | Same, 4/4 | The old sheet, with no part page. 4/4 |
| Docking (≥1024) and over the page (390) | From 1024, the lead docks beside the list alone. Its title is the risk's name at 20px, with no hero, no group head and no lit row. A second row docks that risk instead. At 390, a row opens the old sheet over the page at that risk, and Escape returns. | Same | — |
| I've covered this | 7 open → 6 open. 4/4 | Same, 4/4 | — |
| Money (booked vendor, $2,400) | 4 steps: budget $2,400 and owed $600, which is lit. The button says "Review vendor payments". 4/4 | Same, 4/4 | — |
| Money ask, premium-free date (quietDateIn rule, Jan 5 2027) | "Covers your plan" and "Plan with $700" both show, as does How we got these. 4/4 | Same, 4/4 | — |
| Money ask, Christmas week (Dec 23 2026) | The tiers rise: Lean $200→$300, Mid $500→$700 and All-out $800→$1,100. **"Covers your plan" goes away**, as #423 described. Nothing on the ask names the holiday. 4/4 recorded | Same | — |

## Findings (not #403 failures)
1. **Pre-existing, now on this page too: on wide screens the top bar floats over scrolled content.** At 1440, with the page beside the docked card, scrolling the page (for example after opening Start to finish) leaves "‹ Your plan" and the action button at the top with no background. They then sit over "7 open" and "Worth a plan". The same thing happens on Calls to make, where "Go with 3-5 pre-assigned speakers" covers "8 to settle". So it isn't new in #403. Screenshots: `risks403-top/afterfold-1440.jpg`, `risks403-top/scrolled-1440-calls.jpg`. It does not happen at open.
2. **The premium is silent on the ask.** On a Christmas-week date the money ask's prices rise, but the ask itself gives no reason. That may sit under "How we got these", which I didn't open. Worth a look.
3. **Minor copy repeat (seen at 390).** The selected tier reads "Covers your plan" with "Covers your plan" again under it. Pre-existing.

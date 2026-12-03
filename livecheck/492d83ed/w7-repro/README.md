# W7 dry-run contrast lows: where the numbers came from (re-measured on 492d83ed, 12/3)

All W7 contrast numbers labelled `bg: "pixels"` are **pixel samples**, not axe's computed background and not a declared colour.
Method: hide all text (color/fill transparent, no text-shadow), take a PNG viewport screenshot at deviceScaleFactor 1,
sample a 7×5 grid at cell centres inside the element's box, and compare each sample with the computed text colour.
`ratio` = median sample, `worst` = lowest sample.

Seed: localStorage `ngw-hostv2-custom-events` = one plan `E2E_TEST_w7`, rsvpCode `e2etestw7code`.
URL: `https://events.noguessworksystems.com/hostv2/?noanalytics=1&rsvp=e2etestw7code`. No hover, no focus, scrollY 0, no overlay.

| Width | Text | Box (x,y,w,h) | What is behind it | Sampled bg | Ratio vs rgb(109,109,120) |
|---|---|---|---|---|---|
| 390 | `.grounding > a[data-plan-yours]` | 27,769,336×34 | Below `.inv2-sheet` (ends y=753), inside the sheet's **outer drop shadow** | rgb(221–240, 215–235, 207–228) | 4.17 median, 3.54 worst |
| 1440 | `.grounding > a[data-plan-yours]` | 885,789,484×17 | On `.inv2-sheet`: **linear-gradient to rgb(242,235,220) at the bottom**, with a ::before grain (rgba(120,96,60,.05) lines) and a ::after vignette | about rgb(240–245, 235–240, 224–230) | 4.31 |
| 1440 | `.inv2-foot > p.policy-links`, Privacy/Terms/Refunds | 834,820,586×17 | same sheet gradient + grain | same | 4.35–4.46 |
| 390 | `.inv2-foot > p.policy-links` | 20,752,350×92 | plain `.app` paper rgb(250,246,240) | 249–250 | passes (4.75), so not flagged |

On rgb(250,246,240) the text is 4.75:1. The sheet's bottom colour rgb(242,235,220) gives about 4.30:1. Because
`.inv2-sheet` has a transparent background-color and paints with background-image, an ancestor-colour walk lands on
`.app`'s 250,246,240 and misses the sheet. Dark theme: the RSVP page keeps the same light paper and sheet in dark
(`.app` is still rgb(250,246,240)), so the dark numbers match the light ones.

Calls `.decopt-why` dark 390 (dry run 4.32:1): on today's build, resting, the pixels under it are rgb(20–30,21–31,24–34), about 6.4:1.
The dry run left the pointer where the "All sections" door was tapped, so the `.decopt.pick` card was in `:hover`. That number was a hover-state sample.
w7-axe.cjs now moves the pointer to (1,1) before measuring.

Crops (text hidden): light-390-plan.png, light-1440-policy.png, dark-390-calls-why.png. Raw data: repro.json.

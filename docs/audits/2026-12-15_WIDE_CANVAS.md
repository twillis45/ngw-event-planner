# Wide canvas: the surface did not reach the viewport edges (12/15/2026)

Owner, 12/15 19:17: "check canvas on super wide screens. extra large are missing some background canvas on edges." Branch `neu-wide-canvas`, builder record (not scored by the builder).

## Reproduced (local build, Chromium, DPR 1, reduced motion; pixels read from 1x1 clip screenshots)

| Viewport | Screen | Edge pixels, dark | Edge pixels, light | Element that is capped |
|---|---|---|---|---|
| 1920x1080 | Your plan, Guests, Money | left/right 120px bands rgb(13,14,16) vs surface rgb(30,32,36), delta 20 | rgb(236,232,224) vs rgb(230,233,237), delta 13 | `.stagewrap[data-rail=1]`, max-width `--neu-sz-stageMax` 1680, centered |
| 2560x1440 | same | 440px bands, same colors | same | same |
| 3440x1440 | same | 880px bands | same | same |
| 5120x1440 | same | 1720px bands | same | same |
| any of the above | Next step (calm entry) | delta 0 (the calm layer covers the viewport) | not sampled | none |
| 1920 and up | splash, welcome | frame is a 1280x900 card at y=20 on body ground (rgb(13,14,16) dark, rgb(236,232,224) light); delta 21 / 216 to the page token | | the card is the design; it sits 70px above center at 1920 |

html background is transparent, so the body color is what the browser paints to the edges. Top and bottom edges were the surface at every size (the stage is full height: `height:100dvh`); no safe-area band, no fixed capped layers (`fixedCapped` empty), no horizontal scroll (`scrollWidth == innerWidth` everywhere). Not reproduced: a top gap. The earlier "looks strange at top" report is not explained by this defect.

## Cause

`styles.css` `@media (min-width:1024px){ body{ background:var(--field) } }` paints the body with the carbon-deep "field" ground, a deliberate gutter for the OLD framed stage. The depth look (`?neu=1`) removed the frame ("the page IS the stage") and paints the stage with `--neu-c-page`, but capped it at 1680. Above 1680 the gutter is a different, darker color from the surface it frames. The stage is the only capped box; the content measures are fine.

## Fix (shared source, one rule)

`neu.css`: `html:has([data-neu]), html:has([data-neu]) body { background-color: var(--neu-c-page) }`. `--neu-c-page` is set on the root by `theme.js`, so both themes follow. Content measures, the rail, and the stage cap are unchanged. No new hex; `singleSourceRatchets` passes (10/10), baseline untouched.

## Spec

`hostv2/e2e/wideCanvasEdges.spec.mjs` (helper `wideEdgeKit.mjs`): for Your plan, Guests, Money, and the calm entry, at 1440x900, 1920x1080, 2560x1440, 3440x1440, 3840x2160, 5120x1440, 2560x1080, dark and light: every corner, edge midpoint, and the 12px and 23px inner points equal the surface token (tolerance 3), html and body backgrounds equal the surface, no sideways scroll.
- Red, before the fix: 12 of 12 failed in the subset run (1440, 1920, 3440 x plan, Money x dark, light).
- Green, after: 56 of 56 pass (full default matrix).
- Red-proof: the pre-fix build is the fault reintroduced (the composite's "before" re-applies it with `html/body{background:var(--field)}` and shows the bands).

## Splash vertical centering: not changed (recorded as open, decision b)

The splash and the welcome are the 1280x900 desktop frame (`margin: var(--sp-5) auto 40px`, fixed height) on the page ground, top-aligned, so the card sits 70px above center at 1920x1080 and 250px at 2560x1440. Centering it means changing the frame's margin and height for every non-rail desktop screen, not a one-line splash fix. It also decides whether the splash is a card on a field or fills the viewport. That is a design decision; no spec added.

## Side by side

`hostv2/review-artifacts/wide-canvas/built-before-after-2560x1440.jpg` and `-3440x1440.jpg` (script `composite.spec.mjs`). The board YP1-D is a 1330px frame on a #0C0C0C canvas and implies nothing for wide screens, so the rule recorded is: the surface fills the viewport, content stays at its measure. The board image itself is only in the design canvas artifact and was not composited here.

## Not verified

- A real ultrawide monitor, DPR 2, and browser zoom 50 to 67 percent (not run; the CSS rule is viewport-independent, so zoom is expected to behave as the matching CSS width).
- Brunch only in the gate; Couples Trip and Wedding were not run (same shell and rule).
- Seats, Lodging cockpit, Flights, sheets and scrims, toasts, the invite designer, and the demo bar were not sampled. Sheets and scrims are absolutely positioned inside the stage, so they never reach the body ground.
- Overscroll (rubber band) color on a trackpad.
- Splash and welcome bands (a different ground by design; see above).

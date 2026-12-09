## December 9, 2026: the lit key breathes on Android, and the runway is carved (branch `neu-lit-pulse`)

Owner, Galaxy S25, 9:13 AM: "Not pulsing on Samsung" (Mark as locked in, light mode).
- **The pulse:** it used to animate the whole box-shadow between two `var()` recipes. That's paint-heavy, Android Chrome can drop it, and it only moved a 2px lip. Now a blurred accent glow under the key (`::after`) rises and falls in opacity and width, which runs on the compositor.
- **Reduced motion:** Samsung's "Remove animations" turns on reduced motion, and `styles.css` then stops every animation. Under it the glow stays on, steady, so the key still reads as lit.
- **The runway:** its track was the app's linen band, a beige stripe on the cool plate. It is now a carved well in the canvas tokens, with the day mark in the accent.
- **Test:** `theDepthLookWearsTheCanvasTokens` (`neu-lit-glow`). Flag-only CSS, so it merges under the standing go.

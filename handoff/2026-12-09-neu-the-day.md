## 2026-12-09 · neu-the-day — The Day in the depth look (?neu=1)

Owner 12/9 12:45: "Do the recommended" (phone screens in order).

- `hostv2/src/neu.css`: the now card is a raised plate (no glow, no border); later rows lose their hairlines and press on touch; `.mini` keys are raised ink keys everywhere in the depth look; tick boxes are carved squares.
- Test: `hostv2/test/theDepthLookTheDay.test.mjs`. Flag-only CSS.
- Owner screenshot 12/9 12:49 ("not spinning"; the amber time line circled): `NeuDayDial.jsx` now turns. The ring rotates so the moment you're on sits at the top (240ms settle); a drag around the ring turns it with the finger, a 5ms tick per notch, settling on the nearest moment. Reduced motion: it jumps. The well in the middle still scrolls the page.
- The walk's time line (`.now-label`, inline `var(--warn)`) is ink2 in the depth look: amber reads brown in light. `.chip` toggles (Walk it / Full agenda) are raised keys, pressed when picked.
- Owner screenshot 12/9 12:58: `.frow` (the day's lists, the reminders row) loses its hairline and presses on touch.
- Owner screenshot 12/9 13:06: "Walk it" still wore light's linen selected look (styles.css :root[data-theme=light] rule, 0,4,0); chips and `.mini` now carry three [data-neu]. The walk's owner dot (inline amber when a time is set) is ink2 via a new `meta-dot` class; light's amber `.mini[style*=--warn]` is ink.

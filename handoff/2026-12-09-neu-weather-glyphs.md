## 2026-12-09 · neu-weather-glyphs — weather glyphs are ink until the weather touches the day (?neu=1)

Owner 12/9 12:23: "Go with recommendations for glyphs" (canvas WX1/WX2).

- `hostv2/src/neu.css`: behind `[data-neu]`, every weather glyph draws in ink. Colour (the existing `--wx-sun` / `--wx-fall` theme tones, no new hue) appears only on the part that carries the news, and only in the weather pill, which only shows when the weather touches the day. In the pill the glyph moves once (sun turns ⅛, drops fall, the bolt brightens once, never flickers), 280 ms after the pill settles; still under reduced motion.
- `hostv2/src/neuTokens.json`: `glyph.weather`, `motion.moments.weather`, `haptic.forecastTurn` (recorded, not yet wired: needs a forecast-change signal).
- Test: `hostv2/test/theDepthLookWeatherGlyphs.test.mjs`.
- Flag-only CSS; the default look is unchanged.

Next: wire `haptic.forecastTurn` when the day's forecast changes; the weather pill's own surface in the depth look.
- Owner screenshot 12/9 12:58: the day's forecast line on The Day wore an amber cloud (brown in light). Every `.wx-glyph` is ink in the depth look now, not only the pill's.

// The weather's glyphs now live in glyphs.jsx, the one home of every mark the
// shell draws (glyph audit W0, 12/7/2026). This stays so the call sites that
// import it did not move.
export { weatherGlyph, WEATHER_GLYPH_KINDS } from './glyphs';

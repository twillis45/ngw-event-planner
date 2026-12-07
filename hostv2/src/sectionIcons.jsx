// The section rail's marks now live in glyphs.jsx, the one home of every mark
// the shell draws (glyph audit W0, 12/7/2026). This stays so the call sites
// that import it did not move.
export { sectionIcon, ICON_KINDS } from './glyphs';

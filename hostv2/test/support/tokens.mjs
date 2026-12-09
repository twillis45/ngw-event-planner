// ─── THE APP'S REAL TOKENS, AND CONTRAST BETWEEN THEM ───────────────────────
//
// theme.js writes every themed custom property with applyStudioMatte(theme).
// This runs it against a stub document and hands back what it wrote, so a test
// measures the tokens the shell really paints with, in both themes, with no
// browser. Contrast is WCAG 2.x relative luminance.
//
// statusInkClearsItsTint and copyTokensClearSeven carry their own copies of
// parse/over/lum/ratio/resolve and now import this one.
const props = {};
globalThis.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {}, key: () => null, length: 0 };
globalThis.window = { location: { search: '', href: 'http://x/' }, history: { replaceState: () => {} } };
globalThis.document = { documentElement: { setAttribute: () => {}, style: { setProperty: (k, v) => { props[k] = v; } } } };

export const parse = (s) => {
  const v = String(s).trim();
  if (v.startsWith('#')) {
    const n = v.slice(1);
    const h = n.length === 3 ? n.split('').map((c) => c + c).join('') : n;
    return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)).concat(h.length === 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1);
  }
  const m = v.match(/[\d.]+/g).map(Number);
  return [m[0], m[1], m[2], m[3] === undefined ? 1 : m[3]];
};
export const over = (top, under) => top.slice(0, 3).map((c, i) => c * top[3] + under[i] * (1 - top[3])).concat(1);
export const lum = ([r, g, b]) => {
  const c = [r, g, b].map((v) => v / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
export const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

export const resolve = async (theme) => {
  const { applyStudioMatte } = await import('../../src/theme.js');
  for (const k of Object.keys(props)) delete props[k];
  applyStudioMatte(theme);
  return { ...props };
};

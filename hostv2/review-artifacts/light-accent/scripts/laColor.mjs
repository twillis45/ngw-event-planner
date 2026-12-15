// Color helpers for the light-accent measurement (not a spec). sRGB -> OKLCH, WCAG contrast, alpha compositing, OK-Lab distance.
export const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
export const lum = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
export const wcag = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
export const oklab = ([r, g, b]) => { const R = lin(r), G = lin(g), B = lin(b);
  const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B), m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B), s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s]; };
export const oklch = (c) => { const [L, a, b] = oklab(c); return { L, C: Math.hypot(a, b), h: (Math.atan2(b, a) * 180 / Math.PI + 360) % 360 }; };
export const dE = (x, y) => { const p = oklab(x), q = oklab(y); return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); };
export const over = (fg, a, bg) => fg.map((v, i) => v * a + bg[i] * (1 - a));
const g2s = (v) => { v = Math.min(1, Math.max(0, v)); return 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055); };
// every color token in a computed style string: rgb()/rgba() and color(srgb ...), in order of appearance
export const colorsIn = (str) => { const out = []; if (!str) return out;
  const re = /rgba?\(\s*([\d.]+)[ ,]+([\d.]+)[ ,]+([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)|color\(srgb\s+([\d.e-]+)\s+([\d.e-]+)\s+([\d.e-]+)(?:\s*\/\s*([\d.]+%?))?\s*\)/g;
  let m; while ((m = re.exec(str))) { const al = (x) => (x == null ? 1 : x.endsWith('%') ? parseFloat(x) / 100 : parseFloat(x));
    if (m[1] != null) out.push({ rgb: [+m[1], +m[2], +m[3]], a: al(m[4]), at: m.index });
    else out.push({ rgb: [g2s(+m[5]), g2s(+m[6]), g2s(+m[7])], a: al(m[8]), at: m.index }); }
  return out; };
export const hex = ([r, g, b]) => '#' + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('').toUpperCase();
// the family of a painted color: amber (hue 55-95 deg, chroma >= .08) or blue (hue 225-275, chroma >= .09)
export const family = (c) => { const k = oklch(c); if (k.C >= 0.08 && k.h >= 55 && k.h <= 95) return 'amber'; if (k.C >= 0.09 && k.h >= 225 && k.h <= 275) return 'blue'; return null; };
export const fmt = (c) => { const k = oklch(c); return `${hex(c)} L${k.L.toFixed(3)} C${k.C.toFixed(3)} h${k.h.toFixed(0)}`; };

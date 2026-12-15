// Offline stats from measure-edges.json raw profiles (css px from the edge; + is inside). Per edge: baseline = median gray at 2..4 css px either side;
// extremum = the largest |deviation| within +-2.5 css px; polarity lit(+)/shade(-); delta (gray levels 0..255); WCAG contrast of extremum vs baseline;
// FWHM = width (device px) where the deviation is >= half the extremum, linear-interpolated; rise10_90 = device px from 10% to 90% of the extremum on its outer flank.
import fs from 'node:fs';
const m = JSON.parse(fs.readFileSync(new URL('./measure-edges.json', import.meta.url)));
const lin = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
const cr = (a, b) => { const x = lin(a), y = lin(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const med = (a) => { a = [...a].sort((x, y) => x - y); return a[a.length >> 1]; };
const rows = [];
for (const [k, v] of Object.entries(m)) { if (!v) continue; const dpr = +k.match(/dpr(\d)/)[1]; const [theme, , what] = k.split('-'); // key: theme-dprN-name
  for (const e of ['top', 'right', 'left', 'bottom', 'topRight']) { const s = v.raw[e]; const base = med(s.filter(([t]) => Math.abs(t) >= 2 && Math.abs(t) <= 4).map(([, g]) => g));
    const dev = s.map(([t, g]) => [t, g - base]); const near = dev.filter(([t]) => Math.abs(t) <= 2.5); const ex = near.reduce((a, p) => (Math.abs(p[1]) > Math.abs(a[1]) ? p : a), near[0]); const sign = Math.sign(ex[1]) || 1; const half = Math.abs(ex[1]) / 2;
    const i0 = dev.findIndex(([t]) => t === ex[0]); let l = i0, r = i0; while (l > 0 && sign * dev[l][1] >= half) l--; while (r < dev.length - 1 && sign * dev[r][1] >= half) r++;
    const cross = (a, b) => a[0] + (b[0] - a[0]) * ((sign * half - sign * a[1]) / (sign * b[1] - sign * a[1])); const tl = cross(dev[l], dev[l + 1]), tr = cross(dev[r - 1], dev[r]);
    // rise 10-90 on the outer flank (from the left, t increasing, up to the extremum)
    const A = Math.abs(ex[1]); let t10 = null, t90 = null; for (let i = 1; i <= i0; i++) { const a = sign * dev[i - 1][1], b = sign * dev[i][1]; if (t10 === null && a < 0.1 * A && b >= 0.1 * A) t10 = dev[i - 1][0] + (dev[i][0] - dev[i - 1][0]) * ((0.1 * A - a) / (b - a)); if (t10 !== null && t90 === null && a < 0.9 * A && b >= 0.9 * A) t90 = dev[i - 1][0] + (dev[i][0] - dev[i - 1][0]) * ((0.9 * A - a) / (b - a)); }
    rows.push({ theme, dpr, what, edge: e, pol: sign > 0 ? 'lit' : 'shade', delta: +ex[1].toFixed(1), base: +base.toFixed(1), contrast: +cr(base + ex[1], base).toFixed(2), fwhmDev: +((tr - tl) * dpr).toFixed(2), riseDev: t10 !== null && t90 !== null ? +((t90 - t10) * dpr).toFixed(2) : null }); } }
console.log('theme dpr what  edge     pol   delta  base  contrast fwhm(dev px) rise10-90(dev px)');
for (const r of rows.sort((a, b) => a.what.localeCompare(b.what) || a.edge.localeCompare(b.edge) || a.dpr - b.dpr || a.theme.localeCompare(b.theme))) console.log(r.theme.padEnd(5), r.dpr, r.what.padEnd(5), r.edge.padEnd(9), r.pol.padEnd(5), String(r.delta).padStart(6), String(r.base).padStart(6), String(r.contrast).padStart(6), String(r.fwhmDev).padStart(8), String(r.riseDev).padStart(8));
fs.writeFileSync(new URL('./measure-edges-stats.json', import.meta.url), JSON.stringify(rows, null, 1));

// ─── AMBER ICON CANDIDATES (owner 12/16 02:26: "on light theme amber icons showing as brown"; docs/audits/2026-12-16_AMBER_ICON.md) ───────────────────────
// usage (from hostv2/, through pwslot): ./scripts/pwslot.sh node review-artifacts/amber-icon/amberIconCandidates.mjs --dist dist
// CANDIDATES ONLY, nothing here ships. One build is served with `vite preview` on a free port; each treatment is a style override on the amber tile's icon
// (html[data-cand]), the label is left as shipped. Light, plan tile and rail tile at 1440, plan tile at 390, each at 1x and 4x, next to the tile's own dot.
//   A  icon #C27000 (3.07:1), label #B06400 + hairline as shipped
//   B  icon the dot's own amber #F0A12E with the 0.5px dark-ink hairline drawn as an outline (drop-shadows of the ink token)
//   C  icon a dark glyph (the ink token) on a small amber dome (the dot recipe: --neu-dot-needs + --neu-dot-bead), a lit bead
//   D  current: #B06400 (the shipped amber ink)
//   E  neutral steel (the ink lists emptied: the tile before the amber ink)
//   F  icon in the normal tile ink (only the dot and the lip carry amber)
// The LABEL is whatever the build ships (owner 12/16 02:41: normal tile ink on light, no hairline). The plain-tile crops are written as before-<scene>-<dpr>x.png (W: the label as it WAS, amber with the 0.5px hairline, reproduced by override) and after-<scene>-<dpr>x.png (D: the build as it ships).
// Writes comparison.png (one screen: every treatment x every tile, 1x and 4x, with the measured table) and measurements.json. Open and read them.
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { VPS, open, toPlan } from '../../e2e/dotDomeFixture.mjs';
import { HOSTV2_BASE } from '../../deployBase.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url)); const ROOT = path.resolve(HERE, '../..');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const DIST = path.resolve(ROOT, arg('dist', 'dist')), OUT = path.resolve(ROOT, arg('out', 'review-artifacts/amber-icon'));
const TILE = ':is(.board[data-shell-view="plan"] .yp-row, .srail .srail-g:has(.srail-prog) > .srail-row):is(:has(.yp-st.is-now), [data-before-day]):not(.on, [data-yp-sel], [data-yp-open])';
const N5 = '[data-neu][data-neu][data-neu][data-neu][data-neu]';
const HAIR = 'drop-shadow(0.5px 0 0 var(--neu-c-ink)) drop-shadow(-0.5px 0 0 var(--neu-c-ink)) drop-shadow(0 0.5px 0 var(--neu-c-ink)) drop-shadow(0 -0.5px 0 var(--neu-c-ink))';
const CSS = `
html[data-cand="A"] ${N5} ${TILE} .srail-i{ color:#C27000 !important; }
html[data-cand="B"] ${N5} ${TILE} .srail-i{ color:var(--neu-status-needs) !important; filter:${HAIR}; }
html[data-cand="C"] ${N5} ${TILE} .srail-i{ color:var(--neu-c-ink) !important; background-color:var(--neu-dot-needs) !important; background-image:var(--neu-dot-bead) !important; box-shadow:var(--neu-dot-needs-shadow) !important; border-radius:50%; box-sizing:content-box; padding:5px; margin:-5px; }
html[data-cand="W"] ${N5} ${TILE} :is(.neu-yp-key, .neu-yp-why){ color:var(--neu-status-needs-ink) !important; -webkit-text-stroke:0.5px var(--neu-c-ink) !important; }
html[data-cand="W"] ${N5} ${TILE} .srail-i{ color:var(--neu-status-needs-ink) !important; }
html[data-cand="F"] ${N5} ${TILE} .srail-i{ color:var(--neu-c-ink) !important; }
`;
const TREAT = [['A', 'A  #C27000 icon'], ['B', 'B  amber icon + hairline'], ['C', 'C  dark glyph on amber bead'], ['D', 'D  current #B06400'], ['E', 'E  neutral steel (before)'], ['F', 'F  tile ink icon']];
const freePort = () => new Promise((res) => { const s = net.createServer().listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => res(p)); }); });
const setCand = (page, k) => page.evaluate((c) => { const h = document.documentElement; if (!window.__lists) window.__lists = ['icon', 'text', 'edge'].map((x) => h.getAttribute('data-status-ink-' + x)); const [i, t, e] = window.__lists;
  h.setAttribute('data-cand', c);
  if (c === 'E') { h.setAttribute('data-status-ink-icon', ''); h.setAttribute('data-status-ink-text', ''); h.setAttribute('data-status-ink-edge', ''); } else { h.setAttribute('data-status-ink-icon', i); h.setAttribute('data-status-ink-text', t); h.setAttribute('data-status-ink-edge', e); } }, k);
const settle = async (page) => { await page.evaluate(() => { for (const a of document.getAnimations()) a.cancel(); }); await page.waitForTimeout(250); };

// the numbers, read in the page from computed style: glyph color, its immediate ground, the tile face, the dot; contrast, hue, OKLCH
const measure = (sel) => {
  const cv = document.createElement('canvas'); cv.width = cv.height = 1; const cx = cv.getContext('2d', { willReadFrequently: true });
  const rgb = (c) => { cx.clearRect(0, 0, 1, 1); cx.fillStyle = '#000'; cx.fillStyle = c; cx.fillRect(0, 0, 1, 1); const d = cx.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2]]; };
  const lin = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
  const lum = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const hsl = ([r, g, b]) => { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn; let h = 0; if (d) h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return { h: Math.round(((h * 60) + 360) % 360), s: +(d ? d / (1 - Math.abs(2 * l - 1)) : 0).toFixed(2), l: +l.toFixed(2) }; };
  const oklch = (c) => { const [r, g, b] = c.map(lin); const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s; return { L: +L.toFixed(3), C: +Math.hypot(A, B).toFixed(3), h: Math.round(((Math.atan2(B, A) * 180 / Math.PI) + 360) % 360) }; };
  const face = (el) => { for (let n = el; n; n = n.parentElement) { const c = getComputedStyle(n).backgroundColor; if (!/rgba?\(.*,\s*0\)$|transparent/.test(c)) return rgb(c); } return [255, 255, 255]; };
  const tile = document.querySelector(sel); if (!tile) return null; const ic = tile.querySelector('.srail-i'); const cs = getComputedStyle(ic);
  const dot = rgb(getComputedStyle(tile, '::after').backgroundColor); const fc = face(tile); const glyph = rgb(cs.color);
  const chip = cs.backgroundImage !== 'none' || !/rgba\(.*,\s*0\)|transparent/.test(cs.backgroundColor); const ground = chip ? rgb(cs.backgroundColor) : fc;
  const r = ic.getBoundingClientRect(); const svg = ic.querySelector('path, circle, rect, line, polyline') || ic;
  const key = tile.querySelector('.neu-yp-key'); const tr = tile.getBoundingClientRect();
  return { glyph, ground: chip ? 'chip ' + ground.join(',') : 'tile face', face: fc, dot, glyphVsGround: +ratio(glyph, ground).toFixed(2), glyphVsFace: +ratio(glyph, fc).toFixed(2), dotVsFace: +ratio(dot, fc).toFixed(2),
    hsl: hsl(glyph), dotHsl: hsl(dot), oklch: oklch(glyph), dotOklch: oklch(dot), filter: cs.filter === 'none' ? '' : 'hairline', strokeW: getComputedStyle(svg).strokeWidth, iconBox: [Math.round(r.width * 10) / 10, Math.round(r.height * 10) / 10], tileBox: [Math.round(tr.width), Math.round(tr.height)],
    labelColor: key ? rgb(getComputedStyle(key).color) : null };
};

const compose = async (browser, cells, rows, file) => {
  const ctx = await browser.newContext({ deviceScaleFactor: 1 }); const page = await ctx.newPage();
  const img = (b, h) => b ? `<img src="data:image/png;base64,${b.toString('base64')}" style="height:${h}px">` : '<i style="color:#888">n/a</i>';
  const head = cells.map((c) => `<th>${c.name}</th>`).join('');
  const body = rows.map((r) => `<tr><td class="l">${r.label}<br><span>${r.num}</span></td>${r.cells.map((c) => `<td>${img(c.x1, c.h1)} ${img(c.x4, c.h4)}</td>`).join('')}</tr>`).join('');
  await page.setContent(`<body style="margin:0;background:#2b2e33;color:#fff;font:12px/1.35 system-ui"><style>table{border-collapse:collapse}td,th{padding:8px 10px;border-bottom:1px solid #444;vertical-align:middle}td.l{width:210px;font-weight:700}td.l span{font-weight:400;color:#cbd}th{font-size:11px;letter-spacing:.06em;color:#aab}img{vertical-align:middle;margin-right:6px}</style><table><tr><th></th>${head}</tr>${body}</table></body>`);
  await page.waitForTimeout(200); await page.locator('table').screenshot({ path: path.join(OUT, file) }); await ctx.close();
};

const main = async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const port = await freePort();
  const child = spawn('npx', ['vite', 'preview', '--port', String(port), '--strictPort', '--host', '127.0.0.1', '--outDir', DIST], { cwd: ROOT, env: { ...process.env, E2E_BASE: '1' }, stdio: 'ignore' });
  for (let i = 0; i < 60; i++) { try { await fetch(`http://127.0.0.1:${port}${HOSTV2_BASE}`); break; } catch { await new Promise((r) => setTimeout(r, 500)); } }
  const browser = await chromium.launch();
  const meas = {}; const shots = {};
  try {
    const SCENES = [['plan1440', 'Your plan tile, 1440', VPS[0], 'plan', 'light'], ['rail1440', 'Rail tile, 1440', VPS[0], 'rail', 'light'], ['plan390', 'Your plan tile, 390', VPS[1], 'plan', 'light']];
    for (const dpr of [1, 4]) for (const [id, , vp, kind, theme] of SCENES) {
      const ctx = await browser.newContext({ bypassCSP: true, deviceScaleFactor: dpr, baseURL: `http://127.0.0.1:${port}${HOSTV2_BASE}` }); const page = await ctx.newPage();
      await page.route('https://e2e-mock.invalid/**', (r) => r.fulfill({ status: 200, json: { ok: true } }));
      await open(page, vp, theme); await toPlan(page, vp); await page.addStyleTag({ content: CSS });
      const sel = kind === 'plan' ? '.board[data-shell-view="plan"] .yp-row:is([data-before-day], :has(.yp-st.is-now))' : '.srail .srail-g:has(.srail-prog) > .srail-row:is([data-before-day], :has(.yp-st.is-now))';
      if (!(await page.locator(sel).count())) { console.log('NO AMBER TILE for', id); await ctx.close(); continue; }
      const tile = page.locator(sel).first();
      await setCand(page, 'W'); await settle(page); fs.writeFileSync(path.join(OUT, `before-${id}-${dpr}x.png`), await tile.screenshot());
      for (const [k] of TREAT) {
        await setCand(page, k); await settle(page);
        shots[`${id}|${k}|${dpr}`] = await tile.screenshot();
        if (k === 'D') fs.writeFileSync(path.join(OUT, `after-${id}-${dpr}x.png`), shots[`${id}|${k}|${dpr}`]);
        if (dpr === 1) meas[`${id}|${k}`] = await page.evaluate(measure, sel);
      }
      await ctx.close();
    }
    // dark must not move: the shipped amber ink, dark, plan tile 1440 (the candidate overrides are light-only here; this is the read of what dark does today)
    { const ctx = await browser.newContext({ deviceScaleFactor: 1, baseURL: `http://127.0.0.1:${port}${HOSTV2_BASE}` }); const page = await ctx.newPage();
      await page.route('https://e2e-mock.invalid/**', (r) => r.fulfill({ status: 200, json: { ok: true } }));
      await open(page, VPS[0], 'dark'); await toPlan(page, VPS[0]); meas.dark = await page.evaluate(measure, '.board[data-shell-view="plan"] .yp-row:is([data-before-day], :has(.yp-st.is-now))'); await ctx.close(); }
    fs.writeFileSync(path.join(OUT, 'measurements.json'), JSON.stringify(meas, null, 1));
    const fmt = (m) => m ? `glyph ${m.glyphVsGround}:1 vs ${m.ground}<br>HSL ${m.hsl.h}° s${m.hsl.s} l${m.hsl.l} · OKLCH L${m.oklch.L} C${m.oklch.C}<br>(dot L${m.dotOklch.L} C${m.dotOklch.C}) stroke ${m.strokeW} icon ${m.iconBox.join('x')}` : '';
    const rows = TREAT.map(([k, label]) => ({ label, num: fmt(meas[`plan1440|${k}`]), cells: SCENES.filter(([id]) => shots[`${id}|D|1`]).map(([id]) => ({ x1: shots[`${id}|${k}|1`], x4: shots[`${id}|${k}|4`], h1: 96, h4: 150 })) }));
    await compose(browser, SCENES.filter((s) => shots[`${s[0]}|D|1`]).map((s) => ({ name: s[1] + ' (1x, then 4x)' })), rows, 'comparison.png');
    console.log('MEAS', JSON.stringify(Object.fromEntries(Object.entries(meas).filter(([k]) => k.startsWith('plan1440') || k === 'dark').map(([k, m]) => [k, m && { glyph: m.glyph, ground: m.ground, vsGround: m.glyphVsGround, vsFace: m.glyphVsFace, hsl: m.hsl, oklch: m.oklch, dotOklch: m.dotOklch, strokeW: m.strokeW, icon: m.iconBox, tile: m.tileBox }]))));
    fs.writeFileSync(path.join(OUT, 'comparison-note.txt'), 'see comparison.png, measurements.json\n');
  } finally { await browser.close(); child.kill(); }
};
main().catch((e) => { console.error(e); process.exit(1); });

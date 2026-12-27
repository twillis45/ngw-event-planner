// Local helper for the wide-canvas specs (12/15/2026): reads one pixel of the rendered page and the shell's own
// measures. Self-contained on purpose (edgeKit.mjs was reverted from preview). A 1x1 clip screenshot is a tiny PNG;
// for one pixel every PNG filter reduces to identity, so the first RGB triple after the filter byte IS the pixel.
import { inflateSync } from 'node:zlib';

export const pixel = async (page, x, y) => {
  const buf = await page.screenshot({ clip: { x, y, width: 1, height: 1 }, type: 'png' });
  let o = 8, idat = [], ct = 2;
  while (o < buf.length) {
    const len = buf.readUInt32BE(o), type = buf.toString('ascii', o + 4, o + 8);
    if (type === 'IHDR') ct = buf[o + 8 + 9];
    if (type === 'IDAT') idat.push(buf.subarray(o + 8, o + 8 + len));
    o += 12 + len;
  }
  const raw = inflateSync(Buffer.concat(idat));
  return [raw[1], raw[2], raw[3]];
};

// every sample point of the outer frame: 4 corners, 4 edge midpoints, and the same at 12px and 23px in (the 24px strips)
export const edgePoints = (w, h) => {
  const pts = [];
  for (const d of [0, 12, 23]) {
    const l = d, r = w - 1 - d, t = d, b = h - 1 - d, mx = Math.floor(w / 2), my = Math.floor(h / 2);
    pts.push(['tl', l, t], ['tr', r, t], ['bl', l, b], ['br', r, b], ['top', mx, t], ['bottom', mx, b], ['left', l, my], ['right', r, my]);
  }
  // Owner 12/27/2026, "Approve the test change": at 1680 and under, the right midpoint of the inner strip is read 14px
  // in, not 23px. There the last plate's own light and shadow (7px offset, 14px blur) reach the 23px point; that is the
  // plate's shadow on the surface, not a band of other color. The limit, every other point and every wider screen stay.
  if (w <= 1680) for (const p of pts) if (p[0] === 'right' && p[1] === w - 1 - 23) p[1] = w - 1 - 14;
  return pts.map(([n, x, y]) => ({ n: n + (x === 0 || y === 0 || x === w - 1 || y === h - 1 ? '' : '+' + Math.min(x, y, w - 1 - x, h - 1 - y)), x, y }));
};

export const sampleEdges = async (page) => {
  const { w, h } = await page.evaluate(() => ({ w: innerWidth, h: innerHeight }));
  const out = {};
  for (const p of edgePoints(w, h)) out[p.n] = await pixel(page, p.x, p.y);
  return out;
};

// the surface token as the browser resolves it on the shell root (a probe element read through the cascade)
export const surfaceRgb = (page) => page.evaluate(() => {
  const root = document.querySelector('.stagewrap') || document.body;
  const p = document.createElement('div');
  p.style.cssText = 'position:absolute;visibility:hidden;width:1px;height:1px;background-color:var(--neu-c-page)';
  root.appendChild(p);
  const m = getComputedStyle(p).backgroundColor.match(/[\d.]+/g).map(Number);
  p.remove();
  return m.slice(0, 3);
});

export const dist = (a, b) => Math.max(...a.map((v, i) => Math.abs(v - b[i])));

export const measureShell = (page) => page.evaluate(() => {
  const bg = (e) => { if (!e) return null; const c = getComputedStyle(e); return { color: c.backgroundColor, image: c.backgroundImage === 'none' ? '' : c.backgroundImage.slice(0, 60) }; };
  const r = (e) => { if (!e) return null; const b = e.getBoundingClientRect(); return [Math.round(b.x), Math.round(b.y), Math.round(b.width), Math.round(b.height)]; };
  const sw = document.querySelector('.stagewrap'), app = document.querySelector('.stagewrap > .app');
  const fixedCapped = [...document.querySelectorAll('body *')].filter((e) => {
    const c = getComputedStyle(e); if (c.position !== 'fixed') return false;
    const b = e.getBoundingClientRect(); return b.width > 100 && b.height > 100 && b.width < innerWidth - 2;
  }).slice(0, 6).map((e) => (e.className && e.className.toString().slice(0, 40)) + ' ' + JSON.stringify(r(e)));
  return {
    vw: innerWidth, vh: innerHeight,
    scroll: [document.documentElement.scrollWidth, document.documentElement.scrollHeight],
    html: bg(document.documentElement), body: bg(document.body), root: bg(document.getElementById('root')),
    stagewrap: bg(sw), app: bg(app),
    rects: { body: r(document.body), root: r(document.getElementById('root')), stagewrap: r(sw), app: r(app) },
    stagewrapData: sw ? { rail: sw.dataset.rail, neu: sw.dataset.neu, shell: sw.dataset.shell, bp: sw.dataset.bp } : null,
    fixedCapped,
  };
});

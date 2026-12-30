// ─── SHARED BY everyStatusMarkIsCarved.spec.mjs AND scripts/dotSideBySide.mjs: the seeded plan, how to reach each scene, and how to find every status dot ───
import fs from 'node:fs';
import { expect, goToStage, openSectionByName } from './fixtures.mjs';
import { bootDay } from './theDayParityFixture.mjs';

export { openSectionByName };
export const VPS = [{ name: 'D', width: 1440, height: 900 }, { name: 'P', width: 390, height: 844 }];
export const AT = '2026-12-15T10:00:00';
const DAY = (id, d, extra = {}) => ({ id, week: 'This month', task: 'Step ' + id, done: false, leadDays: d, ...extra });
const g = (n, rsvp) => ({ id: 'g' + n, name: 'Guest Number' + n, rsvp, email: 'g' + n + '@example.com' });
// A plan the day before its event (12/16): venue and date are settled (done tiles), steps are late (amber), guests and the rest are still open.
export const EVENT = {
  id: 'e2e-dot-dome', name: 'Dot dome plan', type: 'Cookout', honoree: 'Todd', createdAt: '2026-11-20', date: '2026-12-16', startTime: '15:00', startTimeSource: 'host',
  venue: 'The back yard', venueAddress: '12 Oak Ln, Springfield, VA 22150', guestMode: 'list', guestCount: 12, guestEstimate: 12, guestCountSource: 'host',
  guests: Array.from({ length: 12 }, (_, i) => g(i, i < 7 ? 'Yes' : 'Pending')), vendors: [], budget: [{ id: 'food', category: 'Food', budgeted: 600, actual: 150 }],
  timeline: [DAY('a1', -5), DAY('a2', -4), DAY('a3', -3), DAY('b1', -1), DAY('c1', 0), DAY('h1', -9, { done: true })],
};
export const SHOTS = new URL('../review-artifacts/dot-dome/', import.meta.url).pathname;
fs.mkdirSync(SHOTS, { recursive: true });

export const open = async (page, vp, theme, event = EVENT) => {
  await bootDay(page, vp, { at: AT, event, theme });
  const go = page.locator('[data-neu-calm-go]'); if (await go.count()) await go.first().click();
  await page.waitForTimeout(300);
};
// goToStage reads which navigation is up (tabs, or the side view's places: an upright iPad has no dock, owner 12/26/2026), so no width is assumed here.
export const toPlan = async (page) => {
  await goToStage(page, 'Your plan');
  await page.waitForTimeout(700);
};

// ─── HOW A DOT IS READ FROM PIXELS, AND WHAT IT MUST CLEAR (moved here from everyStatusMarkIsCarved.spec.mjs 12/25/2026 so a second spec reads a dot the same way) ───
// Owner 12/15/2026 12:46, "every status dot is a dome": a dot's BODY (mean of the disc inside 0.78R) and its EDGE (the rim ring) are read from a 4x pixel crop,
// not from the token's flat color. The floors are held once, here: the rim reads 3:1 against its tile (WCAG 1.4.11), the body 3:1, the needs-you amber body 1.5
// (a bead's lit and shaded halves average toward the tile; the rim carries the contrast).
export const DOT_EDGE_MIN = 3;
export const DOT_BODY_MIN = { needs: 1.5, other: 3 };
// THE CARVE, FROM PIXELS: the floor's ring between the glyph and the rim (0.68R to 0.80R), its top-left third against its bottom-right third.
// The band stops at 0.80R because the 1.4px rim of a 14px mark starts there (7px - 1.4px = 5.6px). It ran to 0.82R until 12/30/2026 and took rim pixels,
// which are the state's ring color and not the carve: the sidebar's light done mark read 0.036 against the 0.04 floor. The floor is unchanged.
export const carveFn = async ([b64, w, h]) => {
  const bin = atob(b64); const u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
  const img = await createImageBitmap(new Blob([u8], { type: 'image/png' }));
  const cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height; const cx = cv.getContext('2d', { willReadFrequently: true }); cx.drawImage(img, 0, 0);
  const d = cx.getImageData(0, 0, img.width, img.height).data; const R = Math.min(img.width, img.height) / 2;
  const lum = (i) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(d[i]) + 0.7152 * f(d[i + 1]) + 0.0722 * f(d[i + 2]); };
  const tl = [0, 0], br = [0, 0];
  for (let y = 0; y < img.height; y++) for (let x = 0; x < img.width; x++) {
    const dx = x + 0.5 - img.width / 2, dy = y + 0.5 - img.height / 2, r = Math.hypot(dx, dy), t = ((dx + dy) / Math.SQRT2) / R;
    if (r < 0.68 * R || r > 0.8 * R || Math.abs(t) < 0.45) continue;
    const a = t < 0 ? tl : br; a[0] += lum((y * img.width + x) * 4); a[1]++;
  }
  return br[0] / br[1] - tl[0] / tl[1];
};
// The top-left third of the disc against its bottom-right third, the mean color, and the rim ring's mean color, from a 4x screenshot of the dot.
export const pixelsFn = async ([b64, w, h]) => {
  const bin = atob(b64); const u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
  const img = await createImageBitmap(new Blob([u8], { type: 'image/png' }));
  const cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height; const cx = cv.getContext('2d', { willReadFrequently: true }); cx.drawImage(img, 0, 0);
  const d = cx.getImageData(0, 0, img.width, img.height).data; const S = img.width / w; const R = (Math.min(w, h) * S) / 2; const cxp = img.width / 2, cyp = img.height / 2;
  const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
  const acc = () => [0, 0, 0, 0]; const add = (a, i) => { a[0] += d[i]; a[1] += d[i + 1]; a[2] += d[i + 2]; a[3]++; }; const mean = (a) => [a[0] / a[3], a[1] / a[3], a[2] / a[3]];
  const tl = acc(), br = acc(), all = acc(), edge = acc();
  for (let y = 0; y < img.height; y++) for (let x = 0; x < img.width; x++) {
    const dx = x + 0.5 - cxp, dy = y + 0.5 - cyp, r = Math.hypot(dx, dy), i = (y * img.width + x) * 4;
    if (r > 0.97 * R) continue;
    if (r > 0.78 * R) { add(edge, i); continue; }
    add(all, i); const t = ((dx + dy) / Math.SQRT2) / R;
    if (t < -0.33) add(tl, i); else if (t > 0.33) add(br, i);
  }
  const m = mean(all);
  const hue = (c) => { const [r, g, b] = c.map((v) => v / 255); const mx = Math.max(r, g, b), mn = Math.min(r, g, b); if (mx === mn) return 0; const dd = mx - mn; const h2 = mx === r ? ((g - b) / dd) % 6 : mx === g ? (b - r) / dd + 2 : (r - g) / dd + 4; return (h2 * 60 + 360) % 360; };
  return { delta: lum(mean(tl)) - lum(mean(br)), mean: m, hue: hue(m), edge: mean(edge) };
};
export const rgbaFn = (c) => { const cv = document.createElement('canvas'); cv.width = cv.height = 1; const cx = cv.getContext('2d', { willReadFrequently: true }); cx.fillStyle = '#000'; cx.fillStyle = c; cx.fillRect(0, 0, 1, 1); const d = cx.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2]]; };
export const lumOf = ([r, g, b]) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
export const ratio = (a, b) => { const x = lumOf(a), y = lumOf(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };


// The app's own CSP blocks decoding in its page, so the pixels are read in a blank tab of the same context.
export const labTab = async (page) => page.context().pages().find((p) => p.url() === 'about:blank') || await page.context().newPage();
export const readDotPixels = async (page, box) => {
  const lab = await labTab(page);
  const png = await page.screenshot({ clip: { x: box.x, y: box.y, width: box.w, height: box.h } });
  return lab.evaluate(pixelsFn, [png.toString('base64'), box.w, box.h]);
};

// Everything that draws a status dot, read in the page. `state` is the shared vocabulary (statusLegend STATUS): done / needs / now / open.
// A pseudo-element dot is positioned absolutely by its host (top/right + size), so its box is the host's padding box plus those offsets.
// `extra` = [{ kind, state, sel, pseudo }]: more dots read the same way (a spec for one page's dot names it; nothing is copied).
export const collect = (extra = []) => {
  const vis = (e) => e.getClientRects().length > 0;
  const tileState = (row) => (row.hasAttribute('data-before-day') || row.querySelector('.yp-st.is-now')) ? 'needs' : row.querySelector('.yp-st.is-done') ? 'done' : row.querySelector('.yp-st.is-open') ? 'open' : null;
  const out = [];
  const tileBg = (el) => { for (let n = el; n; n = n.parentElement) { const c = getComputedStyle(n).backgroundColor; if (!/rgba?\(.*,\s*0\)$|transparent/.test(c)) return c; } return 'rgb(255,255,255)'; };
  const push = (kind, state, el, pseudo) => {
    const cs = getComputedStyle(el, pseudo || null); const r = el.getBoundingClientRect(); let box = null;
    if (!pseudo) box = { x: r.x, y: r.y, w: r.width, h: r.height };
    else if (cs.position === 'absolute' && parseFloat(cs.width) > 0) {
      const w = parseFloat(cs.width), h = parseFloat(cs.height); const top = parseFloat(cs.top);
      const x = cs.right !== 'auto' ? r.right - parseFloat(getComputedStyle(el).borderRightWidth) - parseFloat(cs.right) - w - parseFloat(cs.marginRight) : r.left + el.clientLeft + parseFloat(cs.left) + parseFloat(cs.marginLeft);
      const m = new DOMMatrix(cs.transform);   // a dot centered with translate(-50%) is drawn that far off its offsets; its margin pushes it off them too
      // the browser paints a box this small on whole CSS px, then moves it by its transform: a crop at the layout's own fraction of a px samples the tile
      // where the rim should be (a tile 71.7px wide put its open dot's crop 0.7px off the painted dot; 12/27/2026)
      box = { x: Math.round(x) + m.e, y: Math.round(r.top + el.clientTop + top + parseFloat(cs.marginTop)) + m.f, w, h };
    }
    // a sheet or a plate can sit over a dot that is still in the page: only a dot the eye can reach (the topmost thing at its center) is read from pixels
    const hit = !!box && (() => { const t = document.elementFromPoint(box.x + box.w / 2, box.y + box.h / 2); return !!t && (t === el || el.contains(t)); })();
    if (box && !hit) box = null;
    // a lit key's own LED (the light whose parent is the key) is not a status mark; every other light is, and must wear its glyph
    const keyLed = el.matches('.neu-light.is-now') && !!el.parentElement && el.parentElement.matches('.neu-af-cta, .neu-key.is-lit');
    out.push({ kind, state, keyLed, pseudo: pseudo || '', style: el.getAttribute('style') || '', bgImage: cs.backgroundImage, shadow: cs.boxShadow, tile: tileBg(el), box });
  };
  for (const row of document.querySelectorAll('.board[data-shell-view="plan"] .yp-row, .srail .srail-g:has(.srail-prog) > .srail-row')) {
    if (!vis(row)) continue; const s = tileState(row); if (s) push(row.closest('.srail') ? 'rail-tile' : 'plan-tile', s, row, '::after');
  }
  const LIGHT = { 'is-done': 'done', 'is-needs': 'needs', 'is-late': 'late', 'is-now': 'now', 'is-open': 'open' };
  for (const el of document.querySelectorAll('.neu-light')) { if (!vis(el)) continue; const c = Object.keys(LIGHT).find((k) => el.classList.contains(k)); if (c) push('light', LIGHT[c], el); }
  const LG = { 'is-now': 'needs', 'is-open': 'open', 'is-done': 'done' };
  for (const lg of document.querySelectorAll('.srail-lg')) { const c = Object.keys(LG).find((k) => lg.classList.contains(k)); const d = lg.querySelector('.srail-lgdot'); if (c && d && vis(d)) push('legend', LG[c], d); }
  for (const m of document.querySelectorAll('.mark.s-done, .row.step[data-late] .mark')) if (vis(m)) push('plate-mark', m.classList.contains('s-done') ? 'done' : 'needs', m);
  for (const m of document.querySelectorAll('.gk.gk-v2 .step .mark.s-now')) if (vis(m)) push('plate-mark', 'now', m, '::before');
  for (const x of extra) for (const el of document.querySelectorAll(x.sel)) if (vis(el)) push(x.kind, x.state, el, x.pseudo);
  const tok = {}; for (const k of ['done', 'needs', 'late', 'now']) { const p = document.createElement('i'); p.style.cssText = 'position:fixed;background:var(--neu-status-' + (k === 'late' ? 'needs' : k) + ')'; document.body.appendChild(p); tok[k] = getComputedStyle(p).backgroundColor; p.remove(); }
  // what each state's face and carve compute to on this page, so a mark is compared with the recipe and not with a copy of it
  const ref = {}; for (const k of ['done', 'needs', 'late', 'now', 'open']) { const p = document.createElement('i'); p.style.cssText = `position:fixed;background-image:var(--neu-dot-${k}-face);box-shadow:var(--neu-dot-${k === 'late' ? 'needs' : k}-shadow)`; document.body.appendChild(p); const c = getComputedStyle(p); ref[k] = { face: c.backgroundImage, shadow: c.boxShadow }; p.remove(); }
  const cs = getComputedStyle(document.querySelector('[data-neu]'));
  return { dots: out, tok, ref, size: parseFloat(cs.getPropertyValue('--neu-dot-mark-size')), minDelta: parseFloat(cs.getPropertyValue('--neu-dot-min-delta')) };
};


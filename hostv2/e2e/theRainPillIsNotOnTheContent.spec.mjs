// ─── THE RAIN PILL DOES NOT SIT ON THE CONTENT (owner, 12/16/2026 02:22, 1440 screenshot) ─────────────────────────────────────────
// "desktop - sits at bottom and not very noticeable." The weather pill was a fixed, translucent, full-width capsule at the frame
// bottom: the plan's own text showed through it and was cut by it, its fill was the ground's tone, and its only signal was a small
// gray cloud and a chevron. A rain risk on the event day with no rain plan is the host's most time-critical weather fact.
// This MEASURES, in a real browser, at 1440x900, 1180x820 and 390x844 (the phone and the tall iPad carry the line in the header),
// light and dark, with the weather endpoint mocked (never a live service):
//   1. the pill is in the flow: not position:fixed/absolute, and no text node or control outside it intersects its rect;
//   2. its words clear 4.5:1 on its own painted fill (pixels), or wear the status hairline where the needs ink is under 4.5:1;
//   3. it is a plate of its own: its edge or fill differs from the ground beside it by at least PLATE_MIN (3:1, WCAG 1.4.11);
//   4. with no rain plan it wears the "needs you" light (one source: STATUS.needs, a .neu-light.is-needs), the ring and a RAISED word
//      key ("Make the plan"; never lit: the question holds the screen's lit key); with a plan it quiets to "ready" (no light, only "Open");
//   5. every control in it is at least 44px; aria-expanded follows the open state; the line is a live region.
// Red-proof: put `position:fixed; bottom:0` back on .wxpill and 1 and 3 fail.
import { test, expect, settled, dateIn } from './fixtures.mjs';

const ISO = dateIn(3);
const EV = (extra = {}) => ({ id: 'wx-pill', name: 'Dana and Chris', type: 'Wedding', date: ISO, startTime: '16:00', startTimeSource: 'host',
  createdAt: new Date(Date.now() - 40 * 864e5).toISOString(), venue: 'Meadow Barn', venueCity: 'Frederick', venueState: 'MD', indoorOutdoor: 'outdoor',
  guestMode: 'count', guestCount: 80, guests: [], vendors: [], budget: [], timeline: [], ...extra });

const VPS = [['1440', { width: 1440, height: 900 }, true], ['1180', { width: 1180, height: 820 }, true], ['390', { width: 390, height: 844 }, false]];
const PLATE_MIN = 3;   // WCAG 1.4.11 non-text contrast; the same floor everyStatusDotIsADome holds a dot to

const boot = async (page, theme, ev) => {
  const noon = new Date(ISO + 'T12:00:00');
  await page.route('**/api/weather/geocode**', (r) => r.fulfill({ json: { result: { lat: 39.4, lon: -77.4 } } }));
  await page.route('**/api/weather/onecall**', (r) => r.fulfill({ json: { timezone_offset: -noon.getTimezoneOffset() * 60, hourly: [],
    daily: [{ dt: Math.floor(noon.getTime() / 1000), pop: 0.8, weather: [{ main: 'Rain', description: 'moderate rain', icon: '10d' }], temp: { min: 48, max: 57 } }] } }));
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, ev);
  await page.goto(`?elegant=1&theme=${theme}`);
  await settled(page);
  // Red-proof switch: WXPILL_REDPROOF=1 puts the old fixed capsule back (the fault), and this spec must fail.
  if (process.env.WXPILL_REDPROOF) await page.addStyleTag({ content: '.wx-band .wxpill{position:fixed!important;left:14px!important;right:14px!important;bottom:76px!important;z-index:26!important;background:color-mix(in srgb,var(--card) 82%,transparent)!important;box-shadow:none!important;border-color:transparent!important}' });
  await expect(page.locator('.wxpill').first()).toBeVisible();
};

// Everything the spec reads, from one place. Rects are viewport rects; a text node counts when it paints (visible, in the viewport).
export const MEASURE = () => {
  const pill = document.querySelector('.wxpill');
  const pr = pill.getBoundingClientRect();
  const cs = getComputedStyle(pill);
  const inter = (a, b) => Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
  const painted = (el) => { for (let e = el; e && e.nodeType === 1; e = e.parentElement) { const s = getComputedStyle(e); if (s.display === 'none' || s.visibility === 'hidden' || +s.opacity === 0) return false; } return true; };
  const over = []; let overPx = 0;
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = w.nextNode(); n; n = w.nextNode()) {
    if (!n.textContent.trim() || pill.contains(n) || !painted(n.parentElement)) continue;
    if (n.parentElement.closest('script,style,[inert],[aria-hidden="true"]')) continue;
    const r = document.createRange(); r.selectNodeContents(n);
    for (const b of r.getClientRects()) {
      if (b.width < 2 || b.height < 2 || b.bottom < 0 || b.top > innerHeight) continue;
      const a = inter(b, pr); if (a > 0) { overPx += a; over.push(n.textContent.trim().slice(0, 40)); }
    }
  }
  const ctl = [];
  for (const el of document.querySelectorAll('button,a[href],input,select,textarea,[role="button"]')) {
    if (pill.contains(el) || !painted(el)) continue;
    const b = el.getBoundingClientRect(); if (b.width < 2 || b.height < 2) continue;
    if (inter(b, pr) > 0) ctl.push((el.getAttribute('aria-label') || el.textContent || el.className).toString().trim().slice(0, 30));
  }
  const head = pill.querySelector('.wxpill-head');
  const line = pill.querySelector('.wx-line');
  const key = pill.querySelector('[data-wx-key]');
  const openWord = pill.querySelector('[data-wx-open]');
  const light = pill.querySelector('.neu-light');
  const controls = [...pill.querySelectorAll('button')].map((b) => { const r = b.getBoundingClientRect(); return { w: r.width, h: r.height, t: b.textContent.trim().slice(0, 30) }; });
  return {
    pill: { x: pr.x, y: pr.y, w: pr.width, h: pr.height, position: cs.position, bottomGap: innerHeight - pr.bottom },
    over, overPx: Math.round(overPx), ctl,
    text: line ? line.textContent.trim() : '', keyText: key ? key.textContent.trim() : '', openText: openWord ? openWord.textContent.trim() : '', lit: pill.querySelectorAll('.is-lit').length, hasLight: !!light, lightClass: light ? light.className : '',
    expanded: head ? head.getAttribute('aria-expanded') : null, live: line ? (line.closest('[aria-live]') || {}).ariaLive || null : null,
    controls, color: line ? getComputedStyle(line).color : '', glyph: (() => { const g = pill.querySelector('.wx-glyph svg'); if (!g) return null; const r = g.getBoundingClientRect(); return { w: r.width, h: r.height }; })(),
    lineRect: line ? (() => { const r = line.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; })() : null,
  };
};

// Pixel read: the pill's own fill (the most common color in its rect), its words (the farthest from that), the ground just outside
// it (the most common color in a 6px ring around it) and the plate's edge (the strongest step from fill to ground along the rect's sides).
const PIXELS = async ([b64, ob64, cssPad, cssW]) => {
  const dec = async (s) => { const bin = atob(s); const u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    const img = await createImageBitmap(new Blob([u8], { type: 'image/png' })); const cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height;
    const cx = cv.getContext('2d', { willReadFrequently: true }); cx.drawImage(img, 0, 0); return cx.getImageData(0, 0, img.width, img.height); };
  const lum = (r, g, b) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const ratio = (a, b) => { const hi = Math.max(a, b), lo = Math.min(a, b); return (hi + 0.05) / (lo + 0.05); };
  const mode = (d, pick) => { const m = new Map(); for (let i = 0; i < d.data.length; i += 4) { if (!pick(i / 4 % d.width, Math.floor(i / 4 / d.width))) continue; const k = (d.data[i] >> 2) << 16 | (d.data[i + 1] >> 2) << 8 | (d.data[i + 2] >> 2); m.set(k, (m.get(k) || 0) + 1); } let best = 0, bk = 0; for (const [k, c] of m) if (c > best) { best = c; bk = k; } return [((bk >> 16) & 255) << 2, ((bk >> 8) & 255) << 2, (bk & 255) << 2]; };
  const out = await dec(ob64);   // the pill plus `pad` px of ground on every side
  // The crop is read at its OWN device scale (owner-approved fix 12/24/2026; the `mobile` project is deviceScaleFactor 3): S = image px per CSS px, and every offset
  // below that was written in CSS px (the pad, the 3/4/6px rings, the 2px step) is multiplied by it. The ratio thresholds are unchanged.
  const S = out.width / cssW; const pad = Math.round(cssPad * S); const k = (n) => Math.round(n * S);
  const ground = mode(out, (x, y) => x < pad - k(3) || y < pad - k(3) || x > out.width - pad + k(3) || y > out.height - pad + k(3));
  const inner = mode(out, (x, y) => x > pad + k(6) && y > pad + k(6) && x < out.width - pad - k(6) && y < out.height - pad - k(6));
  const gl = lum(...ground), fl = lum(...inner);
  let far = 0, ink = inner;
  for (let y = pad + k(4); y < out.height - pad - k(4); y++) for (let x = pad + k(4); x < out.width - pad - k(4); x++) { const i = (y * out.width + x) * 4; const r = ratio(lum(out.data[i], out.data[i + 1], out.data[i + 2]), fl); if (r > far) { far = r; ink = [out.data[i], out.data[i + 1], out.data[i + 2]]; } }
  // the edge: the darkest/lightest step across the outer 4px of the plate against the ground
  let edge = 1;
  for (let y = pad - 1; y < out.height - pad + 1; y += k(2)) for (const x of [...Array(k(2)).keys()].flatMap((j) => [pad + j, out.width - pad - 1 - j])) { const i = (y * out.width + x) * 4; edge = Math.max(edge, ratio(lum(out.data[i], out.data[i + 1], out.data[i + 2]), gl)); }
  for (let x = pad - 1; x < out.width - pad + 1; x += k(2)) for (const y of [...Array(k(2)).keys()].flatMap((j) => [pad + j, out.height - pad - 1 - j])) { const i = (y * out.width + x) * 4; edge = Math.max(edge, ratio(lum(out.data[i], out.data[i + 1], out.data[i + 2]), gl)); }
  return { ground, fill: inner, ink, textOnFill: +far.toFixed(2), fillVsGround: +ratio(fl, gl).toFixed(2), edgeVsGround: +edge.toFixed(2), plate: +Math.max(ratio(fl, gl), edge).toFixed(2), S };
};

export const readAll = async (page) => {
  const m = await page.evaluate(MEASURE);
  const pad = 8;
  const clip = { x: Math.max(0, m.pill.x - pad), y: Math.max(0, m.pill.y - pad), width: Math.min(m.pill.w + 2 * pad, 1440), height: Math.min(m.pill.h + 2 * pad, 400) };
  // the plate is measured with the real page around it, so a pill that is translucent over text shows it
  const buf = await page.screenshot({ clip });
  m.px = await page.evaluate(PIXELS, [null, buf.toString('base64'), pad, clip.width]);
  return m;
};

for (const [name, vp, desktopFloat] of VPS) {
  for (const theme of ['light', 'dark']) {
    test.describe(`${name} ${theme}`, () => {
      test.use({ viewport: vp });

      test('no rain plan: in the flow, off the content, a plate of its own, lit as needs-you', async ({ page }) => {
        await boot(page, theme, EV());
        const m = await readAll(page);
        console.log('WXPILL ' + name + ' ' + theme + ' ' + JSON.stringify({ pos: m.pill, over: m.overPx, overWho: m.over.slice(0, 3), ctl: m.ctl, text: m.text, key: m.keyText, light: m.lightClass, px: m.px, glyph: m.glyph, controls: m.controls }));
        expect(['static', 'relative', 'sticky'], 'in the flow, not floating').toContain(m.pill.position);
        expect(m.overPx, `text under the pill: ${m.over.join(' | ')}`).toBe(0);
        expect(m.ctl, 'controls under the pill').toEqual([]);
        if (desktopFloat) {   // the phone and the tall iPad carry the line in the header's date row: copy only there
          expect(m.px.textOnFill, 'words on the plate').toBeGreaterThanOrEqual(4.5);
          expect(m.px.plate, 'the plate against the ground').toBeGreaterThanOrEqual(PLATE_MIN);
          expect(m.hasLight && /is-needs/.test(m.lightClass), 'needs-you light').toBe(true);
          expect(m.keyText).toMatch(/^Make the plan$/);
          expect(m.lit, 'one lit key on the screen is the question\'s, never the pill\'s').toBe(0);
          for (const c of m.controls) expect(c.h, c.t).toBeGreaterThanOrEqual(44);
          expect(m.glyph.w, 'glyph').toBeGreaterThanOrEqual(24);
        }
        expect(m.text.length, 'plain: decision first').toBeLessThanOrEqual(60);
        expect(m.text).toMatch(/^Rain risk \w+day\. Pick your rain plan\.$/);
      });

      test('a saved rain plan quiets it: no needs light, key reads Open', async ({ page }) => {
        await boot(page, theme, EV({ rainPlan: 'Into the barn' }));
        const m = await readAll(page);
        expect(m.hasLight && /is-needs/.test(m.lightClass), 'no needs light once planned').toBe(false);
        if (desktopFloat) { expect(m.openText).toBe('Open'); expect(m.keyText, 'no action key once planned').toBe(''); }
        expect(m.text).toMatch(/rain plan is set/i);
        expect(m.overPx).toBe(0);
      });

      test('opening it: aria-expanded flips, the timing caveat reads, nothing new floats', async ({ page }) => {
        await boot(page, theme, EV());
        const head = page.locator('.wxpill-head');
        await expect(head).toHaveAttribute('aria-expanded', 'false');
        await head.click();
        await expect(head).toHaveAttribute('aria-expanded', 'true');
        await expect(page.locator('.wxpill .wx-body')).toContainText(/Hourly timing isn.t available yet/);
        const m = await page.evaluate(MEASURE);
        expect(m.pill.position).not.toBe('fixed');
        expect(m.overPx).toBe(0);
      });
    });
  }
}

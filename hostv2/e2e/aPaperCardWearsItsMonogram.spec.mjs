// ─── A PAPER CARD WEARS ITS MONOGRAM (owner, 12/6/2026: "Add monogram ring";
// the approved "Invite Foil Renders", round 3: v3-ivory-d3-phone.png and
// motion/m2-ivory.html) ──────────────────────────────────────────────────────
// On a gold paper with its title in foil (Ivory: d3; Plum: its gold), the
// plan's monogram sits between the masthead and the title, in the event
// crest's place: a double ring in the thin foil (--foil, option a) and ONE
// letter, the host's initial (lib/hostNameFor monogramFor), in the title foil
// (--foil-title) clipped to the letter. Both wear the same light band (--bx),
// so M2's pass and the tilt move them with the title. The letter reads at 3:1
// or better at the 1st percentile (large text). Forced colors: CanvasText;
// print: the solid label ink. A paper without a title foil keeps the crest;
// a host who turned the crest off (inviteCrest 'off') gets neither.
// Chromium, not Safari. Made-up event; every non-GET request is aborted.
import { test, expect } from '@playwright/test';
import { PNG } from 'pngjs';

const API = 'https://e2e-mock.invalid';
const CODE = 'foil-mono-code-00000001';
const EVENT = (style, extra = {}) => ({
  id: 'cust-foil-mono', rsvpCode: CODE, name: 'Sam’s Winter Cookout', type: 'Cookout', date: '2027-01-16',
  startTime: '17:00', venue: 'Example Yard', venueAddress: '100 Example St', venueCity: 'Springfield', venueState: 'VA',
  hostName: 'Sam Example', inviteStyle: style, guestEstimate: 20, guestMode: 'count', guests: [], vendors: [], budget: [], timeline: [],
  ...extra,
});
const NO_API = 'try { delete window.DeviceOrientationEvent.requestPermission; } catch (e) {} if (window.DeviceOrientationEvent && window.DeviceOrientationEvent.requestPermission) window.DeviceOrientationEvent.requestPermission = undefined;';
const TITLE_STOP = { 'ivory-paper': 'rgb(175, 137, 13)', 'plum-suede': 'rgb(200, 160, 90)' };
const RING_STOP = { 'ivory-paper': 'rgb(132, 99, 16)', 'plum-suede': 'rgb(200, 160, 90)' };

const open = async (page, event, { reduced = true, init } = {}) => {
  await page.emulateMedia({ reducedMotion: reduced ? 'reduce' : 'no-preference' });
  await page.route('**/*', (r) => (r.request().method() === 'GET' ? r.fallback() : r.abort()));
  await page.route(`${API}/**`, (r) => (r.request().method() === 'GET' ? r.fulfill({ status: 404, json: { detail: 'not found' } }) : r.abort()));
  await page.route(`${API}/api/public/invite/${CODE}*`, (r) => (r.request().method() === 'GET'
    ? r.fulfill({ status: 200, json: { ok: true, event } }) : r.abort()));
  if (init) await page.addInitScript(init);
  await page.goto('./?rsvp=' + CODE);
  await expect(page.locator('.inv2-name')).toBeVisible({ timeout: 20000 });
};
const mono = (page) => page.evaluate(() => {
  const m = document.querySelector('.inv2-mono');
  if (!m) return null;
  const v = m.querySelector('.inv2-mono-v');
  const r = m.querySelector('.inv2-mono-ring');
  const cv = getComputedStyle(v); const cr = getComputedStyle(r); const cn = getComputedStyle(document.querySelector('.inv2-name'));
  const order = [...document.querySelectorAll('.inv2-mast, .inv2-mono, .inv2-name')].map((e) => ['inv2-mast', 'inv2-mono', 'inv2-name'].find((c) => e.classList.contains(c)));
  return { count: document.querySelectorAll('.inv2-mono').length, letter: v.textContent, hidden: m.getAttribute('aria-hidden'),
    vImage: cv.backgroundImage, vClip: cv.webkitBackgroundClip || cv.backgroundClip, vFill: cv.webkitTextFillColor, vPos: cv.backgroundPosition,
    rImage: cr.backgroundImage, rMask: cr.webkitMaskImage || cr.maskImage, nPos: cn.backgroundPosition,
    crest: !!document.querySelector('.inv2-face .inv2-crest'), order };
});
const tilt = (page, gamma) => page.evaluate((g) => {
  const e = new Event('deviceorientation'); Object.assign(e, { alpha: 0, beta: 40, gamma: g, absolute: false }); window.dispatchEvent(e);
}, gamma);

for (const style of ['ivory-paper', 'plum-suede']) {
  for (const w of [390, 834]) {
    test(`${style} at ${w}: one ring, the host’s initial in the title foil, the ring in the thin foil, above the title`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: w === 390 ? 844 : 1194 });
      await open(page, EVENT(style));
      const m = await mono(page);
      expect(m, 'the monogram is on the card').not.toBeNull();
      expect(m.count).toBe(1);
      expect(m.letter).toBe('S');
      expect(m.hidden, 'decorative: the title says the name').toBe('true');
      expect(m.order).toEqual(['inv2-mast', 'inv2-mono', 'inv2-name']);
      expect(m.crest, 'the monogram takes the crest’s place on this paper').toBe(false);
      expect(m.vImage).toContain(TITLE_STOP[style]);
      expect(m.vImage.match(/linear-gradient/g).length, 'the light band over the letter').toBeGreaterThanOrEqual(2);
      expect([m.vClip, m.vFill]).toEqual(['text', 'rgba(0, 0, 0, 0)']);
      expect(m.rImage).toContain(RING_STOP[style]);
      expect(m.rMask).toContain('svg');
      expect(m.vPos, 'the letter wears the title’s band').toBe(m.nPos);
    });
  }

  // Measured at 2x (owner 12/26/2026, ruling 6): at 1x the letter is too few pixels for a percentile (127 of them in CI, under the floor).
  test.describe(`${style} at 2x`, () => {
    test.use({ deviceScaleFactor: 2 });
    test(`${style}: the letter reads at 3:1 or better at the 1st percentile`, async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await open(page, EVENT(style));
      await page.waitForTimeout(600);
      const box = page.locator('.inv2-mono-v');
      const shot = PNG.sync.read(await box.screenshot());
      await page.evaluate(() => { const n = document.querySelector('.inv2-mono-v'); for (const [k, v] of [['background', 'none'], ['-webkit-text-fill-color', '#00ff00'], ['color', '#00ff00']]) n.style.setProperty(k, v, 'important'); document.querySelector('.inv2-mono-ring').style.setProperty('visibility', 'hidden', 'important'); document.querySelector('.inv2-mono').style.setProperty('filter', 'none', 'important'); });
      const mask = PNG.sync.read(await box.screenshot());
      const paper = await page.evaluate(() => getComputedStyle(document.querySelector('.inv2-sheet')).getPropertyValue('--stock-paper').trim());
      const P = [1, 3, 5].map((i) => parseInt(paper.slice(i, i + 2), 16));
      const lum = (c) => c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
      const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
      const vals = [];
      for (let i = 0; i < mask.data.length; i += 4) {
        if (mask.data[i] < 40 && mask.data[i + 1] > 215 && mask.data[i + 2] < 40) vals.push(ratio([shot.data[i], shot.data[i + 1], shot.data[i + 2]], P));
      }
      vals.sort((x, y) => x - y);
      expect(vals.length, 'letter pixels found').toBeGreaterThan(150);
      const p1 = vals[Math.floor(vals.length * 0.01)];
      console.log(`${style} monogram letter 1st-percentile contrast ${p1.toFixed(2)}:1 over ${vals.length} pixels`);
      expect(p1).toBeGreaterThanOrEqual(3);
    });
  });
}

test('M2 and tilt move the monogram with the title (one rule)', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page, EVENT('ivory-paper'), { reduced: false, init: NO_API });
  await page.waitForTimeout(2400);
  const rest = await mono(page);
  expect(rest.vPos).toBe(rest.nPos);
  for (const g of [10, 20, 30]) { await tilt(page, g); await page.waitForTimeout(150); }
  await page.waitForTimeout(400);
  const moved = await mono(page);
  expect(moved.vPos).not.toBe(rest.vPos);
  expect(moved.vPos).toBe(moved.nPos);
});

test('no host on the invite: the event name’s first letter', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page, EVENT('plum-suede', { hostName: '', name: 'Lantern Night' }));
  expect((await mono(page)).letter).toBe('L');
});

test('the host turned the crest off: no monogram either', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page, EVENT('ivory-paper', { inviteCrest: 'off' }));
  expect(await mono(page)).toBeNull();
});

test('a paper with no title foil (Taupe) has no monogram', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page, EVENT('taupe-suede'));
  expect(await mono(page)).toBeNull();
});

for (const media of ['forced', 'print']) {
  test(`${media}: the ring and letter are one solid ink`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await open(page, EVENT('ivory-paper'));
    await page.emulateMedia(media === 'forced' ? { forcedColors: 'active' } : { media: 'print' });
    const m = await mono(page);
    const hue = await page.evaluate(() => { const d = document.createElement('i'); d.style.color = 'var(--hue)'; document.querySelector('.inv2-sheet').appendChild(d); const c = getComputedStyle(d).color; d.remove(); return c; });
    expect(m.vImage).toBe('none');
    expect(m.rImage).toBe('none');
    expect(m.vFill).not.toBe('rgba(0, 0, 0, 0)');
    if (media === 'print') expect(m.vFill).toBe(hue);
  });
}

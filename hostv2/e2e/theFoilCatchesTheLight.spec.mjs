// ─── THE FOIL CATCHES THE LIGHT, AS PLANNED (owner, real iPad, 12/6/2026:
// "doesn't show foil effects ... No light movement either"; then "make sure
// we're adhering to what we had actually planned": the approved "Invite Foil
// Renders", round 3) ────────────────────────────────────────────────────────
// On a delivered invite (the guest link, from the server), a paper with foil on:
//   (a) the delivered page wears the same foil as the host's preview;
//   (b) the title is foil: the plan's gradient clipped to the letters, under a
//       light band at --bx (Ivory: d3, owner pick 12/4; Plum: its gold), and its
//       letters read at 3:1 or better at the 1st percentile (large text);
//   (c) M2, the plan's recommended motion: ONE slow pass of the light band,
//       1.6 s, then rest at 52.5% (keyframes --bx 85% to 52.5%, .35 s delay,
//       cubic-bezier(.45,.05,.25,1)); never an endless drift (M3, not
//       recommended);
//   (d) TILT, "our ask, then Apple's": where the browser needs motion
//       permission, a quiet line on the card, "Tap to see the foil catch the
//       light", and ONLY a tap on that line asks; after Allow the band follows
//       the tilt; refused, the light rests. With no permission API, the band
//       follows tilt directly and no line shows;
//   (e) Reduce Motion: still, no line, the foil stays.
// Chromium at the iPad's 834x1194 and a 390 phone, with touch, NOT Safari: the
// real iOS permission prompt is stubbed, not exercised.
// Made-up event; every non-GET request is aborted, nothing is sent.
import { test, expect } from '@playwright/test';
import { PNG } from 'pngjs';

test.use({ viewport: { width: 834, height: 1194 }, hasTouch: true });

const API = 'https://e2e-mock.invalid';
const CODE = 'foil-light-code-0000001';
const ASK = 'Tap to see the foil catch the light';
const EVENT = (style) => ({
  id: 'cust-foil-light', rsvpCode: CODE, name: 'Sam’s Winter Cookout', type: 'Cookout', date: '2027-01-16',
  startTime: '17:00', venue: 'Example Yard', venueAddress: '100 Example St', venueCity: 'Springfield', venueState: 'VA',
  hostName: 'Sam Example', hostNames: 'Sam Example', inviteStyle: style, guestEstimate: 20, guestMode: 'count', guests: [], vendors: [], budget: [], timeline: [],
});
// iOS's shape: a static requestPermission that must be called from a gesture.
const IOS = (answer) => `window.__asked = 0; window.DeviceOrientationEvent.requestPermission = () => { window.__asked += 1; return Promise.resolve(${JSON.stringify(answer)}); };`;
const NO_API = 'try { delete window.DeviceOrientationEvent.requestPermission; } catch (e) {} if (window.DeviceOrientationEvent && window.DeviceOrientationEvent.requestPermission) window.DeviceOrientationEvent.requestPermission = undefined;';

const delivered = async (page, style, { reduced = false, init } = {}) => {
  await page.emulateMedia({ reducedMotion: reduced ? 'reduce' : 'no-preference' });
  await page.route('**/*', (r) => (r.request().method() === 'GET' ? r.fallback() : r.abort()));
  await page.route(`${API}/**`, (r) => (r.request().method() === 'GET' ? r.fulfill({ status: 404, json: { detail: 'not found' } }) : r.abort()));
  await page.route(`${API}/api/public/invite/${CODE}*`, (r) => (r.request().method() === 'GET'
    ? r.fulfill({ status: 200, json: { ok: true, event: EVENT(style) } }) : r.abort()));
  if (init) await page.addInitScript(init);
  await page.goto('./?rsvp=' + CODE);
  await expect(page.locator('.inv2-name')).toBeVisible({ timeout: 20000 });
};
const preview = async (page, style) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.route('**/*', (r) => (r.request().method() === 'GET' ? r.fallback() : r.abort()));
  await page.route(`${API}/**`, (r) => (r.request().method() === 'GET' ? r.fulfill({ status: 200, json: { ok: true } }) : r.abort()));
  await page.addInitScript((ev) => {
    localStorage.clear();
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([ev]));
    localStorage.setItem('ngw-hostv2-last-event', ev.id);
  }, EVENT(style));
  await page.goto('./?rsvp=' + CODE);
  await expect(page.locator('.inv2-name')).toBeVisible({ timeout: 20000 });
};

const foilLook = (page) => page.evaluate(() => {
  const cs = (s, p) => getComputedStyle(document.querySelector(s), p);
  const sheet = document.querySelector('.inv2-sheet');
  return { foil: sheet.getAttribute('data-foil'), paper: sheet.getAttribute('data-paper'),
    rule: cs('.inv2-rule').backgroundImage, mast: cs('.inv2-mast .mr').backgroundImage, diamond: cs('.inv2-mast .mr', '::after').backgroundImage,
    name: cs('.inv2-name').backgroundImage, nameFill: cs('.inv2-name').webkitTextFillColor, label: cs('.inv2-label').color };
});
const light = (page) => page.evaluate(() => {
  const sheet = document.querySelector('.inv2-sheet');
  const s = getComputedStyle(sheet);
  const name = getComputedStyle(document.querySelector('.inv2-name'));
  return { mode: sheet.getAttribute('data-light'), bx: s.getPropertyValue('--bx').trim(),
    anim: s.animationName, dur: s.animationDuration, delay: s.animationDelay, count: s.animationIterationCount, ease: s.animationTimingFunction,
    nameImage: name.backgroundImage, namePos: name.backgroundPosition,
    parts: [...document.querySelectorAll('.inv2-sheet *')].map((el) => getComputedStyle(el).animationIterationCount).filter((c) => c === 'infinite').length };
});
const tilt = (page, gamma) => page.evaluate((g) => {
  const e = new Event('deviceorientation');
  Object.assign(e, { alpha: 0, beta: 40, gamma: g, absolute: false });
  window.dispatchEvent(e);
}, gamma);

for (const style of ['ivory-paper', 'plum-suede']) {
  test(`${style}: the delivered invite wears the same foil as the host’s preview`, async ({ browser }) => {
    const a = await browser.newPage({ viewport: { width: 834, height: 1194 }, hasTouch: true });
    await preview(a, style);
    const want = await foilLook(a);
    await a.close();
    const b = await browser.newPage({ viewport: { width: 834, height: 1194 }, hasTouch: true });
    await delivered(b, style, { reduced: true });
    const got = await foilLook(b);
    await b.close();
    expect(want.foil).toBe('on');
    expect(got).toEqual(want);
  });

  test(`${style}: the title is the plan’s foil, its letters at 3:1 or better at the 1st percentile`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await delivered(page, style, { reduced: true });
    const l = await light(page);
    // Ivory: d3 (#AF890D…); Plum: its gold (#C8A05A…), under the light band.
    expect(l.nameImage).toContain(style === 'ivory-paper' ? 'rgb(175, 137, 13)' : 'rgb(200, 160, 90)');
    expect(l.nameImage.match(/linear-gradient/g).length, 'the light band over the foil').toBeGreaterThanOrEqual(2);
    const clip = await page.evaluate(() => { const c = getComputedStyle(document.querySelector('.inv2-name')); return [c.webkitBackgroundClip || c.backgroundClip, c.webkitTextFillColor]; });
    expect(clip).toEqual(['text', 'rgba(0, 0, 0, 0)']);
    await page.waitForTimeout(600);
    const shot = PNG.sync.read(await page.locator('.inv2-name').screenshot());
    // The same box with the letters painted pure green: which pixels are glyph.
    await page.evaluate(() => { const n = document.querySelector('.inv2-name'); for (const [k, v] of [['background', 'none'], ['-webkit-text-fill-color', '#00ff00'], ['color', '#00ff00'], ['filter', 'none']]) n.style.setProperty(k, v, 'important'); });
    const mask = PNG.sync.read(await page.locator('.inv2-name').screenshot());
    const paper = await page.evaluate(() => getComputedStyle(document.querySelector('.inv2-sheet')).getPropertyValue('--stock-paper').trim());
    const P = [1, 3, 5].map((i) => parseInt(paper.slice(i, i + 2), 16));
    const lum = (c) => c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
    const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
    const vals = [];
    for (let i = 0; i < mask.data.length; i += 4) {
      if (mask.data[i] < 40 && mask.data[i + 1] > 215 && mask.data[i + 2] < 40) vals.push(ratio([shot.data[i], shot.data[i + 1], shot.data[i + 2]], P));
    }
    vals.sort((x, y) => x - y);
    expect(vals.length, 'glyph pixels found').toBeGreaterThan(500);
    const p1 = vals[Math.floor(vals.length * 0.01)];
    console.log(`${style} title 1st-percentile contrast ${p1.toFixed(2)}:1 over ${vals.length} glyph pixels`);
    expect(p1).toBeGreaterThanOrEqual(3);
  });
}

test('M2: one slow pass of the light, 1.6 s, then it rests; never an endless drift', async ({ page }) => {
  await delivered(page, 'ivory-paper', { init: NO_API });
  const a = await light(page);
  expect(a.anim).toBe('inv2-glint');
  expect([a.dur, a.delay, a.count, a.ease]).toEqual(['1.6s', '0.35s', '1', 'cubic-bezier(0.45, 0.05, 0.25, 1)']);
  expect(a.parts, 'no part of the card animates forever (M3 is not the plan)').toBe(0);
  await page.waitForTimeout(2400);
  const b = await light(page);
  expect(b.bx).toBe('52.5%');
  await page.waitForTimeout(800);
  expect((await light(page)).namePos, 'at rest').toBe(b.namePos);
});

test('iOS: a quiet line asks; only a tap on it calls Apple’s prompt; after Allow the band follows the tilt', async ({ page }) => {
  await delivered(page, 'ivory-paper', { init: IOS('granted') });
  const line = page.getByRole('button', { name: ASK });
  await expect(line).toBeVisible();
  // Placed under the title, above the host's message (the plan's render).
  const order = await page.evaluate(() => {
    const n = document.querySelector('.inv2-name'), l = document.querySelector('[data-foil-ask]'), m = document.querySelector('.inv2-msg');
    return [n.compareDocumentPosition(l) & Node.DOCUMENT_POSITION_FOLLOWING, l.compareDocumentPosition(m) & Node.DOCUMENT_POSITION_FOLLOWING].map(Boolean);
  });
  expect(order).toEqual([true, true]);
  await page.locator('.inv2-name').tap();
  await page.locator('.inv2-replies [role="radio"]').first().tap();
  expect(await page.evaluate(() => window.__asked), 'a tap anywhere else does not ask').toBe(0);
  await line.tap();
  await expect.poll(() => page.evaluate(() => window.__asked)).toBe(1);
  await expect(line).toHaveCount(0);
  await tilt(page, -30);
  await expect.poll(async () => (await light(page)).mode).toBe('tilt');
  const left = (await light(page)).bx;
  await tilt(page, 30);
  await expect.poll(async () => (await light(page)).bx).not.toBe(left);
  expect((await light(page)).anim, 'the device steers the band').toBe('none');
});

test('iOS, refused: the line goes and the light rests', async ({ page }) => {
  await delivered(page, 'ivory-paper', { init: IOS('denied') });
  await page.getByRole('button', { name: ASK }).tap();
  await expect(page.getByRole('button', { name: ASK })).toHaveCount(0);
  await page.waitForTimeout(2400);
  const l = await light(page);
  expect(l.bx).toBe('52.5%');
  expect(l.parts).toBe(0);
});

test('no permission API (Android, desktop): no line; the band follows tilt directly', async ({ page }) => {
  await delivered(page, 'plum-suede', { init: NO_API });
  await expect(page.getByRole('button', { name: ASK })).toHaveCount(0);
  await tilt(page, -30);
  await expect.poll(async () => (await light(page)).mode).toBe('tilt');
  const left = (await light(page)).bx;
  await tilt(page, 30);
  await expect.poll(async () => (await light(page)).bx).not.toBe(left);
});

test('Reduce Motion: still, no line, the foil stays', async ({ page }) => {
  await delivered(page, 'ivory-paper', { reduced: true, init: IOS('granted') });
  const a = await light(page);
  expect(a.anim).toBe('none');
  expect(a.bx).toBe('52.5%');
  expect(a.nameImage).toMatch(/linear-gradient/);
  await expect(page.getByRole('button', { name: ASK })).toHaveCount(0);
  await tilt(page, 30);
  await page.waitForTimeout(400);
  expect((await light(page)).bx).toBe('52.5%');
});

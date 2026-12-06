// ─── THE FOIL CATCHES THE LIGHT ON THE GUEST'S iPAD (owner, real iPad, 12/6/2026) ──
// "Doesn't show foil effects ... No light movement either." On a delivered
// invite (the guest link, from the server, not the host's preview), a paper
// with foil on:
//   (a) the delivered page wears the same foil as the host's preview (the
//       rules' gradient, the title's one flat foil ink, the labels' ink);
//   (b) tilting the device moves the light: a deviceorientation event moves
//       --foil-x on the card and the foil's background position with it;
//       where iOS asks for motion permission, it is asked on the guest's
//       first tap, silently, and no button is added;
//   (c) with no motion (none sent, or permission refused) a slow ambient
//       sheen runs on the foil instead;
//   (d) with reduced motion nothing moves, and the foil stays.
// Chromium at the iPad's 834x1194 with touch, NOT Safari: the real iOS
// permission prompt is not exercised here (the request is stubbed).
// Made-up event; every non-GET request is aborted, nothing is sent.
import { test, expect } from '@playwright/test';

test.use({ viewport: { width: 834, height: 1194 }, hasTouch: true });

const API = 'https://e2e-mock.invalid';
const CODE = 'foil-light-code-0000001';
const EVENT = (style) => ({
  id: 'cust-foil-light', rsvpCode: CODE, name: 'Sam’s Winter Cookout', type: 'Cookout', date: '2027-01-16',
  startTime: '17:00', venue: 'Example Yard', venueAddress: '100 Example St', venueCity: 'Springfield', venueState: 'VA',
  hostName: 'Sam Example', hostNames: 'Sam Example', inviteStyle: style, guestEstimate: 20, guestMode: 'count', guests: [], vendors: [], budget: [], timeline: [],
});

// The guest's page: empty storage, the invite from the (mocked) server.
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
// The host's preview of the same plan.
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
    name: cs('.inv2-name').color, label: cs('.inv2-label').color };
});
const light = (page) => page.evaluate(() => {
  const sheet = document.querySelector('.inv2-sheet');
  const rule = getComputedStyle(document.querySelector('.inv2-rule'));
  return { mode: sheet.getAttribute('data-light'), x: getComputedStyle(sheet).getPropertyValue('--foil-x').trim(),
    pos: rule.backgroundPositionX, anim: rule.animationName, image: rule.backgroundImage };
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
    expect(want.rule).toMatch(/linear-gradient/);
    expect(got).toEqual(want);
  });

  test(`${style}: tilting the iPad moves the light on the foil`, async ({ page }) => {
    await delivered(page, style);
    await tilt(page, -30);
    await expect.poll(async () => (await light(page)).mode).toBe('tilt');
    // The light eases to the tilt (a short transition): wait until the foil's
    // position has arrived at --foil-x.
    const settled = async () => { await expect.poll(async () => { const l = await light(page); return l.x !== '' && l.pos === l.x; }).toBe(true); return light(page); };
    const left = await settled();
    await tilt(page, 30);
    await expect.poll(async () => (await light(page)).x).not.toBe(left.x);
    const right = await settled();
    expect(right.pos, 'the foil’s light moves with the tilt').not.toBe(left.pos);
    expect(right.anim, 'no ambient drift while the device steers the light').toBe('none');
  });
}

test('iOS: motion permission is asked on the first tap, once, with no button added', async ({ page }) => {
  await delivered(page, 'ivory-paper', { init: () => {
    window.__asked = 0;
    // The iOS 13+ shape: a static requestPermission that must come from a gesture.
    window.DeviceOrientationEvent.requestPermission = () => { window.__asked += 1; return Promise.resolve('granted'); };
  } });
  expect(await page.evaluate(() => window.__asked), 'not asked before a tap').toBe(0);
  expect((await light(page)).mode, 'the ambient sheen runs until motion is allowed').toBe('ambient');
  await page.locator('.inv2-name').tap();
  await expect.poll(() => page.evaluate(() => window.__asked)).toBe(1);
  await page.locator('.inv2-name').tap();
  expect(await page.evaluate(() => window.__asked), 'asked once').toBe(1);
  expect(await page.getByRole('button', { name: /tilt|motion|foil|light/i }).count(), 'no button added for motion').toBe(0);
  await tilt(page, 25);
  await expect.poll(async () => (await light(page)).mode).toBe('tilt');
});

test('no motion (permission refused): a slow ambient sheen runs on the foil', async ({ page }) => {
  await delivered(page, 'ivory-paper', { init: () => {
    window.DeviceOrientationEvent.requestPermission = () => Promise.resolve('denied');
  } });
  await page.locator('.inv2-name').tap();
  await page.waitForTimeout(300);
  const a = await light(page);
  expect(a.mode).toBe('ambient');
  expect(a.anim).not.toBe('none');
  await page.waitForTimeout(1200);
  const b = await light(page);
  expect(b.pos, 'the sheen moves on its own').not.toBe(a.pos);
});

test('reduced motion: nothing moves, the foil stays', async ({ page }) => {
  await delivered(page, 'ivory-paper', { reduced: true });
  const a = await light(page);
  expect(a.image).toMatch(/linear-gradient/);
  expect(a.anim).toBe('none');
  await tilt(page, 30);
  await page.waitForTimeout(400);
  const b = await light(page);
  expect(b.pos).toBe(a.pos);
  expect(b.mode).not.toBe('tilt');
});

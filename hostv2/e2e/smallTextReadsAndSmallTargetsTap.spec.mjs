// ─── SMALL TEXT READS, SMALL TARGETS TAP (Stage 9 W7, due 12/9/2026) ─────────
// From the live-check session's dry-run axe and contrast pass on v2026.12.02.15:
//   1. The RSVP page's footer, rgb(109,109,120) on the invite paper in both
//      themes: "Planning something of your own?" 4.17:1 at 390, 4.31:1 at
//      1440; at 1440 the policy line 4.46:1 and its links 4.35-4.37:1.
//   2. Calls, dark, 390: the "our pick" reason (.decopt-why, 13px) 4.32:1.
//   3. Under 44px at 390: Food's "What's in the estimate" button (118x14) and
//      the Settings offers opt-in checkbox (13x13).
// Measured on what is painted: the text is hidden, the pixels behind it are
// read, and its own color is set against them. Floor 4.5:1 (WCAG AA body
// text). Made-up plans; nothing is sent.
import { test, expect, settled, openSectionByName, dateIn } from './fixtures.mjs';
import { PNG } from 'pngjs';
import { previewUrl } from '../deployBase.mjs';

// The sign-in form (and its opt-in) is on the 5277 bundle, where sign-in is set
// up (as theSignInTrapsAreClosed); every request there is answered here.
const SIGNIN_BASE = previewUrl(Number(process.env.PW_RSVPSYNC_PORT || 5277));

const lum = ([r, g, b]) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

// The element's text color against the median pixel behind it.
const contrastOf = async (page, loc) => {
  await loc.scrollIntoViewIfNeeded();
  const fg = await loc.evaluate((e) => getComputedStyle(e).color);
  const box = await loc.boundingBox();
  await loc.evaluate((e) => { e.dataset.w7 = e.getAttribute('style') || ''; e.style.setProperty('color', 'transparent', 'important'); e.style.setProperty('text-decoration-color', 'transparent', 'important');
    e.querySelectorAll('*').forEach((c) => c.style.setProperty('color', 'transparent', 'important')); });
  await page.waitForTimeout(100);
  const png = PNG.sync.read(await page.screenshot({ clip: { x: box.x, y: box.y, width: Math.max(2, box.width), height: Math.max(2, box.height) } }));
  await loc.evaluate((e) => { e.setAttribute('style', e.dataset.w7); e.querySelectorAll('*').forEach((c) => c.style.removeProperty('color')); });
  const px = [];
  for (let i = 0; i < png.data.length; i += 4) px.push([png.data[i], png.data[i + 1], png.data[i + 2]]);
  const mid = (k) => px.map((p) => p[k]).sort((a, b) => a - b)[px.length >> 1];
  const bg = [mid(0), mid(1), mid(2)];
  const m = fg.match(/[\d.]+/g).map(Number);
  const a = m.length > 3 ? m[3] : 1;
  const text = [0, 1, 2].map((k) => Math.round(m[k] * a + bg[k] * (1 - a)));
  return { ratio: +ratio(text, bg).toFixed(2), text, bg };
};

// ── 1. The RSVP page's footer, both themes ─────────────────────────────────
const API = 'https://e2e-mock.invalid';
const CODE = 'w7-footer-reads-0001';
const EVENT = { id: 'ev-w7', name: 'Supper at ours', type: 'Dinner Party', date: '2027-03-06', startTime: '19:00', venue: 'The Willow Room', rsvpCode: CODE, goingCount: 3 };
const rsvpPage = async (page, [w, h], theme) => {
  await page.setViewportSize({ width: w, height: h });
  await page.route(`${API}/**`, (r) => r.fulfill({ status: 404, json: { detail: 'not found' } }));
  await page.route(`${API}/api/public/invite/${CODE}`, (r) => r.fulfill({ status: 200, json: { ok: true, event: EVENT } }));
  await page.addInitScript((t) => { localStorage.setItem('ngw-theme', t); }, theme);
  await page.emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' });
  await page.goto('?rsvp=' + CODE);
  await expect(page.locator('.inv2-foot')).toBeAttached({ timeout: 15_000 });
  await page.waitForTimeout(1500);
};
for (const theme of ['light', 'dark']) {
  for (const vp of [[390, 844], [1440, 900]]) {
    test(`the RSVP footer reads at 4.5:1 or more — ${theme}, ${vp[0]}`, async ({ page }) => {
      await rsvpPage(page, vp, theme);
      const items = [['Planning something of your own?', page.locator('.inv2-foot .grounding > a[data-plan-yours]').first()],
        ['the policy line', page.locator('.inv2-foot > p.grounding.policy-links').first()]];
      for (const l of await page.locator('.inv2-foot > p.grounding.policy-links a').all()) items.push([await l.innerText(), l]);
      const low = [];
      for (const [name, loc] of items) {
        if (!(await loc.count())) continue;
        const c = await contrastOf(page, loc);
        if (c.ratio < 4.5) low.push(`${name} ${c.ratio}:1 (${c.text} on ${c.bg})`);
      }
      expect(low).toEqual([]);
    });
  }
}

// ── 2. Calls, dark, 390: the reason for "our pick" ─────────────────────────
test('Calls, dark, 390: the reason for "our pick" reads at 4.5:1 or more', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const EV = { id: 'cust-w7-pick', name: 'Dinner at Casey’s', type: 'dinnerParty', date: dateIn(4), guestMode: 'count', guestCount: 10, guestCountSource: 'host', budget: [], vendors: [], guests: [], timeline: [] };
  await page.addInitScript((e) => {
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-theme', 'dark');
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, EV);
  await page.goto('?elegant=1');
  await settled(page);
  await openSectionByName(page, 'Calls to make');
  await settled(page);
  const why = page.locator('.decopt.pick:visible').first().locator('.decopt-why');
  await expect(why).toBeVisible();
  // As it sits, under a pointer, and with the row focused: the reason is read in all three.
  const row = page.locator('.decopt.pick:visible').first();
  const states = { rest: async () => {}, hover: async () => { await row.hover(); }, focus: async () => { await row.focus(); } };
  const low = [];
  for (const [name, set] of Object.entries(states)) {
    await set();
    await page.waitForTimeout(300);
    const c = await contrastOf(page, why);
    if (c.ratio < 4.5) low.push(`${name} ${c.ratio}:1 (${c.text} on ${c.bg})`);
  }
  expect(low).toEqual([]);
});

// ── 3. Tap targets at 390 ──────────────────────────────────────────────────
const boxOf = (loc) => loc.evaluate((e) => { const r = e.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height) }; });

test('Food, 390: "What’s in the estimate" is a 44px target', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const EV = { id: 'cust-w7-food', name: 'Game night', type: 'gameNight', date: dateIn(10), guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', budget: [], vendors: [], guests: [], timeline: [] };
  await page.addInitScript((e) => {
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, EV);
  await page.goto('?elegant=1');
  await settled(page);
  await openSectionByName(page, 'Food, drinks & supplies');
  await settled(page);
  const b = page.getByRole('button', { name: /^What’s in the estimate$/ }).first();
  await b.scrollIntoViewIfNeeded();
  const r = await boxOf(b);
  expect(r.h, JSON.stringify(r)).toBeGreaterThanOrEqual(44);
});

test('Settings, 390: the offers opt-in is a 44px target', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const EV = { id: 'cust-w7-settings', name: 'Game night', type: 'gameNight', date: dateIn(10), guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', budget: [], vendors: [], guests: [], timeline: [] };
  await page.addInitScript((e) => {
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, EV);
  // ?open=settings: the app's own door to You & settings (HostShellV2).
  await page.route('https://rsvpsync.supabase.co/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
  await page.goto(SIGNIN_BASE + '?elegant=1&open=settings');
  await settled(page);
  await expect(page.locator('#sheet-title')).toHaveText('You & settings', { timeout: 8000 });
  const box = page.locator('[data-offers-opt-in] input[type=checkbox]');
  await box.scrollIntoViewIfNeeded();
  const r = await boxOf(box);
  expect(Math.min(r.w, r.h), JSON.stringify(r)).toBeGreaterThanOrEqual(44);
});

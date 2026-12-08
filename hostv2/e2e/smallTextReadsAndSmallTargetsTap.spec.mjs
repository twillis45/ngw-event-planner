// ─── SMALL TEXT READS, SMALL TARGETS TAP (Stage 9 W7, due 12/9/2026) ─────────
// From the live-check session's dry-run axe and contrast pass on v2026.12.02.15:
//   1. The RSVP page's footer, rgb(109,109,120) on the invite paper in both
//      themes: "Planning something of your own?" 4.17:1 at 390, 4.31:1 at
//      1440; at 1440 the policy line 4.46:1 and its links 4.35-4.37:1.
//   (Calls' "our pick" reason was measured hovered; resting it is ~6.4:1, so
//   it is not in this spec.)
//   2. Under 44px at 390: Food's "What's in the estimate" button (118x14) and
//      the Settings offers opt-in checkbox (13x13).
// Measured on what is painted, as the live-check repro did (12/3/2026): the
// text is hidden, the box is screenshotted, and every cell of a grid over it is
// set against the text color. The WORST cell counts, not an average: the sheet
// is painted by a gradient, grain and a vignette, and at 390 the plan link sits
// in the sheet's drop shadow (live 492d83ed: 4.30:1 at 1440, 3.54:1 at 390).
// Walking ancestor background colors misses all of that. Floor 4.5:1 (WCAG AA
// body text). Made-up plans; nothing is sent.
import { test, expect, settled, openSectionByName, dateIn } from './fixtures.mjs';
import { PNG } from 'pngjs';
import { previewUrl } from '../deployBase.mjs';
import { PART_NAME } from './partNames.mjs';

// The sign-in form (and its opt-in) is on the 5277 bundle, where sign-in is set
// up (as theSignInTrapsAreClosed); every request there is answered here.
const SIGNIN_BASE = previewUrl(Number(process.env.PW_RSVPSYNC_PORT || 5277));

const lum = ([r, g, b]) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

// The element's text color against the worst 4x4 cell of what is painted behind it.
const CELL = 4;
const contrastOf = async (page, loc) => {
  await loc.scrollIntoViewIfNeeded();
  const fg = await loc.evaluate((e) => getComputedStyle(e).color);
  const box = await loc.boundingBox();
  await loc.evaluate((e) => { e.dataset.w7 = JSON.stringify(['color', 'text-decoration-color'].map((k) => [k, e.style.getPropertyValue(k), e.style.getPropertyPriority(k)])); e.style.setProperty('color', 'transparent', 'important'); e.style.setProperty('text-decoration-color', 'transparent', 'important');
    e.querySelectorAll('*').forEach((c) => { c.style.setProperty('color', 'transparent', 'important'); c.style.setProperty('text-decoration-color', 'transparent', 'important'); }); });
  await page.waitForTimeout(100);
  const png = PNG.sync.read(await page.screenshot({ clip: { x: box.x, y: box.y, width: Math.max(2, box.width), height: Math.max(2, box.height) } }));
  // Restored through the CSSOM: the page's CSP (no 'unsafe-inline') refuses a
  // style attribute written with setAttribute, which left the line transparent
  // and every link after it inheriting that.
  await loc.evaluate((e) => { for (const [k, v, pr] of JSON.parse(e.dataset.w7)) { if (v) e.style.setProperty(k, v, pr); else e.style.removeProperty(k); } e.querySelectorAll('*').forEach((c) => { c.style.removeProperty('color'); c.style.removeProperty('text-decoration-color'); }); });
  const m = fg.match(/[\d.]+/g).map(Number);
  const a = m.length > 3 ? m[3] : 1;
  let worst = null;
  for (let y0 = 0; y0 < png.height; y0 += CELL) {
    for (let x0 = 0; x0 < png.width; x0 += CELL) {
      const sum = [0, 0, 0]; let n = 0;
      for (let y = y0; y < Math.min(png.height, y0 + CELL); y++) {
        for (let x = x0; x < Math.min(png.width, x0 + CELL); x++) {
          const i = (y * png.width + x) * 4; sum[0] += png.data[i]; sum[1] += png.data[i + 1]; sum[2] += png.data[i + 2]; n++;
        }
      }
      const bg = sum.map((v) => Math.round(v / n));
      const text = [0, 1, 2].map((k) => Math.round(m[k] * a + bg[k] * (1 - a)));
      const r = ratio(text, bg);
      if (!worst || r < worst.r) worst = { r, text, bg, at: [x0, y0] };
    }
  }
  return { ratio: +worst.r.toFixed(2), text: worst.text, bg: worst.bg, at: worst.at, size: [png.width, png.height] };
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
  // As live serves it (492d83ed): no guest-messages service there, so no "Ask
  // your host" card, and the footer follows the sheet, inside its drop shadow.
  // This build has a mocked service, so the card is taken out here.
  await page.evaluate(() => document.querySelectorAll('[data-guest-ask]').forEach((e) => e.remove()));
  await page.waitForTimeout(300);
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
        if (c.ratio < 4.5) low.push(`${name} ${c.ratio}:1 (${c.text} on ${c.bg} at ${c.at} of ${c.size})`);
      }
      expect(low).toEqual([]);
    });
  }
}

// ── 2. Tap targets at 390 ──────────────────────────────────────────────────
const boxOf = (loc) => loc.evaluate((e) => { const r = e.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height) }; });

// TWO PATHS (the flip, 12/4/2026): "What’s in the estimate" is on the old
// Food sheet, so that test is pinned '?parts=old'. On the default Food page the
// estimate's own disclosure is "How we got this"; the test after it holds that
// one to the same 44px.
test('?parts=old · Food, 390: "What’s in the estimate" is a 44px target', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const EV = { id: 'cust-w7-food', name: 'Game night', type: 'gameNight', date: dateIn(10), guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', budget: [], vendors: [], guests: [], timeline: [] };
  await page.addInitScript((e) => {
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, EV);
  await page.goto('?elegant=1&parts=old');
  await settled(page);
  await openSectionByName(page, PART_NAME.food);
  await settled(page);
  const b = page.getByRole('button', { name: /^What’s in the estimate$/ }).first();
  await b.scrollIntoViewIfNeeded();
  const r = await boxOf(b);
  expect(r.h, JSON.stringify(r)).toBeGreaterThanOrEqual(44);
});

test('the default path · Food, 390: the estimate’s "How we got this" is a 44px target', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const EV = { id: 'cust-w7-food', name: 'Game night', type: 'gameNight', date: dateIn(10), guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', budget: [], vendors: [], guests: [], timeline: [] };
  await page.addInitScript((e) => {
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, EV);
  await page.goto('?elegant=1');
  await settled(page);
  await openSectionByName(page, PART_NAME.food);
  await settled(page);
  const b = page.locator('[data-part-lead] [data-how]');
  await expect(b).toHaveText('How we got this');
  await b.scrollIntoViewIfNeeded();
  const r = await boxOf(b);
  expect(r.h, JSON.stringify(r)).toBeGreaterThanOrEqual(44);
});

test('Settings, 390: the offers opt-in row is a 44px target and toggles the box', async ({ page }) => {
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
  // The target is the label row that toggles the box (HIG; WCAG 2.5.8); the box itself may stay ~24px.
  const row = page.locator('label[data-offers-opt-in], [data-offers-opt-in] label').first();
  const box = page.locator('[data-offers-opt-in] input[type=checkbox]');
  await row.scrollIntoViewIfNeeded();
  const r = await boxOf(row);
  expect(r.h, 'row height ' + JSON.stringify(r)).toBeGreaterThanOrEqual(44);
  expect(r.w, 'row width ' + JSON.stringify(r)).toBeGreaterThanOrEqual(44);
  const before = await box.isChecked();
  // A tap on the row away from the box itself still toggles it.
  const bb = await row.boundingBox();
  const cb = await box.boundingBox();
  const x = cb.x + cb.width + 8 < bb.x + bb.width ? bb.x + bb.width - 8 : bb.x + bb.width / 2;
  await page.mouse.click(x, bb.y + bb.height / 2);
  await expect(box).toBeChecked({ checked: !before });
});

// ─── THE PASS SHEET'S COPY IS TRUE (One-Event Pass readiness audit, 12/13/2026) ─
// Items P4, P5, P6, P8, P9 and P10 of docs/audits/2026-12-13_ONE_EVENT_PASS_READINESS_AUDIT.md
// (owner GO, 12/14/2026). P7 (signed out) needs a bundle with an account
// configured and lives in aSignedOutHostIsToldBeforeTheyTap.spec.mjs.
//
// On the passgate bundle (5266, or PW_PASSGATE_PORT): billing live, every
// request to its API host answered here. Each test sets its own viewport.
import { test, expect, settled, dateIn, openJumpTo, passRow, sheetSettled } from './fixtures.mjs';
import { previewUrl } from '../deployBase.mjs';

const API = 'https://passgate-mock.invalid';
const BASE = () => previewUrl(Number(process.env.PW_PASSGATE_PORT || 5266));
const EVENT_ID = 'cust-copy-pass';
const ev = () => ({ id: EVENT_ID, name: 'Lake House Weekend', type: 'Birthday Party', date: dateIn(60),
  guestEstimate: 12, guestMode: 'count', guestCountSource: 'host', budget: [], vendors: [], guests: [], timeline: [],
  isDestination: true, passRequired: true, passReasons: ['destination'] });
const LIVE = { stripe_configured: true, stripe_can_honour_purchases: true, pass_sales_paused: false };
const PHONE = { width: 360, height: 780 };
const IPAD = { width: 820, height: 1180 };
const DESKTOP = { width: 1440, height: 900 };
const usDate = (ms) => new Date(ms).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });

const seed = async (page, caps, pass) => {
  const event = ev();
  await page.addInitScript((e) => {
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e]));
    localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
    window.__toastsSeen = [];
    setInterval(() => {
      const n = document.querySelector('div.toast');
      if (!n) return;
      const t = (n.innerText || '').replace(/\s+/g, ' ').trim();
      if (t && !window.__toastsSeen.includes(t)) window.__toastsSeen.push(t);
    }, 80);
  }, event);
  await page.route(API + '/**', (route) => route.fulfill({ status: 200, json: {} }));
  await page.route(API + '/api/capabilities', (route) => route.fulfill({ status: 200, json: caps }));
  await page.route(API + '/api/stripe/pass**', (route) => route.fulfill({ status: 200, json: pass || { event_id: EVENT_ID, held: false } }));
};

const boot = async (page, caps, { pass, held = false, size = PHONE } = {}) => {
  await page.setViewportSize(size);
  await seed(page, caps, pass);
  await page.goto(BASE() + '?elegant=1');
  await settled(page);
  if (held) { await openJumpTo(page); await passRow(page).click(); }
  else await page.locator('.pass-status-needed').click();
  await expect(page.locator('#sheet-title')).toHaveText('The One-Event Pass');
  await sheetSettled(page);   // it slides in: measure it at rest
};

const sheet = (page) => page.locator('.sheet[role="dialog"]');
const box = (loc) => loc.evaluate((el) => { const r = el.getBoundingClientRect(); return { top: r.top, bottom: r.bottom, left: r.left, right: r.right, height: r.height, vh: window.innerHeight, vw: window.innerWidth }; });

// ── P4: HELD IS NOT A DEAD END ──────────────────────────────────────────────
test('P4: a held pass shows the purchase date and amount, a receipt line and a refund path', async ({ page }) => {
  const bought = Date.now() - 2 * 86_400_000;
  await boot(page, LIVE, { held: true, pass: { event_id: EVENT_ID, held: true, sku: 'one-event-pass', amount_cents: 3900, currency: 'usd', purchased_at: new Date(bought).toISOString() } });
  const panel = page.locator('[data-pass-panel]');
  await expect(panel).toContainText('This event has the pass');
  await expect(panel).toContainText('Bought ' + usDate(bought) + ' for $39.');
  await expect(panel).toContainText('Refund window ends ' + usDate(bought + 14 * 86_400_000) + '.');
  await expect(panel).toContainText('receipt');
  await expect(panel.getByRole('link', { name: 'Refund policy' })).toHaveAttribute('href', /legal\/refunds\.html$/);
  // On a phone the receipt and the refund path are in the first viewport, not below the fold.
  const email = panel.getByRole('link', { name: 'Email' });
  expect((await box(email)).bottom).toBeLessThanOrEqual(PHONE.height);
  expect((await box(panel.getByRole('link', { name: 'Refund policy' }))).bottom).toBeLessThanOrEqual(PHONE.height);
  await expect(email).toHaveAttribute('href', /^mailto:events@noguessworksystems\.com/);
});

test('P4 (negative control): with no purchased_at the panel falls back to the plain held line', async ({ page }) => {
  await boot(page, LIVE, { held: true, pass: { event_id: EVENT_ID, held: true, sku: 'one-event-pass', amount_cents: 3900, currency: 'usd' } });
  const panel = page.locator('[data-pass-panel]');
  await expect(panel).toContainText('This event has the pass');
  await expect(panel).not.toContainText('Bought');
  await expect(panel).not.toContainText('Refund window');
});

// ── P5: THE REFUND SENTENCE IS A LINK, AND THE POLICIES ARE IN THE FIRST VIEWPORT ──
for (const [name, size] of [['phone 360x780', PHONE], ['iPad 820x1180', IPAD], ['desktop 1440x900', DESKTOP]]) {
  test(`P5 (${name}): the refund sentence links to the Refund policy and the policy links sit in the first viewport`, async ({ page }) => {
    await boot(page, LIVE, { size });
    const rule = page.locator('[data-refund-rule]');
    await expect(rule).toHaveText('Changed your mind? If you haven’t sent the details to another vendor yet, get all $39 back within 14 days.');
    const link = rule.getByRole('link');
    await expect(link).toHaveAttribute('href', /legal\/refunds\.html$/);
    const l = await box(link);
    expect(l.height, 'the refund link is under a 44px target').toBeGreaterThanOrEqual(44);
    expect(l.top).toBeGreaterThanOrEqual(0);
    expect(l.bottom, 'the refund link is below the first viewport').toBeLessThanOrEqual(l.vh);
    const policies = sheet(page).locator('.policy-links a');
    expect(await policies.count()).toBe(4);
    for (let i = 0; i < 4; i += 1) {
      const p = await box(policies.nth(i));
      expect(p.bottom, `policy link ${i} is below the first viewport`).toBeLessThanOrEqual(p.vh);
      expect(p.top).toBeGreaterThanOrEqual(0);
    }
    // The buy button is still in the first viewport and uncovered.
    const buy = page.getByRole('button', { name: 'Get the pass — $39', exact: true });
    const b = await box(buy);
    expect(b.bottom).toBeLessThanOrEqual(b.vh);
    expect(await buy.evaluate((el) => { const r = el.getBoundingClientRect(); const t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return el === t || el.contains(t); })).toBe(true);
  });
}

// ── P6: "$39 TODAY. NO TAX ADDED." ──────────────────────────────────────────
test('P6: "$39 today. No tax added." sits under the buy button', async ({ page }) => {
  await boot(page, LIVE);
  const line = page.locator('[data-due-today]');
  await expect(line).toHaveText('$39 today. No tax added.');
  const [l, b] = [await box(line), await box(page.getByRole('button', { name: 'Get the pass — $39', exact: true }))];
  expect(l.top).toBeGreaterThanOrEqual(b.bottom);
});

// ── P8: A SELLING BUILD NEVER SAYS "PREVIEW" ────────────────────────────────
test('P8: billing live and purchases not honored: it says checkout is unavailable, never "preview" or "launch"', async ({ page }) => {
  await boot(page, { stripe_configured: true, stripe_can_honour_purchases: false, pass_sales_paused: false });
  const text = await sheet(page).innerText();
  expect(text).not.toMatch(/preview/i);
  expect(text).not.toMatch(/when we launch/i);
  await expect(page.getByText('Checkout isn’t available right now', { exact: true })).toBeVisible();
  await expect(page.getByText(/Nothing can be charged at the moment/)).toBeVisible();
  await expect(sheet(page).getByRole('link', { name: 'Email' })).toHaveAttribute('href', 'mailto:events@noguessworksystems.com');
  await expect(page.getByRole('button', { name: /Get the pass/ })).toHaveCount(0);
});

// ── P9: A DOOR BACK TO THE PASS AFTER CANCELING CHECKOUT ────────────────────
test('P9: back from a canceled checkout, the pass sheet reopens for that event, once', async ({ page }) => {
  await page.setViewportSize(PHONE);
  await seed(page, LIVE);
  await page.goto(BASE() + `?pass_cancel=1&event_id=${EVENT_ID}`);
  await expect(page.locator('#sheet-title')).toHaveText('The One-Event Pass', { timeout: 15_000 });
  await expect(page.getByRole('button', { name: 'Get the pass — $39', exact: true })).toBeVisible();
  const toasts = await page.evaluate(() => window.__toastsSeen);
  expect(toasts.filter((t) => /Checkout closed — nothing was charged\./.test(t))).toHaveLength(1);
  const q = new URL(page.url()).searchParams;
  expect(q.get('pass_cancel')).toBeNull();
  expect(q.get('event_id')).toBeNull();
  await page.reload({ waitUntil: 'load' });
  await settled(page);
  await expect(page.locator('#sheet-title')).toHaveCount(0);
});

test('P9 (negative control): an event id that is not the host’s opens nothing', async ({ page }) => {
  await page.setViewportSize(PHONE);
  await seed(page, LIVE);
  await page.goto(BASE() + '?pass_cancel=1&event_id=cust-not-mine');
  await settled(page);
  await page.waitForTimeout(1500);
  await expect(page.locator('#sheet-title')).toHaveCount(0);
});

// ── P10: DESKTOP POLICY LINKS ARE REAL TARGETS ──────────────────────────────
test('P10: at 1440x900 every policy link is at least 44px high, and the sheet still fits', async ({ page }) => {
  await boot(page, LIVE, { size: DESKTOP });
  const policies = sheet(page).locator('.policy-links a');
  expect(await policies.count()).toBe(4);
  for (let i = 0; i < 4; i += 1) expect((await box(policies.nth(i))).height).toBeGreaterThanOrEqual(44);
  const s = await sheet(page).evaluate((el) => ({ over: el.scrollWidth > el.clientWidth + 1, bottom: el.getBoundingClientRect().bottom, vh: window.innerHeight }));
  expect(s.over, 'the sheet scrolls sideways').toBe(false);
  expect(s.bottom).toBeLessThanOrEqual(s.vh);
});

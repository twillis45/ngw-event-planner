// ─── GUESTS AND CALLS AUDIT, 12/17/2026: THE PLAIN DEFECTS, IN THE BROWSER ───
// D1  "Nudge <name>" shows for one guest on a plan shared by the link (invitesSentAt, no per-guest invitedAt), as the bulk key already counts them.
// D2  In the wide pair, a plan whose waiting guests have no way to reach them offers "Add how to reach them" as the one key.
// D3  In the wide pair, "/" focuses Find, not Add.
// D5  After a swipe-Remove far down the list, the Undo is on screen.
// D6  The next/previous arrows are 44px or more in the default look too.
// D8  Classic phone: Find results are not behind the bottom key.
// Made-up plan only (@example.com), nothing is sent, the API is the e2e mock host. Renders: review-artifacts/guests-calls-defects/.
import fs from 'node:fs';
import { test, expect, settled, dateIn, openSectionByName, sheetSettled } from './fixtures.mjs';

const SHOTS = new URL('../review-artifacts/guests-calls-defects/', import.meta.url).pathname;
fs.mkdirSync(SHOTS, { recursive: true });
const NAMES = ['Jordan Hale', 'Dee Park', 'Ana Ruiz', 'Rob Wu', 'Sam Ortiz', 'Lena Cho', 'Kim Nash', 'Priya Shah', 'Marcus Bell', 'Tess Moon', 'Omar Haddad', 'Ivy Reed', 'Noah Lund', 'Zoe Tan', 'Leo Cruz', 'Mia Fox', 'Eli Gray', 'Ruth Katz', 'Hank Ross', 'Nora Stone', 'Gus Webb', 'Ada Yang', 'Finn Zhu', 'Jade Diaz', 'Cole Pike'];
const RS = ['Yes', 'Yes', 'Yes', 'Yes', 'Yes', 'Yes', 'Yes', 'Yes', 'Yes', 'Maybe', 'Maybe', 'Maybe', 'Pending', 'Pending', 'Pending', 'Pending', 'Pending', 'Pending', 'Pending', 'Pending', 'No', 'No', 'No', 'Pending', 'Pending'];
const plan = (id, guests) => ({
  id, name: 'New Year’s Eve Party', type: 'Party', createdAt: '2026-10-01', date: dateIn(14), startTime: '21:00', startTimeSource: 'host',
  venue: 'Home', venueKind: 'home', venueCity: 'Austin', venueState: 'TX', rsvpDeadline: dateIn(7), guestMode: 'list', guestEstimate: 25, guestCountSource: 'host',
  plusOnePolicy: 'plus_one_ok', kidsPolicy: 'adults_only', invitesSentAt: new Date(Date.now() - 5 * 86400000).toISOString(), // shared by the link: no per-guest invitedAt
  guests, vendors: [], totalBudget: 600, budget: [], foodChoices: {}, timeline: [],
});
// 25 guests, every one with a phone: the link went out, nobody has an invitedAt.
const PHONES = plan('e2e-gcd', NAMES.map((name, i) => ({ id: 'g' + i, name, rsvp: RS[i], email: 'g' + i + '@example.com', phone: '555-01' + String(i).padStart(2, '0') })));
// Three waiting guests with no email and no phone.
const NOBODY = plan('e2e-gcd-none', ['Ana Ruiz', 'Rob Wu', 'Sam Ortiz'].map((name, i) => ({ id: 'n' + i, name, rsvp: 'Pending' })));
const NEU = { '1440': { width: 1440, height: 900 }, '1194': { width: 1194, height: 834 } };

const boot = async (page, ev, vp, query) => {
  await page.setViewportSize(vp);
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, ev);
  await page.goto(query); await settled(page);
  const go = page.locator('[data-neu-calm-go]'); if (await go.count()) await go.first().click().catch(() => {});
  await openSectionByName(page, 'Guests'); await sheetSettled(page);
};
// The classic phone keeps its guests in folded groups; "No reply" holds the later names (g12 to g24).
const openNames = async (page) => {
  const g = page.locator('[data-group="pending"]');
  if ((await g.getAttribute('aria-expanded')) !== 'true') await g.click();
  await expect(page.locator('[data-guest="g12"]')).toBeAttached();
};
const shot = async (page, name) => { await page.waitForTimeout(450); await page.screenshot({ path: SHOTS + name + '.png' }); };

for (const [name, vp] of Object.entries(NEU)) {
  test('D1 · D3 · the wide pair, a link-shared plan, at ' + name, async ({ page }) => {
    await boot(page, PHONES, vp, '?elegant=1&neu=1');
    const here = page.locator('[data-neu-guests-pair]');
    await expect(here).toBeVisible({ timeout: 15_000 });
    // D3: "/" lands in Find.
    await page.keyboard.press('/');
    await expect(page.locator('#findguest')).toBeFocused();
    await expect(page.locator('[data-neu-guests-pair] .neu-g-find')).toBeFocused();
    await page.keyboard.press('Escape');
    // D1: a waiting guest, opened from the left plate, can be nudged alone.
    await here.getByRole('button', { name: /Noah Lund/ }).first().click();
    const one = page.locator('[data-gp-detail] [data-nudge-one]');
    await expect(one).toBeVisible();
    await expect(one).toContainText('Nudge Noah');
    await shot(page, 'd1-nudge-one-' + name);
  });
}

test('D2 · the wide pair offers "Add how to reach them" when nobody waiting can be reached', async ({ page }) => {
  await boot(page, NOBODY, NEU['1440'], '?elegant=1&neu=1');
  await expect(page.locator('[data-neu-guests-pair]')).toBeVisible({ timeout: 15_000 });
  const key = page.locator('[data-gp-key]');
  await expect(key).toBeVisible();
  await expect(key).toContainText('Add how to reach them');
  await shot(page, 'd2-reach-key-1440');
  await key.click();
  await expect(page.locator('[data-gp-detail]')).toBeVisible();
  await expect(page.locator('[data-gp-detail] input[aria-label="Phone"]')).toBeFocused();
});

test('D5 · after a swipe-Remove down the list, the Undo is on screen (phone)', async ({ page }) => {
  await boot(page, PHONES, { width: 390, height: 844 }, '?elegant=1');
  await openNames(page);
  const last = page.locator('[data-guest="g24"]');
  await last.scrollIntoViewIfNeeded();
  const b = await last.boundingBox();
  await page.mouse.move(b.x + b.width - 30, b.y + b.height / 2);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width - 120, b.y + b.height / 2, { steps: 6 });
  await page.mouse.up();
  await shot(page, 'd5-swiped-390');
  await page.getByRole('button', { name: 'Remove Cole Pike' }).click();
  const undo = page.locator('[data-done] button', { hasText: 'Undo' });
  await expect(undo).toBeAttached();
  if (process.env.GCD_DEBUG) console.log('GCD', JSON.stringify(await undo.evaluate((el) => { const out = []; for (let n = el; n && n !== document.body; n = n.parentElement) { const c = getComputedStyle(n); const r = n.getBoundingClientRect(); out.push([n.tagName, String(n.className).slice(0, 30), c.position, c.overflowY, Math.round(r.top), Math.round(r.height)]); } return out; })));
  await expect.poll(() => undo.evaluate((el) => { const r = el.getBoundingClientRect(); return r.top >= 0 && r.bottom <= window.innerHeight && r.height > 0; }), { message: 'the Undo is inside the viewport' }).toBe(true);
  await shot(page, 'd5-undo-390');
  await undo.click();
  await expect(page.locator('[data-guest="g24"]')).toBeAttached();
});

test('D6 · the sibling arrows are 44px or more in the default look', async ({ page }) => {
  await boot(page, PHONES, { width: 390, height: 844 }, '?elegant=1');
  await openNames(page);
  await page.locator('[data-guest="g12"]').click();
  const k = page.locator('[data-sib-prev], [data-sib-next]');
  await expect(k.first()).toBeVisible();
  const sizes = await k.evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; }));
  for (const [w, h] of sizes) { expect(w).toBeGreaterThanOrEqual(44); expect(h).toBeGreaterThanOrEqual(44); }
  await shot(page, 'd6-sibling-arrows-390');
});

test('D8 · classic phone: Find results are not behind the bottom key', async ({ page }) => {
  await boot(page, PHONES, { width: 390, height: 844 }, '?elegant=1');
  const find = page.locator('#findguest');
  await find.fill('a');
  const first = page.locator('[data-guest]').first();
  await expect(first).toBeVisible();
  await shot(page, 'd8-find-390');
  const hit = await first.evaluate((el) => {
    const r = el.getBoundingClientRect(); const x = r.left + r.width / 2;
    // The row's top and bottom edges, a few pixels in: the element there must be the row (or inside it), not the bottom key.
    const over = [r.top + 4, r.bottom - 4].map((y) => { const t = document.elementFromPoint(x, y); return !!t && !el.contains(t) && !t.contains(el) ? (String(t.className || t.tagName)) : null; });
    return { inView: r.top >= 0 && r.bottom <= window.innerHeight, over };
  });
  expect(hit, 'the first Find result is on screen and nothing sits over it').toEqual({ inView: true, over: [null, null] });
});

for (const [name, vp] of Object.entries(NEU)) {
  test('D5 · the wide pair keeps the Undo in view after Remove, at ' + name, async ({ page }) => {
    await boot(page, PHONES, vp, '?elegant=1&neu=1');
    const here = page.locator('[data-neu-guests-pair]');
    await expect(here).toBeVisible({ timeout: 15_000 });
    await here.getByRole('button', { name: /Cole Pike/ }).first().click();
    await page.locator('[data-gp-detail]').getByRole('button', { name: /^Remove Cole Pike/ }).click();
    // The pair draws the saved line in two places today (reported, not in this round): any one of them in view is enough.
    const undo = page.locator('[data-done] button', { hasText: 'Undo' }).first();
    await expect(undo).toBeVisible();
    await expect.poll(() => undo.evaluate((el) => { const r = el.getBoundingClientRect(); return r.top >= 0 && r.bottom <= window.innerHeight; })).toBe(true);
    await shot(page, 'd5-undo-' + name);
  });
}

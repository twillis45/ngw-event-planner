// ─── THE GUESTS KIT, AS THE OWNER RULED (11/29/2026, "All recommendations") ─
// Three gaps found auditing the kit as the default Guests door, each ruled:
//   1. the count can be typed: from 10 to 150 took 140 taps of +;
//   2. a headcount host isn't chased for replies: names she lists are a plain
//      list, "N on the list", until an invite goes out or someone answers;
//   4. a chosen reply wears hostv2's one selected look (--sel-*), as every
//      other selected control in the app does.
// (Ruling 3, that the kit's section titles follow UX_12 rather than the older
// ruled-title rule, changes nothing here.) Made-up names only.
import { test, expect, settled, dateIn, openSectionByName } from './fixtures.mjs';
// The views this spec was written against, from before the 12/1/2026 flip
// (?shell=old&parts=old for one release; see fixtures.mjs).
test.use({ shellOld: true, partsOld: true });

const base = {
  name: 'Thanksgiving at ours', type: 'Thanksgiving', createdAt: '2026-11-20', date: dateIn(20),
  guestEstimate: 10, guestCountSource: 'host', plusOnePolicy: 'no_plus_ones', kidsPolicy: 'adults_only', rsvpDeadline: dateIn(10),
  vendors: [], budget: [], timeline: [],
};
const NAMES = ['Rosa Lane', 'Bo Reed', 'Ava Lane', 'Cy Lark', 'Di Moss'].map((name, i) => ({ id: 'g' + i, name }));

const boot = async (page, ev, w = 390, h = 844) => {
  await page.setViewportSize({ width: w, height: h });
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, ev);
  await page.goto('?elegant=1&guests=kit');
  await settled(page);
  await openSectionByName(page, 'Guests', { settle: 700 });
  const kit = page.locator('[data-guests-kit]');
  await expect(kit).toBeVisible();
  return kit;
};
const savedCount = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0].guestEstimate);

test('1. the count is typed, and − and + still step it', async ({ page }) => {
  const kit = await boot(page, { ...base, id: 'gk-type', guestEstimate: 0, guestCountSource: null, guests: [] });
  const field = kit.getByRole('textbox', { name: 'Number of guests' });
  await field.fill('150');
  await kit.getByRole('button', { name: 'More guests' }).click();
  await expect(field).toHaveValue('151');
  await kit.locator('.action .primary').click();             // "Plan for 151"
  await expect.poll(() => savedCount(page)).toBe(151);
});

test('1. a blank or a zero waits, and leaving puts back the last good number', async ({ page }) => {
  const kit = await boot(page, { ...base, id: 'gk-type0', guestEstimate: 0, guestCountSource: null, guests: [] });
  const field = kit.getByRole('textbox', { name: 'Number of guests' });
  const before = await field.inputValue();
  expect(Number(before)).toBeGreaterThan(0);
  await field.fill('');
  await expect(field).toHaveValue('');
  await field.fill('0');
  await expect(field).toHaveValue('0');
  await field.blur();
  await expect(field).toHaveValue(before);
});

test('2. a headcount host with names sees them on the list, not chased for replies', async ({ page }) => {
  const kit = await boot(page, { ...base, id: 'gk-hc', guestMode: 'count', guestCount: 40, guests: NAMES });
  await expect(kit.locator('[data-on-list]')).toHaveText('Planning around 40 · 5 on the list');
  await expect(kit.locator('[data-headcount]')).toHaveCount(0);
  await expect(kit.locator('[data-groups]')).toHaveCount(0);
  await expect(kit.locator('[data-names] [data-guest]')).toHaveCount(5);
  await expect(kit.locator('[data-names]')).not.toContainText(/no reply/i);
});

test('2. once the invite is out, her replies are tracked', async ({ page }) => {
  const kit = await boot(page, { ...base, id: 'gk-hc2', guestMode: 'count', guestCount: 40, invitesSentAt: '2026-11-24T15:00:00.000Z', guests: NAMES });
  await expect(kit.locator('[data-headcount]')).toBeVisible();
  await expect(kit.locator('[data-on-list]')).toHaveCount(0);
});

test('4. a chosen reply wears the one selected look', async ({ page }) => {
  const kit = await boot(page, { ...base, id: 'gk-sel', guestMode: 'list', guests: [{ id: 'g0', name: 'Rosa Lane', rsvp: 'Yes' }] });
  await kit.locator('[data-group="yes"]').click();
  await kit.locator('[data-guest="g0"]').click();
  const on = page.locator('.gk-sheet .seg[aria-label="Reply"] button[aria-pressed="true"]');
  await expect(on).toBeVisible();
  const m = await on.evaluate((b) => {
    const p = document.createElement('div'); p.style.background = 'var(--sel-bg)'; b.closest('.gk').appendChild(p);
    const want = getComputedStyle(p).backgroundColor; p.remove();
    return { bg: getComputedStyle(b).backgroundColor, want };
  });
  expect(m.bg).toBe(m.want);
});

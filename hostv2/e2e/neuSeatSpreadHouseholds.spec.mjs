// ─── SE6 · SPREAD EVERYONE, HOUSEHOLDS KEPT (?neu=1; approved 12/8) ───────────
// Not red-proofed yet. Demo data; nothing sent.
import { test, expect, settled, openSectionByName, quietDateIn } from './fixtures.mjs';

const g = (id, name, over = {}) => ({ id, name, rsvp: 'Yes', table: null, ...over });
const GUESTS = [
  g('j', 'Jordan Lee', { group: 'Lee', plusOne: 'Sam Lee' }),
  g('r1', 'Rae Reed', { group: 'Reed' }), g('r2', 'Rob Reed', { group: 'Reed' }),
  g('t1', 'Tia Moss'), g('t2', 'Ben Cole'), g('t3', 'Lena Park'), g('t4', 'Gus Hall'),
  g('t5', 'Ana Ruiz'), g('t6', 'Kim Wu'), g('t7', 'Ed Fox'), g('t8', 'Di Nash'),
];
const PLAN = { id: 'se6', name: 'Game night', type: 'Watch Party', createdAt: '2026-11-20', date: quietDateIn(30), tables: 2,
  guestMode: 'list', guests: GUESTS, budget: [], timeline: [], vendors: [], totalBudget: 300, venueZip: '20707', foodChoices: { service_style: 'Sit-down — everyone at the table' } };

const boot = async (page, query) => {
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, PLAN);
  await page.goto('?elegant=1&parts=new&shell=new' + query);
  await settled(page);
  await openSectionByName(page, 'Who sits where');
  await settled(page);
};
const tables = (page) => page.evaluate(() => Object.fromEntries(JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0].guests.map((x) => [x.id, x.table])));
// On a phone the spread is a row behind the page's More key; on a wide screen it is the lit key.
const spreadKey = async (page) => {
  const k = page.getByRole('button', { name: /Spread everyone across tables/ }).first();
  if (!(await k.isVisible().catch(() => false))) await page.getByRole('dialog').filter({ has: page.getByRole('heading', { name: 'Who sits where' }) }).getByRole('button', { name: 'More', exact: true }).click();
  await expect(k).toBeVisible();
  return k;
};

test('SE6: the spread keeps each household at one table, and balances heads', async ({ page }) => {
  await boot(page, '&neu=1');
  const sw = page.locator('[data-seat-keep] [role="switch"]');
  await expect(sw).toHaveAttribute('aria-checked', 'true');
  const sb = await sw.boundingBox();
  expect(sb.height).toBeGreaterThanOrEqual(44);
  const key = await spreadKey(page);
  const box = await key.boundingBox();
  expect(box.height).toBeGreaterThanOrEqual(44);
  await key.click();
  const t = await tables(page);
  expect(t.r1).toBe(t.r2);
  const heads = [0, 0, 0];
  GUESTS.forEach((x) => { heads[t[x.id]] += x.plusOne ? 2 : 1; });
  expect(t.j).toBeTruthy();
  expect(Math.abs(heads[1] - heads[2])).toBeLessThanOrEqual(1);
  expect(Object.values(t).every((v) => v === 1 || v === 2)).toBe(true);
});

test('SE6: without ?neu=1 the old spread is unchanged and still says groups are not kept together', async ({ page }) => {
  await boot(page, '');
  await expect(page.locator('[data-seat-keep]')).toHaveCount(0);
  await (await spreadKey(page)).click();
  await expect(page.locator('body')).toContainText('Groups aren’t kept together');
});

test('SE6: with the switch off the spread is by row, still even, and the choice is kept', async ({ page }) => {
  await boot(page, '&neu=1');
  await page.locator('[data-seat-keep] [role="switch"]').click();
  await expect(page.locator('[data-seat-keep] [role="switch"]')).toHaveAttribute('aria-checked', 'false');
  await (await spreadKey(page)).click();
  const t = await tables(page);
  const heads = [0, 0, 0];
  GUESTS.forEach((x) => { heads[t[x.id]] += x.plusOne ? 2 : 1; });
  expect(Math.abs(heads[1] - heads[2])).toBeLessThanOrEqual(1);
  expect(await page.evaluate(() => localStorage.getItem('ngw-neu-keep-households'))).toBe('0');
});

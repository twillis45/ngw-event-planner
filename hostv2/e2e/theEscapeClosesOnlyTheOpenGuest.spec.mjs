// ─── ESCAPE WITH A GUEST OPEN CLOSES THE GUEST AND NOTHING ELSE (owner 12/25/2026, "follow the recommendation"; review findings F1 and F3 of the guest-pane fix) ───
// On a wide layout the open guest used to close on Escape AND the shell also left the page (the key was unhandled). The fix marks that one Escape handled,
// and only that one: with a sheet over the guest (Add names, typed in), a portrait shell menu over it, or focus in a field, the key belongs to them.
// Six cells, real browser, the real components: (1) the guest alone: it closes, the page stays; (2) Add names with words typed: the first Escape leaves
// the field, the second closes the sheet, the guest stays throughout; (3) the portrait menu open over the guest: Escape closes the menu, the guest stays.
// Made-up plan; nothing is sent.
import { test, expect, settled, openSectionByName, dateIn } from './fixtures.mjs';
import { newPage } from './focusLandingKit.mjs';

const guests = [{ id: 'g1', name: 'Jordan Ellis', email: 'jordan@example.com', rsvp: 'Yes' }, { id: 'g2', name: 'Dee Park', email: 'dee@example.com', rsvp: 'Pending' }];
const PLAN = { id: 'esc-guest', name: 'Sunday Brunch', type: 'Brunch', date: dateIn(30), guestMode: 'list', guestEstimate: 8, guestCountSource: 'host', plusOnePolicy: 'plus_one_ok',
  kidsPolicy: 'adults_only', rsvpDeadline: dateIn(10), invitesSentAt: new Date().toISOString(), vendors: [], budget: [], timeline: [], guests };

// nine names: Find only draws from eight (FIND_FROM), and Dee, one of them, is still the guest opened
const MANY = { ...PLAN, id: 'esc-guest-many', guests: [...guests, ...['Ada Pine', 'Bo Lane', 'Cy Reed', 'Di Vale', 'Ed Moss', 'Fay Cole', 'Gus Orr'].map((n, i) => ({ id: 'm' + i, name: n, email: 'm' + i + '@example.com', rsvp: 'Yes' }))] };

const OPEN = '[data-neu-guest], aside.gk-gdetail';   // the pair's guest (depth look) or the compact pane's (the portrait shell's own look)
const boot = async (browser, vp, q, plan = PLAN) => {
  const { ctx, page } = await newPage(browser, vp);
  await page.clock.setFixedTime(new Date('2026-12-14T10:00:00'));
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); localStorage.setItem('ngw-theme', 'dark');
  }, plan);
  await page.goto(q); await settled(page);
  await openSectionByName(page, /Guests/, { settle: 700 });
  if (!q.includes('neu=1')) { await page.getByRole('button', { name: /^Replies/ }).first().click(); await page.waitForTimeout(700); }   // the portrait shell's own look keeps the replies one row in
  await (q.includes('neu=1') ? page.getByRole('button', { name: /Dee/ }).first() : page.getByText('Dee Park').first()).click();
  await expect(page.locator(OPEN).first()).toBeVisible({ timeout: 5000 });
  return { ctx, page };
};
const WIDE = { name: '1180x820', w: 1180, h: 820, touch: true };
const Q = '?elegant=1&neu=1&theme=dark&noanalytics=1';
const guestOpen = (page) => page.locator(OPEN);
const pageStays = (page) => expect(page.locator('[data-guests-kit]').first()).toBeVisible();

test('Escape with only a guest open closes the guest and the page stays', async ({ browser }) => {
  test.setTimeout(30_000);
  const { ctx, page } = await boot(browser, WIDE, Q);
  try {
    await page.keyboard.press('Escape'); await page.waitForTimeout(500);
    await expect(guestOpen(page)).toHaveCount(0);
    await pageStays(page);
  } finally { await ctx.close(); }
});

test('Escape in Add names (words typed) over an open guest: the sheet answers, the guest stays', async ({ browser }) => {
  test.setTimeout(30_000);
  const { ctx, page } = await boot(browser, WIDE, Q);
  try {
    // dispatched, not pointed: the header + sits under the ⋯ once a guest is open in the pair (seen at 1180x820; reported, not part of this fix)
    await page.locator('[data-guests-kit] .pageacts .ic[aria-label="Add names"]').dispatchEvent('click');
    const sheet = page.locator('[role="dialog"][aria-label="Add names"]');
    await expect(sheet).toBeVisible();
    await sheet.locator('textarea, input').first().fill('Ada Pine');
    await page.keyboard.press('Escape'); await page.waitForTimeout(400);
    await expect(sheet, 'the first Escape leaves the field and keeps her words').toBeVisible();
    await expect(guestOpen(page), 'the guest stays behind the sheet').not.toHaveCount(0);
    await page.keyboard.press('Escape'); await page.waitForTimeout(500);
    await expect(sheet, 'the second Escape closes the sheet').toHaveCount(0);
    await expect(guestOpen(page), 'the guest is still open after the sheet closes').not.toHaveCount(0);
  } finally { await ctx.close(); }
});

test('Escape with the portrait menu open over a guest closes the menu, the guest stays', async ({ browser }) => {
  test.setTimeout(30_000);
  const { ctx, page } = await boot(browser, { name: '834x1194', w: 834, h: 1194, touch: true }, '?elegant=1&shell=new&noanalytics=1');
  try {
    await page.locator('[data-shell-menu]').click();
    await expect(page.locator('[data-shellmenu="1"]')).not.toHaveCount(0);
    await page.keyboard.press('Escape'); await page.waitForTimeout(500);
    await expect(page.locator('[data-shellmenu="1"]'), 'the menu closed').toHaveCount(0);
    await expect(guestOpen(page), 'the guest stays').not.toHaveCount(0);
  } finally { await ctx.close(); }
});

// A FIELD'S ESCAPE IS THE FIELD'S (review GQ2, finding G1): the shell and the Guests page ask one predicate (guestsKit/escapeOwner.js), so a focused Group select,
// the Find box and select mode never lose the page to an Escape.
test('Escape on the focused Group select leaves the page and the guest as they are', async ({ browser }) => {
  test.setTimeout(30_000);
  const { ctx, page } = await boot(browser, WIDE, Q);
  try {
    const sel = page.locator('select[aria-label="Group"]').first();
    await sel.focus();
    await expect(sel).toBeFocused();
    await page.keyboard.press('Escape'); await page.waitForTimeout(500);
    await pageStays(page);
    await expect(guestOpen(page), 'the guest stays: that Escape was the select\'s').not.toHaveCount(0);
  } finally { await ctx.close(); }
});

test('Escape in the Find box over an open guest leaves the page and the guest as they are', async ({ browser }) => {
  test.setTimeout(30_000);
  const { ctx, page } = await boot(browser, WIDE, Q, MANY);
  try {
    const find = page.locator('#findguest');
    await find.fill('Ada');
    await expect(find).toBeFocused();
    await page.keyboard.press('Escape'); await page.waitForTimeout(500);
    await pageStays(page);
    await expect(find, 'the Escape left the box').not.toBeFocused();
  } finally { await ctx.close(); }
});

test('Escape in select mode ends it and the page stays', async ({ browser }) => {
  test.setTimeout(30_000);
  const { ctx, page } = await boot(browser, WIDE, Q);
  try {
    await page.keyboard.press('Escape'); await page.waitForTimeout(400);   // the guest closes
    await page.locator('[data-guests-kit]').first().focus().catch(() => {});
    await page.keyboard.press('s'); await page.waitForTimeout(500);
    await expect(page.locator('[data-select-all]').first(), 'S turned select mode on').toBeVisible();
    await page.keyboard.press('Escape'); await page.waitForTimeout(500);
    await expect(page.locator('[data-select-all]')).toHaveCount(0);
    await pageStays(page);
  } finally { await ctx.close(); }
});

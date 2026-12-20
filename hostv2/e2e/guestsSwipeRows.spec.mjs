// ─── GUESTS: SWIPE PARITY IN THE NEW LOOK (owner, 12/17/2026, slice 2) ───
// With a reply filter on, the depth look's list (the 390 plate and the wide pair's left plate) shows ROWS, the classic list's own GuestRow,
// so the swipe is the same one: open at 60px, commit at 200px, same rsvpEdit / removeGuestEdit, same Undo. With no filter the tokens stay.
// Mouse and a real touch (CDP touch events, which Chromium turns into pointer events) both drive it. Made-up plan; nothing is sent.
import path from 'node:path';
import { test, expect, settled, dateIn, openSectionByName, sheetSettled } from './fixtures.mjs';

const OUT = path.join(process.cwd(), 'review-artifacts', 'guests-swipe-rows');
const NAMES = ['Jordan Hale', 'Dee Park', 'Ana Ruiz', 'Rob Wu', 'Sam Ortiz', 'Lena Cho', 'Kim Nash', 'Priya Shah', 'Marcus Bell', 'Tess Moon', 'Omar Haddad', 'Ivy Reed', 'Noah Lund', 'Zoe Tan', 'Leo Cruz', 'Mia Fox', 'Eli Gray', 'Ruth Katz', 'Hank Ross', 'Nora Stone', 'Gus Webb', 'Ada Yang', 'Finn Zhu', 'Jade Diaz', 'Cole Pike'];
const RS = ['Yes', 'Yes', 'Yes', 'Yes', 'Yes', 'Yes', 'Yes', 'Yes', 'Yes', 'Maybe', 'Maybe', 'Maybe', 'Pending', 'Pending', 'Pending', 'Pending', 'Pending', 'Pending', 'Pending', 'Pending', 'No', 'No', 'No', 'Pending', 'Pending'];
const EV = {
  id: 'e2e-swipe-rows', name: 'New Year’s Eve Party', type: 'Party', createdAt: '2026-10-01', date: dateIn(14), startTime: '21:00', startTimeSource: 'host',
  venue: 'Home', venueKind: 'home', venueCity: 'Austin', venueState: 'TX', rsvpDeadline: dateIn(7), guestMode: 'list', guestEstimate: 25, guestCountSource: 'host',
  plusOnePolicy: 'plus_one_ok', kidsPolicy: 'adults_only', invitesSentAt: new Date(Date.now() - 5 * 86400000).toISOString(),
  guests: NAMES.map((name, i) => ({ id: 'g' + i, name, rsvp: RS[i], email: 'g' + i + '@example.com', phone: '555-01' + String(i).padStart(2, '0') })),
  vendors: [], totalBudget: 600, budget: [], foodChoices: {}, timeline: [],
};

const boot = async (page, w, h, theme = 'dark') => {
  await page.setViewportSize({ width: w, height: h });
  await page.emulateMedia({ colorScheme: theme });
  await page.addInitScript(([e, th]) => {
    localStorage.setItem('ngw-theme', th);
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, [EV, theme]);
  await page.goto('?elegant=1&neu=1&theme=' + theme); await settled(page);
  const go = page.locator('[data-neu-calm-go]'); if (await go.count()) await go.first().click();
  await openSectionByName(page, 'Guests'); await sheetSettled(page);
  await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
};
const savedOf = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events') || '[]').find((e) => e.id === 'e2e-swipe-rows'));
const rsvpOf = async (page, id) => ((await savedOf(page)).guests.find((g) => g.id === id) || {}).rsvp;

// A real drag: a mouse (pointer events from a mouse) or a finger (CDP touch events, which Chromium turns into pointer events).
const drag = async (page, box, dx, kind) => {
  // Start on the side the drag leaves from (a mouse that leaves the row stops sending it moves; a finger is captured).
  const x = dx > 0 ? box.x + 24 : box.x + box.width - 24, y = box.y + box.height / 2;
  if (kind === 'mouse') {
    await page.mouse.move(x, y); await page.mouse.down();
    for (let s = 1; s <= 12; s++) await page.mouse.move(x + (dx * s) / 12, y);
    await page.mouse.up(); return;
  }
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
  for (let s = 1; s <= 12; s++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + (dx * s) / 12, y }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await cdp.detach();
};

for (const [w, h] of [[390, 844], [1194, 834], [1440, 900]]) {
  const wide = w >= 1024;
  const LIST = wide ? '[data-gp-pane="replies"]' : '[data-neu-guests]';
  const pickKey = (page, k) => page.locator((wide ? '[data-gp-pane="replies"] button' : '[data-reply-strip] button') + '[data-reply-key="' + k + '"]');
  const row = (page, id) => page.locator(LIST + ' .row.guest[data-guest="' + id + '"]');

  test(`${w}: no filter keeps the tokens; a filter shows rows`, async ({ page }) => {
    await boot(page, w, h);
    await expect(page.locator(LIST + ' .neu-g-tok').first()).toBeVisible();
    await expect(page.locator(LIST + ' .row.guest')).toHaveCount(0);
    await expect(page.locator(LIST + ' .swipe')).toHaveCount(0);
    await pickKey(page, 'pending').click();
    await expect(page.locator(LIST + ' .row.guest')).toHaveCount(10);
    await expect(page.locator(LIST + ' .neu-g-tok')).toHaveCount(0);
    // Nothing is opened, so no row says it is the selected one (the pair's right plate shows Updates, not a guest).
    await expect(page.locator(LIST + ' .row.guest[aria-selected="true"]')).toHaveCount(0);
    await pickKey(page, 'pending').click();   // tap again clears it: tokens are back
    await expect(page.locator(LIST + ' .row.guest')).toHaveCount(0);
    await expect(page.locator(LIST + ' .neu-g-tok').first()).toBeVisible();
  });

  for (const kind of ['mouse', 'touch']) {
    test(`${w}, ${kind}: 70px opens, 205px commits the reply, the saved line shows with Undo, Undo restores`, async ({ page }) => {
      await boot(page, w, h);
      await pickKey(page, 'pending').click();
      const r = row(page, 'g12');
      await r.scrollIntoViewIfNeeded();
      await drag(page, await r.boundingBox(), 40, kind);
      await expect(page.locator(LIST + ' .swipe:has([data-guest="g12"])')).not.toHaveAttribute('data-dir', /right|left/);   // 40px does nothing
      await drag(page, await r.boundingBox(), 70, kind);
      await expect(page.locator(LIST + ' .swipe:has([data-guest="g12"])')).toHaveAttribute('data-dir', 'right');   // 70px opens
      expect(await rsvpOf(page, 'g12')).toBe('Pending');
      await page.locator(LIST + ' .swipe:has([data-guest="g12"]) .acts.right .a.ok').click();   // the open action is a real key too
      expect(await rsvpOf(page, 'g12')).toBe('Yes');
      const done = page.locator('p.done[data-done][role="status"]');
      await expect(done).toHaveCount(1);   // the saved line is drawn once
      await expect(done).toContainText('Noah');
      const inView = async () => { const b = await done.boundingBox(); return b && b.y >= 0 && b.y + b.height <= h; };
      expect(await inView(), 'the saved line is in view').toBe(true);
      await done.getByRole('button', { name: 'Undo' }).click();
      expect(await rsvpOf(page, 'g12')).toBe('Pending');
      await expect(row(page, 'g12')).toBeVisible();
      // 205px: the long swipe commits
      const r2 = row(page, 'g13'); await r2.scrollIntoViewIfNeeded();
      await drag(page, await r2.boundingBox(), 205, kind);
      await expect.poll(() => rsvpOf(page, 'g13')).toBe('Yes');
      await expect(done).toHaveCount(1);
      expect(await inView(), 'the saved line is in view after a long swipe').toBe(true);
      await done.getByRole('button', { name: 'Undo' }).click();
      expect(await rsvpOf(page, 'g13')).toBe('Pending');
    });
  }

  test(`${w}: swipe-Remove, then Undo; the left swipe commits Can't make it`, async ({ page }) => {
    await boot(page, w, h);
    await pickKey(page, 'pending').click();
    const r = row(page, 'g14'); await r.scrollIntoViewIfNeeded();
    await drag(page, await r.boundingBox(), -70, 'mouse');
    await expect(page.locator(LIST + ' .swipe:has([data-guest="g14"])')).toHaveAttribute('data-dir', 'left');
    await page.locator(LIST + ' .swipe:has([data-guest="g14"]) .acts.left .a.rm').click();
    expect((await savedOf(page)).guests.some((g) => g.id === 'g14')).toBe(false);
    const done = page.locator('p.done[data-done][role="status"]');
    await expect(done).toHaveCount(1);
    const b = await done.boundingBox(); expect(b.y >= 0 && b.y + b.height <= h, 'the saved line is in view').toBe(true);
    await done.getByRole('button', { name: 'Undo' }).click();
    expect((await savedOf(page)).guests.some((g) => g.id === 'g14')).toBe(true);
    const r2 = row(page, 'g15'); await r2.scrollIntoViewIfNeeded();
    await drag(page, await r2.boundingBox(), -205, 'mouse');
    await expect.poll(() => rsvpOf(page, 'g15')).toBe('No');
  });

  test(`${w}: no sideways scroll, and a tap on a row opens the guest`, async ({ page }) => {
    await boot(page, w, h);
    await pickKey(page, 'yes').click();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await row(page, 'g1').click();
    await expect(wide ? page.locator('[data-sib-heading]').first() : page.getByRole('dialog', { name: 'Dee Park' }).getByRole('heading', { name: 'Dee Park' })).toContainText('Dee Park');
  });

  test(`${w}: the keyboard does what the swipe does (Enter opens the guest, whose own keys set the reply)`, async ({ page }) => {
    await boot(page, w, h);
    await pickKey(page, 'pending').click();
    await row(page, 'g12').focus(); await page.keyboard.press('Enter');
    await expect(wide ? page.locator('[data-sib-heading]').first() : page.getByRole('dialog', { name: 'Noah Lund' }).getByRole('heading', { name: 'Noah Lund' })).toContainText('Noah Lund');
    const keys = wide ? page.locator('[data-gp-detail]') : page.getByRole('dialog', { name: 'Noah Lund' });
    await keys.getByRole('group', { name: 'Reply' }).getByRole('button', { name: /Coming|Yes/ }).first().click();
    await expect.poll(() => rsvpOf(page, 'g12')).toBe('Yes');
  });
}

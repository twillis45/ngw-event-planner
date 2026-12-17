// ─── SELECT SEVERAL GUESTS, THEN MARK, NUDGE OR REMOVE (owner 12/17/2026, slice 3) ───
// NOT self-pinned: it runs in every project (desktop, wide, mobile 430 touch, landscape, tablet 768, tablet-land 1024x768, tablet-tall 1024x1366) at the
// project's own viewport, because the owner asked that the phone and the iPad be covered. The layout differs by project (the phone's tokens and a filter's rows, an
// upright iPad's folded groups, the wide pair's left plate), so every step below reaches "the No reply names" the way that layout does and then asserts the same things:
//   * Select guests (the three-dots menu), S, Shift-click and (touch) a hold turn select mode on; Done and Escape turn it off.
//   * "Select all N" covers only what is shown; Find trims the selection to what it shows.
//   * A bulk mark writes ONLY guests[i].rsvp, in ONE change, with ONE Undo, and says "Nothing was sent".
//   * A bulk remove is one change with one Undo and no confirm.
//   * Nudge-selected names who cannot be reached, keeps the 3-day rule, and sends nothing. Made-up plan (@example.com), every API mocked.
import { test, expect, settled, dateIn, openSectionByName, sheetSettled } from './fixtures.mjs';

const NAMES = ['Jordan Hale', 'Dee Park', 'Ana Ruiz', 'Rob Wu', 'Sam Ortiz', 'Lena Cho', 'Kim Nash', 'Priya Shah', 'Marcus Bell', 'Tess Moon', 'Omar Haddad', 'Ivy Reed', 'Noah Lund', 'Zoe Tan', 'Leo Cruz', 'Mia Fox', 'Eli Gray', 'Ruth Katz', 'Hank Ross', 'Nora Stone', 'Gus Webb', 'Ada Yang', 'Finn Zhu', 'Jade Diaz', 'Cole Pike'];
// 9 coming, 3 maybe, 11 no reply (Gus Webb has no phone or email; Noah Lund was nudged yesterday), 2 can't make it.
const RS = ['Yes', 'Yes', 'Yes', 'Yes', 'Yes', 'Yes', 'Yes', 'Yes', 'Yes', 'Maybe', 'Maybe', 'Maybe', 'Pending', 'Pending', 'Pending', 'Pending', 'Pending', 'Pending', 'Pending', 'Pending', 'Pending', 'No', 'No', 'Pending', 'Pending'];
const PENDING = NAMES.filter((_, i) => RS[i] === 'Pending');
const mk = (id) => ({
  id, name: 'New Year’s Eve Party', type: 'Party', createdAt: '2026-10-01', date: dateIn(14), startTime: '21:00', startTimeSource: 'host',
  venue: 'Home', venueKind: 'home', venueCity: 'Austin', venueState: 'TX', rsvpDeadline: dateIn(7), guestMode: 'list', guestEstimate: 25, guestCountSource: 'host',
  plusOnePolicy: 'plus_one_ok', kidsPolicy: 'adults_only', invitesSentAt: new Date(Date.now() - 5 * 86400000).toISOString(),
  guests: NAMES.map((name, i) => ({
    id: 'g' + i, name, rsvp: RS[i], invitedAt: new Date(Date.now() - 5 * 86400000).toISOString(), invitedVia: 'email',
    ...(name === 'Gus Webb' ? {} : { email: 'g' + i + '@example.com', phone: '555-01' + String(i).padStart(2, '0') }),
    ...(name === 'Noah Lund' ? { nudgedAt: new Date(Date.now() - 86400000).toISOString(), nudgedVia: 'email' } : {}),
    ...(i === 0 ? { plusOne: 'Pat Hale' } : {}),
  })),
  vendors: [], totalBudget: 600, budget: [], foodChoices: {}, timeline: [],
});

const stored = (page, id) => page.evaluate((i) => { const l = JSON.parse(localStorage.getItem('ngw-hostv2-custom-events') || '[]'); const e = l.find((x) => x.id === i); return e ? e.guests : null; }, id);
const boot = async (page, id) => {
  const sent = [];
  page.on('request', (r) => { if (r.method() !== 'GET' && /e2e-mock\.invalid/.test(r.url()) && /message|nudge|send|sms|email|invite/i.test(r.url())) sent.push(r.method() + ' ' + r.url()); });
  const ev = mk(id);
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, ev);
  await page.goto('?elegant=1&neu=1'); await settled(page);
  const go = page.locator('[data-neu-calm-go]'); if (await go.count()) await go.first().click();
  await openSectionByName(page, 'Guests'); await sheetSettled(page);
  return { ev, sent };
};
// The No reply names on screen, however this layout shows them: the reply key where the layout has one, else the folded group.
const showPending = async (page) => {
  const key = page.locator('button[data-reply-key="pending"]').first();
  if (await key.count() && await key.isVisible()) { await key.click(); return 'key'; }
  const grp = page.locator('[data-group="pending"]'); await expect(grp).toBeVisible();
  if ((await grp.getAttribute('aria-expanded')) !== 'true') await grp.click();
  return 'group';
};
const rowsOf = (page) => page.locator('[data-guests-kit="guests"] .row.guest');
const bar = (page) => page.locator('[data-select-bar]');
const startViaMenu = async (page) => {
  await page.locator('.pageacts [aria-label="More"], [aria-label="More"].ic').first().click();
  const item = page.locator('[data-select-guests]'); await expect(item).toBeVisible();
  await item.click();
  await expect(bar(page)).toBeVisible();
};
const tapName = (page, name) => rowsOf(page).filter({ hasText: name }).first().click();
const guestsNow = async (page, id) => { await expect.poll(async () => (await stored(page, id)) ? 1 : 0).toBe(1); return stored(page, id); };

test('the three-dots menu turns select mode on; names are checked; one mark is one change with one Undo, rsvp only, nothing sent', async ({ page }) => {
  const id = 'e2e-sel-mark-' + Date.now();
  const { ev, sent } = await boot(page, id);
  const before = ev.guests;
  const how = await showPending(page);
  await expect(rowsOf(page)).toHaveCount(how === 'key' || how === 'group' ? PENDING.length : 0);
  await startViaMenu(page);
  await expect(page.locator('[data-select-all]')).toContainText('Select all ' + PENDING.length);
  await expect(page.locator('[data-select-count]')).toHaveText('Tap names to select them');
  for (const n of ['Noah Lund', 'Zoe Tan', 'Gus Webb']) await tapName(page, n);
  await expect(page.locator('[data-select-count]')).toHaveText('3 selected');
  await expect(rowsOf(page).filter({ hasText: 'Zoe Tan' }).first()).toHaveAttribute('aria-checked', 'true');
  // Mark them coming: ONE change; the line with Undo is in the bar; selection clears.
  await bar(page).locator('[data-mark="Yes"]').click();
  const line = bar(page).locator('[data-done]');
  await expect(line).toContainText('You marked 3 as coming.');
  await expect(line).toContainText('Nothing was sent.');
  const undo = line.locator('button');
  await expect(undo).toHaveText('Undo'); await expect(undo).toBeInViewport();
  const g1 = await guestsNow(page, id);
  expect(g1.filter((g) => g.rsvp === 'Yes').length).toBe(9 + 3);
  g1.forEach((g, i) => { const w = before[i]; if (['Noah Lund', 'Zoe Tan', 'Gus Webb'].includes(g.name)) { expect(g.rsvp).toBe('Yes'); const { rsvp: _a, ...r } = g; const { rsvp: _b, ...rw } = w; expect(r, g.name + ': only the reply changed').toEqual(rw); } else expect(g, g.name + ' untouched').toEqual(w); });
  await expect(page.locator('[data-select-count]')).toHaveText('Tap names to select them');
  // One Undo puts all three back.
  await expect(bar(page).locator('[data-done] button')).toHaveCount(1);
  await undo.click();
  await expect.poll(async () => JSON.stringify(await stored(page, id))).toBe(JSON.stringify(before));
  expect(sent, 'marking sends nothing').toEqual([]);
  // Done leaves select mode: no bar, and the list is the list's own again.
  await page.locator('[data-select-done]').click();
  await expect(bar(page)).toHaveCount(0);
  await expect(page.locator('[data-select-all]')).toHaveCount(0);
});

test('nudge the selected: names who cannot be reached and who was nudged lately, keeps the 3-day rule, sends nothing', async ({ page }) => {
  const id = 'e2e-sel-nudge-' + Date.now();
  const { sent } = await boot(page, id);
  await showPending(page); await startViaMenu(page);
  for (const n of ['Noah Lund', 'Zoe Tan', 'Gus Webb']) await tapName(page, n);
  const note = page.locator('[data-select-note]');
  await expect(note).toContainText('Gus Webb has no phone or email, so they won’t get the nudge.');
  await expect(note).toContainText('Noah Lund was nudged in the last 3 days.');
  await expect(note).toContainText('Selecting sends nothing.');
  expect(await note.textContent(), 'never a guessed pronoun').not.toMatch(/\b(he|she|his|her|him)\b/i);
  const key = page.locator('[data-select-nudge]');
  await expect(key).toHaveText(/Nudge the one you can reach/);
  await key.click();
  const sheet = page.locator('[role="dialog"][aria-label="Nudge"]');
  await expect(sheet).toBeVisible();
  await expect(sheet.locator('.sheethead h2')).toHaveText('Nudge the one you can reach');
  await expect(sheet).not.toContainText('Noah Lund');         // the 3-day rule holds for a crowd
  await expect(sheet).not.toContainText('Gus Webb');
  expect(sent, 'opening the nudge sends nothing').toEqual([]);
  await sheet.locator('.sheethead .link').click();
  // Nobody reachable selected: the key says so and is off.
  await page.locator('[data-select-all]').click(); await page.locator('[data-select-all]').click();   // all, then none
  await tapName(page, 'Gus Webb');
  await expect(key).toHaveText('No one selected can be nudged'); await expect(key).toBeDisabled();
  expect(sent).toEqual([]);
});

test('Select all covers only what is shown, and Find trims the selection to what it shows', async ({ page }) => {
  const id = 'e2e-sel-all-' + Date.now();
  await boot(page, id);
  await showPending(page); await startViaMenu(page);
  const all = page.locator('[data-select-all]');
  await all.click();
  await expect(page.locator('[data-select-count]')).toHaveText(PENDING.length + ' selected');
  await expect(all).toHaveAttribute('aria-checked', 'true');
  // Find narrows the list; what is hidden is no longer selected.
  await page.locator('#findguest').fill('Zoe');
  await expect(rowsOf(page)).toHaveCount(1);
  await expect(page.locator('[data-select-count]')).toHaveText('1 selected');
  await expect(page.locator('[data-select-all]')).toContainText('Select all 1');
  await page.locator('#findguest').fill('');
  await expect(rowsOf(page)).toHaveCount(PENDING.length);
  await expect(page.locator('[data-select-count]')).toHaveText('1 selected');   // the hidden ones did not come back
  await all.click();                                                            // some -> all
  await expect(page.locator('[data-select-count]')).toHaveText(PENDING.length + ' selected');
  await all.click();                                                            // all -> none
  await expect(page.locator('[data-select-count]')).toHaveText('Tap names to select them');
});

test('remove several: one change, one Undo, no confirm, nobody told', async ({ page }) => {
  const id = 'e2e-sel-rm-' + Date.now();
  const { ev, sent } = await boot(page, id);
  let dialogs = 0; page.on('dialog', (d) => { dialogs += 1; d.dismiss(); });
  await showPending(page); await startViaMenu(page);
  for (const n of ['Mia Fox', 'Eli Gray', 'Ruth Katz']) await tapName(page, n);
  await bar(page).locator('[data-select-remove]').click();
  await expect(bar(page).locator('[data-done]')).toContainText('Removed 3 guests. Nobody was told.');
  await expect(bar(page).locator('[data-done] button')).toHaveCount(1);
  expect(dialogs, 'no confirm dialog').toBe(0);
  const g = await guestsNow(page, id);
  expect(g.map((x) => x.name)).toEqual(NAMES.filter((n) => !['Mia Fox', 'Eli Gray', 'Ruth Katz'].includes(n)));
  await bar(page).locator('[data-done] button').click();
  await expect.poll(async () => JSON.stringify(await stored(page, id))).toBe(JSON.stringify(ev.guests));
  expect(sent).toEqual([]);
});

test('S turns select mode on and off, Escape leaves it, Shift-click a name starts it with that name checked', async ({ page }) => {
  const id = 'e2e-sel-keys-' + Date.now();
  await boot(page, id);
  await showPending(page);
  await page.keyboard.press('s');
  await expect(bar(page)).toBeVisible();
  await page.keyboard.press('s');
  await expect(bar(page)).toHaveCount(0);
  await page.keyboard.press('s'); await expect(bar(page)).toBeVisible();
  await page.keyboard.press('Escape'); await expect(bar(page)).toHaveCount(0);
  // typing in Find is never a shortcut
  await page.locator('#findguest').fill('s'); await expect(bar(page)).toHaveCount(0);
  await page.locator('#findguest').fill('');
  // Shift-click a name (a row here; a token on the phone's plain list is the same hook)
  await rowsOf(page).filter({ hasText: 'Zoe Tan' }).first().click({ modifiers: ['Shift'] });
  await expect(bar(page)).toBeVisible();
  await expect(page.locator('[data-select-count]')).toHaveText('1 selected');
  await expect(rowsOf(page).filter({ hasText: 'Zoe Tan' }).first()).toHaveAttribute('aria-checked', 'true');
});

test('touch: holding a name turns select mode on with it checked; a drag is still a scroll', async ({ page }, info) => {
  test.skip(!info.project.use.hasTouch, 'a hold needs touch: the mobile project');
  const id = 'e2e-sel-hold-' + Date.now();
  await boot(page, id);
  await showPending(page);
  const row = rowsOf(page).filter({ hasText: 'Zoe Tan' }).first();
  await row.scrollIntoViewIfNeeded();
  const b = await row.boundingBox();
  const cdp = await page.context().newCDPSession(page);
  const x = Math.round(b.x + b.width / 2), y = Math.round(b.y + b.height / 2);
  // A drag past the slop cancels the hold (it is a scroll or a swipe).
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y + 30 }] });
  await page.waitForTimeout(800);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await expect(bar(page)).toHaveCount(0);
  // A hold on the spot turns it on.
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
  await page.waitForTimeout(800);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await expect(bar(page)).toBeVisible();
  await expect(page.locator('[data-select-count]')).toHaveText('1 selected');
  // the lift did not also open the guest
  await expect(page.locator('[role="dialog"][aria-label]:not([data-guests-kit]) .sheethead')).toHaveCount(0);
});

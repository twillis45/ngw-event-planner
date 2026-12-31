// ─── A CLICK ON AN ITEM LANDS ON THE ITEM (owner, 12/18/2026) ───────────────────────────────────────────────────
// "When an item referenced on Next step is clicked, it should take you to the actual item or field where you can make the change and
// take the action." Built app. The destination is asserted three ways: its own element is on screen, inside the viewport, and has the focus
// ([data-landed] on a control, or the step's own row in the checklist). The fixtures come from the engine's own playbookChecklist
// (clicksLandFixtures.json): a Day Party 10 days out made 60 days ago, and a Birthday 12 days out with a past-due balance and a deposit due
// in 3 days. The clock is fixed at 12/18/2026; nothing goes on the network.
// Its own viewports (1440x900 for the big-screen rows, 390x844 for the phone Calendar), so it is self-pinned.
import { test, expect, settled, openSectionByName, partTitle } from './fixtures.mjs';
import { readFileSync } from 'node:fs';

const FX = JSON.parse(readFileSync(new URL('./clicksLandFixtures.json', import.meta.url), 'utf8'));
const DESK = { width: 1440, height: 900 };
const PHONE = { width: 390, height: 844 };

const boot = async (page, ev, { viewport = DESK, calm = false, query = '?elegant=1&neu=1&theme=dark' } = {}) => {
  await page.setViewportSize(viewport);
  await page.clock.setFixedTime(new Date('2026-12-18T10:00:00'));
  await page.addInitScript(([e, seen]) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); if (seen) sessionStorage.setItem('ngw-neu-calm-seen', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); localStorage.setItem('ngw-theme', 'dark');
  }, [ev, !calm]);
  await page.goto('./' + query);
  await settled(page);
};

// The destination: the element is there, wholly inside the viewport, and focused (self or a control inside).
const landedOn = async (page, sel, timeout = 6000) => {
  await expect.poll(() => page.evaluate((sel) => {
    const el = [...document.querySelectorAll(sel)].find((e) => e.getClientRects().length);
    if (!el) return 'missing';
    const r = el.getBoundingClientRect(); const vh = window.innerHeight, vw = window.innerWidth;
    if (r.top < 0 || r.left < 0 || r.bottom > vh || r.right > vw) return 'out of view';
    const a = document.activeElement;
    if (!(a === el || el.contains(a))) return 'not focused: ' + (a ? a.tagName + '.' + String(a.className).slice(0, 30) : 'none');
    return 'ok';
  }, sel), { timeout, message: 'the landing ' + sel }).toBe('ok');
};
const calmUp = (page) => expect(page.locator('[data-neu-calm]')).toHaveCount(1, { timeout: 8000 });
const calmGone = (page) => expect(page.locator('[data-neu-calm]')).toHaveCount(0, { timeout: 8000 });
const HIRE = '[data-hr-role].is-lit [data-hr-hire]';

test.describe('the calm entry: each row opens its item', () => {
  test('the lead row (Resolve 5 decisions) opens Calls to make', async ({ page }) => {
    await boot(page, FX.dayparty, { calm: true });
    await calmUp(page);
    await page.locator('[data-calm-item="0"]').click();
    await calmGone(page);
    await expect(partTitle(page)).toHaveText(/Calls to make/);
  });
  test('"Book the DJ" opens Hiring, on the first role to hire, with focus', async ({ page }) => {
    await boot(page, FX.dayparty, { calm: true });
    await calmUp(page);
    await page.locator('.neu-calm-row', { hasText: 'Book the DJ' }).click();
    await calmGone(page);
    await expect(partTitle(page)).toHaveText(/People you.re hiring/);
    await landedOn(page, HIRE);
    await expect(page.locator(HIRE)).toHaveAttribute('data-landed', '');
  });
  test('"Plan the food" opens where the board’s own Then row opens it', async ({ page }) => {
    await boot(page, FX.dayparty, { calm: true });
    await calmUp(page);
    await page.locator('.neu-calm-row', { hasText: 'Plan the food' }).click();
    await calmGone(page);
    const fromCalm = await partTitle(page).textContent();
    expect(fromCalm).toMatch(/Food/);
    // The same click on the board, in a fresh page.
    await page.evaluate(() => sessionStorage.setItem('ngw-neu-calm-seen', '1'));
    await page.reload(); await settled(page);
    await page.locator('.ef-row', { hasText: 'Plan the food' }).first().click();
    await expect(partTitle(page)).toHaveText(fromCalm);
  });
});

test('the board’s "Book the DJ" row lands on the first role to hire, not the bare list', async ({ page }) => {
  await boot(page, FX.dayparty);
  await page.locator('.ef-row', { hasText: 'Book the DJ' }).first().click();
  await expect(partTitle(page)).toHaveText(/People you.re hiring/);
  await landedOn(page, HIRE);
});

test.describe('the Calendar: an item acts and lands', () => {
  test('the rail’s "Deposit due" opens that day with the row focused, and the row opens the vendor’s Money', async ({ page }) => {
    await boot(page, FX.money);
    await page.locator('[data-neu-rail-b]', { hasText: 'Deposit due' }).first().click();
    await landedOn(page, '[data-calendar] [data-cal-picked] button[data-cal-route]');
    await expect(page.locator('[data-calendar] [data-cal-picked]')).toContainText('Deposit due · Sweet Cakes');
    await page.locator('[data-calendar] [data-cal-picked] button[data-cal-route]').click();
    await expect(page.locator('[data-calendar]')).toHaveCount(0);
    // The vendor's card is open on its Money tab, with "Agreed to pay" on screen.
    await expect(page.locator('[data-vtabkey="money"][aria-selected="true"], [data-vtabkey="money"][aria-pressed="true"], [data-vtab-on="money"]').first()).toBeVisible();
    await expect.poll(() => page.evaluate(() => { const el = document.getElementById('v-cost-v-cake'); if (!el || !el.getClientRects().length) return 'hidden'; const r = el.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight ? 'ok' : 'out of view'; }), { timeout: 6000 }).toBe('ok');
  });
  test('a late step’s sheet offers where its work is done, and opens the checklist at that step', async ({ page }) => {
    await boot(page, FX.dayparty, { viewport: PHONE, query: '?elegant=1' });
    await openSectionByName(page, 'Calendar');
    const cal = page.locator('[data-calendar]');
    await expect(cal).toBeVisible();
    await cal.locator('[data-today-group="late"]').getByRole('button', { name: /^Send the invite/ }).first().click();
    const sheet = page.getByRole('dialog', { name: /^Send the invite/ });
    await expect(sheet).toBeVisible();
    await expect(sheet.locator('[data-cal-step-target]')).toBeVisible();
    await sheet.getByRole('button', { name: 'Open in your checklist' }).click();
    await expect(partTitle(page)).toHaveText('Your checklist');
    await expect.poll(() => page.evaluate(() => { const el = document.querySelector('[data-step-row="pbt-cl-dayparty-t_invite"]'); if (!el || !el.getClientRects().length) return 'missing'; if (!el.querySelector('[data-step-open]')) return 'not open'; const r = el.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight ? 'ok' : 'out of view'; }), { timeout: 6000 }).toBe('ok');
  });
});

test('Calls to make is one number: the Next step row, the calm lead and the Calls page agree', async ({ page }) => {
  await boot(page, FX.dayparty, { calm: true });
  await calmUp(page);
  const lead = await page.locator('[data-calm-item="0"]').innerText();
  const said = Number((/Resolve (\d+) decisions/.exec(lead) || [])[1]);
  expect(said, 'the calm lead names a count: ' + lead).toBeGreaterThan(1);
  await page.keyboard.press('Enter');
  await calmGone(page);
  await expect(page.locator('[data-panel-calls] .ef-cnt')).toHaveText(String(said));
  await page.locator('[data-panel-calls]').click();
  await expect(partTitle(page)).toHaveText(/Calls to make/);
  // The page's own open calls: the card in front of you and every row beside it (Option C), the same number.
  await expect.poll(() => page.locator('[data-parts-kit]:not([data-under])').first().evaluate((el) => el.querySelectorAll('[data-neu-call]').length), { timeout: 6000 }).toBe(said);
});

// A cookout whose hiring list has the DJ second (the Pitmaster first), with the DJ step due today: the step must land on the DJ, not on
// whichever role is first.
const COOKOUT = { ...FX.dayparty, id: 'cl-cookout', name: 'Backyard cookout', type: 'The Cookout',
  timeline: [{ id: 'pbt-cl-cookout-t_music', week: '10 days out', leadDays: -10, task: 'Book the DJ or build the playlist (old-school R&B, line dances, grown-folks slow jams); test the speaker', done: false, owner: '', category: 'planning', phase: 'logistics', provenance: { source: 'The Cookout playbook', taskId: 't_music' } }] };
const DJ_HIRE = '[data-hr-role="DJ"] [data-hr-hire]';
const savedEvent = (page, id) => page.evaluate((id) => { const l = JSON.parse(localStorage.getItem('ngw-hostv2-custom-events') || '[]'); return l.find((e) => e.id === id) || null; }, id);

test.describe('review fixes (12/18/2026)', () => {
  test('a calm row never records anything: the balance row opens the vendor’s Money with the Mark control unpressed', async ({ page }) => {
    await boot(page, FX.money, { calm: true });
    await calmUp(page);
    const lead = 'Send payment to DJ Marlo';
    const tapped = page.locator('.neu-calm-row', { hasText: lead });
    await expect(tapped, 'the row the test taps is on the calm entry').toHaveCount(1);
    await tapped.click();
    await calmGone(page);
    await page.waitForTimeout(600);
    const ev = await savedEvent(page, FX.money.id);
    const dj = (ev.vendors || []).find((v) => v.id === 'v-dj');
    expect(dj.balancePaid, 'the balance is still unpaid after tapping "' + lead + '"').not.toBe(true);
    for (const v of ev.vendors || []) expect(v.status, v.id + ' stays as it was').toBe(((FX.money.vendors || []).find((x) => x.id === v.id) || {}).status);
    await expect(page.locator('body')).not.toContainText(/balance marked paid/i);
    // It opened the vendor's card on the money, where the host records the payment herself.
    await expect(page.locator('#v-cost-v-dj')).toBeAttached({ timeout: 6000 });
    await expect(page.locator('[data-vtabkey="money"][aria-selected="true"], [data-vtabkey="money"][aria-pressed="true"], [data-vtab-on="money"]').first()).toBeVisible();
    await expect(page.locator('body')).toContainText('DJ Marlo');
    await expect(page.getByRole('button', { name: /Mark paid in full/ }).first(), 'the balance is still waiting to be recorded by a hold').toBeVisible();
  });
  test('Enter on a focused calm row opens that row’s item, not the plan', async ({ page }) => {
    await boot(page, FX.dayparty, { calm: true });
    await calmUp(page);
    await page.locator('.neu-calm-row', { hasText: 'Book the DJ' }).focus();
    await page.keyboard.press('Enter');
    await calmGone(page);
    await expect(partTitle(page)).toHaveText(/People you.re hiring/);
  });
  test('"Book the DJ" on a plan where the DJ is not first lands on the DJ’s Hire key', async ({ page }) => {
    await boot(page, COOKOUT, { viewport: PHONE });
    await openSectionByName(page, 'Calendar');
    const cal = page.locator('[data-calendar]');
    await expect(cal).toBeVisible();
    await cal.getByRole('button', { name: /^Book the DJ/ }).first().click();
    const sheet = page.getByRole('dialog', { name: /^Book the DJ/ });
    await expect(sheet).toBeVisible();
    await sheet.locator('[data-cal-step-target]').click();
    await expect(partTitle(page)).toHaveText(/People you.re hiring/);
    await landedOn(page, DJ_HIRE);
  });
  // The DJ, not the baker: a baker has no promise list (vendorKinds, owner "approve all three", 12/29).
  test('a vendor’s promise row on the Calendar opens that vendor’s card on its paperwork', async ({ page }) => {
    await boot(page, FX.money, { viewport: PHONE });
    await openSectionByName(page, 'Calendar');
    await expect(page.locator('[data-calendar]')).toBeVisible();
    await page.locator('[data-calendar] button[data-cal-route]', { hasText: 'DJ Marlo: Arrival time' }).first().click();
    await expect(page.locator('[data-calendar]')).toHaveCount(0);
    await expect(page.locator('[data-vtabkey="papers"][aria-selected="true"], [data-vtabkey="papers"][aria-pressed="true"], [data-vtab-on="papers"]').first()).toBeVisible();
    await expect(page.locator('body')).toContainText('DJ Marlo');
  });
  test('the reply-by row on the Calendar opens the guest list, and says nothing about a guest it does not open', async ({ page }) => {
    const ev = { ...FX.money, id: 'cl-replies', guestMode: 'list', rsvpDeadline: '2026-12-22', invitesSentAt: null,
      guests: [{ id: 'g1', name: 'Ana Ruiz', rsvp: '' }, { id: 'g2', name: 'Ben Cole', rsvp: '' }] };
    await boot(page, ev, { viewport: PHONE, query: '?elegant=1' });
    await openSectionByName(page, 'Calendar');
    await expect(page.locator('[data-calendar]')).toBeVisible();
    const row = page.locator('[data-calendar] button[data-cal-route]', { hasText: 'Replies due' }).first();
    await expect(row).toBeVisible();
    await row.click();
    await expect(page.locator('[data-calendar]')).toHaveCount(0);
    await expect(partTitle(page)).toHaveText(/Guest|guests|Who/i);
  });
});

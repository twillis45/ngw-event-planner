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

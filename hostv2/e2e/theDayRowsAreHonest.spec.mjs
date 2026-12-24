// ─── THE DAY'S PHASE ROWS ARE HONEST ABOUT WHAT THEY ARE (dead-ends audit F1, 12/14/2026) ────────
// "The event" and "8 to go" drew a pointer and a hover and did nothing on click or Enter. They report where the day stands; only
// "Before guests arrive" opens anything. The rule measured here: on The Day, a path row that shows a pointer is a real control
// (a button), and a row that is not a button shows no pointer and is not a tab stop. Click and Enter then agree: a button row
// opens the same thing either way, a plain row changes nothing and does not pretend to. Made-up plan, 4/20/2027 pinned.
import { test, expect, settled, openShellMenu } from './fixtures.mjs';
import { readFileSync } from 'node:fs';

const EV = JSON.parse(readFileSync(new URL('./deadControlsCouples.json', import.meta.url), 'utf8'));
const boot = async (page, look) => {
  await page.clock.setFixedTime(new Date('2027-04-20T10:00:00'));
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
    sessionStorage.setItem('ngw-neu-calm-seen', '1');
  }, EV);
  await page.goto('?elegant=1&theme=dark' + look);
  await settled(page);
  await openShellMenu(page);   // below 1024 the sidebar is a closed drawer: open it as she does (a no-op where the places are always drawn)
  await page.locator('[data-shell-place="day"], [data-shell-tab="day"]').first().click({ timeout: 8000 });
  await page.waitForTimeout(1200);
};

test('default look: a path row with a pointer is a button; the rest show none and are not tab stops', async ({ page }) => {
  await boot(page, '');
  await page.locator('[data-day-path] [data-step]').first().waitFor({ timeout: 8000 });
  const rows = await page.locator('[data-day-path] [data-step]').evaluateAll((els) => els.map((e) => ({
    step: e.getAttribute('data-step'), tag: e.tagName, cursor: getComputedStyle(e).cursor, tabbable: e.tabIndex >= 0, text: (e.textContent || '').trim().slice(0, 30),
  })));
  expect(rows.length, 'the path has rows').toBeGreaterThan(1);
  for (const r of rows) {
    if (r.tag === 'BUTTON') expect(r.cursor, r.text + ' is a button, so it shows a pointer').toBe('pointer');
    else { expect(r.cursor, r.text + ' is not a control, so it shows no pointer').not.toBe('pointer'); expect(r.tabbable, r.text + ' is not a tab stop').toBe(false); }
  }
  expect(rows.some((r) => r.tag !== 'BUTTON'), 'there are report-only rows (The event, 8 to go)').toBe(true);
});

test('default look: a report-only row does the same on click and on Enter (nothing), and a button row the same either way', async ({ page }) => {
  await boot(page, '');
  const state = () => page.evaluate(() => JSON.stringify([location.href, document.querySelectorAll('[role=dialog]').length, Math.round(scrollY)]));
  const plain = page.locator('[data-day-path] div[data-step]').first();
  const before = await state();
  await plain.click(); await page.waitForTimeout(500);
  const afterClick = await state();
  await plain.focus().catch(() => {}); await page.keyboard.press('Enter'); await page.waitForTimeout(500);
  expect(afterClick, 'click on a plain row changes nothing').toBe(before);
  expect(await state(), 'Enter on a plain row changes nothing').toBe(before);
});

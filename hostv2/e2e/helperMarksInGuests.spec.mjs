// ─── HELPER MARKS IN GUESTS (?neu=1; owner 12/19/2026, Option 1) ─────────────────────────────────────────────────────────────
// A guest who has a job on the plan (a task owner, a dish's bringer: helperResponsibility.guestHelperRolesMap) wears ONE mark: a 20px
// neutral badge at the bottom-right of their token (the Maybe light keeps the top-right), the same glyph on their row, in the Helping
// key under Find, and a "Helping with" list in their sheet. A plain guest wears none. A helper who is not on the guest list is not a
// guest: no token, no guest row. They are listed apart under "Helping, not on the list" (helperOnlyRow.spec.mjs).
// Measured: badge 20x20, clear of the Maybe light, 3:1 against its chip in dark and light. Made-up plan, @example.com, nothing is sent.
import fs from 'node:fs';
import { test, expect, settled, dateIn, openSectionByName, sheetSettled } from './fixtures.mjs';

const SHOTS = new URL('../review-artifacts/helper-marks/', import.meta.url).pathname;
fs.mkdirSync(SHOTS, { recursive: true });
const NAMES = ['Jordan Hale', 'Dana Ortiz', 'Priya Nair', 'Ana Ruiz', 'Marcus Bell', 'Noah Lund', 'Zoe Tan', 'Leo Cruz', 'Mia Fox', 'Eli Park', 'Ivy Reed', 'Omar Haddad'];
const RS = ['Yes', 'Yes', 'Yes', 'Maybe', 'Maybe', 'Pending', 'Pending', 'No', 'Pending', 'Pending', 'Yes', 'Pending'];
const EV = {
  id: 'e2e-hm', name: 'Winter cookout', type: 'Cookout', createdAt: '2026-10-01', date: dateIn(14), startTime: '14:00', startTimeSource: 'host',
  venue: 'Home', venueKind: 'home', venueCity: 'Austin', venueState: 'TX', rsvpDeadline: dateIn(7), guestMode: 'list', guestEstimate: 14, guestCountSource: 'host',
  plusOnePolicy: 'plus_one_ok', kidsPolicy: 'adults_only', invitesSentAt: new Date(Date.now() - 5 * 86400000).toISOString(),
  vendors: [], totalBudget: 600, budget: [], foodChoices: {},
  // Dana (Yes) and Marcus (Maybe) have a job; Sam Whitfield has one but is NOT on the guest list.
  timeline: [
    { id: 't-tables', task: 'Set up the tables', owner: 'Dana Ortiz' },
    { id: 't-ice', task: 'Drinks and ice', owner: 'Marcus Bell' },
    { id: 't-clean', task: 'Cleanup crew', owner: 'Sam Whitfield' },
  ],
  guests: NAMES.map((name, i) => ({ id: 'g' + i, name, rsvp: RS[i], email: 'g' + i + '@example.com', phone: '555-01' + String(i).padStart(2, '0') })),
};
const boot = async (page, theme = 'dark', ev = EV) => {
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, ev);
  await page.goto('?elegant=1&neu=1&theme=' + theme); await settled(page);
  const go = page.locator('[data-neu-calm-go]'); if (await go.count()) await go.first().click().catch(() => {});
  await openSectionByName(page, 'Guests'); await sheetSettled(page);
};
const tok = (page, id) => page.locator('[data-tok="' + id + '"]').first();

test('a helper wears the mark on their token and a plain guest does not', async ({ page }) => {
  await boot(page);
  await expect(tok(page, 'g1').locator('[data-helping-mark]')).toHaveCount(1);
  await expect(tok(page, 'g4').locator('[data-helping-mark]')).toHaveCount(1);
  await expect(tok(page, 'g0').locator('[data-helping-mark]')).toHaveCount(0);
  await expect(tok(page, 'g3').locator('[data-helping-mark]')).toHaveCount(0);
  // The picture is never the only word: the token's name says the job.
  await expect(tok(page, 'g1')).toHaveAttribute('aria-label', /Dana Ortiz, coming, helping with Set up the tables/);
  await expect(tok(page, 'g0')).not.toHaveAttribute('aria-label', /helping/);
});

test('a helper who is not on the guest list is not drawn as a guest', async ({ page }) => {
  await boot(page);
  await expect(page.locator('[data-tok]')).toHaveCount(NAMES.length);
  await expect(page.locator('[data-guest]', { hasText: 'Sam Whitfield' })).toHaveCount(0);
  await expect(page.locator('[data-helper-only] [data-helper-only-row]', { hasText: 'Sam Whitfield' })).toHaveCount(1);
});

test('the Helping key counts the people with a job (the helper off the list too) and shows only the guests among them as rows, with the same mark on each row', async ({ page }) => {
  await boot(page);
  const key = page.locator('[data-helping-key]');
  await expect(key).toBeVisible();
  await expect(key).toContainText('3'); // Dana, Marcus and Sam (not on the list)
  await expect(key.locator('[data-helping-mark]')).toHaveCount(1);
  const tokenGlyph = await tok(page, 'g1').locator('[data-helping-mark] svg').getAttribute('data-glyph');
  expect(await key.locator('svg').getAttribute('data-glyph')).toBe(tokenGlyph);
  await key.click();
  const rows = page.locator('[data-neu-rows] [data-guest]');
  await expect(rows).toHaveCount(2);
  for (let i = 0; i < 2; i++) {
    await expect(rows.nth(i).locator('[data-helping-mark] svg')).toHaveAttribute('data-glyph', tokenGlyph);
    await expect(rows.nth(i).locator('[data-helping-line]')).toContainText('Helping · ');
  }
  await expect(rows.nth(0).locator('[data-helping-line]')).toContainText('Set up the tables');
  await key.click();
  await expect(page.locator('[data-tok]')).toHaveCount(NAMES.length);
});

test('the open guest lists what they are helping with and its state', async ({ page }) => {
  await boot(page);
  await tok(page, 'g1').click(); await sheetSettled(page);
  const list = page.locator('[data-helping-list]');
  await expect(list).toBeVisible();
  await expect(list).toContainText('Helping with');
  await expect(list).toContainText('Set up the tables');
  await expect(list).toContainText('Not confirmed');
});

test('the Helping filter lets go when the list falls under the Find floor (8 names), so it never sticks with no key to clear it', async ({ page }) => {
  const eight = { ...EV, id: 'e2e-hm-8', guests: EV.guests.slice(0, 8) };
  await boot(page, 'dark', eight);
  await page.locator('[data-helping-key]').click();
  await expect(page.locator('[data-neu-rows] [data-guest]')).toHaveCount(2);
  await page.locator('[data-neu-rows] [data-guest]', { hasText: 'Dana Ortiz' }).first().click(); await sheetSettled(page);
  await page.getByRole('button', { name: /^Remove Dana Ortiz/ }).click(); await settled(page);
  await expect(page.locator('[data-helping-key]')).toHaveCount(0);
  await expect(page.locator('[data-tok]')).toHaveCount(7);
  await expect(page.locator('[data-neu-rows]')).toHaveCount(0);
});

for (const theme of ['dark', 'light']) {
  test('the badge is 20px, clear of the Maybe light and 3:1 against its chip, ' + theme, async ({ page }) => {
    await boot(page, theme);
    const m = await page.evaluate(() => {
      const lum = (c) => { const v = c.map((x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
      const rgb = (s) => (s.match(/[\d.]+/g) || []).slice(0, 3).map(Number);
      const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
      const one = (id) => {
        const t = document.querySelector('[data-tok="' + id + '"]'); const d = t.querySelector('.neu-g-disc'); const mk = t.querySelector('[data-helping-mark]');
        const r = mk.getBoundingClientRect(); const dr = d.getBoundingClientRect(); const cs = getComputedStyle(mk); const gl = getComputedStyle(mk.querySelector('svg'));
        const dotBottom = dr.top + 1 + 9; // the Maybe light: top 1px, 9px tall (neu-guests.css r-maybe)
        return { w: Math.round(r.width), h: Math.round(r.height), clearOfLight: r.top >= dotBottom, ratio: ratio(rgb(gl.color), rgb(cs.backgroundColor)), bottomRight: r.right > dr.right - 12 && r.bottom > dr.bottom - 12 };
      };
      return { dana: one('g1'), marcus: one('g4') };
    });
    for (const k of ['dana', 'marcus']) {
      expect(m[k].w, k + ' width').toBe(20); expect(m[k].h, k + ' height').toBe(20);
      expect(m[k].clearOfLight, k + ' clear of the Maybe light').toBe(true);
      expect(m[k].bottomRight, k + ' bottom-right').toBe(true);
      expect(m[k].ratio, k + ' contrast').toBeGreaterThanOrEqual(3);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });
}

test('renders: tokens, list and sheet', async ({ page }, info) => {
  await boot(page);
  const tag = info.project.name;
  await page.screenshot({ path: SHOTS + 'run-' + tag + '-tokens.png' });
  await page.locator('[data-helping-key]').click(); await settled(page);
  await page.screenshot({ path: SHOTS + 'run-' + tag + '-list.png' });
});

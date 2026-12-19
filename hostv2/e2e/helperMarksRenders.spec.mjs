// RENDERS for the helper marks (owner 12/19/2026): the real Guests screens under ?neu=1 at 390 and 820, dark and light, made-up names, @example.com.
// Off by default (it makes pictures, it asserts nothing); HM_SHOTS=1 turns it on. Output: review-artifacts/helper-marks/.
import fs from 'node:fs';
import { test, settled, dateIn, openSectionByName, sheetSettled } from './fixtures.mjs';

const OUT = new URL('../review-artifacts/helper-marks/', import.meta.url).pathname;
fs.mkdirSync(OUT, { recursive: true });
const NAMES = ['Jordan Hale', 'Dana Ortiz', 'Priya Nair', 'Ana Ruiz', 'Marcus Bell', 'Noah Lund', 'Zoe Tan', 'Leo Cruz', 'Amy Yoon', 'Finn Zhou', 'Gus Webb', 'Nora Silva'];
const RS = ['Yes', 'Yes', 'Yes', 'Maybe', 'Maybe', 'Pending', 'Pending', 'No', 'Pending', 'Pending', 'Yes', 'Pending'];
const ANSWERS = { hosting_model: 'Host cooks the turkey and core dishes, guests bring sides and desserts', turkey_method: 'Roasted in the oven', dietary_table: 'Nobody — the traditional menu works for everyone',
  drinks: 'Wine with dinner, sparkling cider for everyone', service_style: 'Sit-down — everyone at the table', serve_time: 'Late afternoon, around 4 or 5', overnight_guests: 'No — everyone is local' };
const EV = {
  id: 'e2e-hmr', name: 'Our Thanksgiving', type: 'Thanksgiving Hosting', createdAt: new Date().toISOString(), date: dateIn(14), startTime: '16:00', startTimeSource: 'host',
  venue: 'Home', venueKind: 'home', venueAddress: '12 Oak St, Austin, TX', venueCity: 'Austin, TX', rsvpDeadline: dateIn(7), guestMode: 'list', guestEstimate: 25, guestCountSource: 'host',
  plusOnePolicy: 'plus_one_ok', kidsPolicy: 'adults_only', invitesSentAt: new Date(Date.now() - 5 * 86400000).toISOString(), totalBudget: 60000, budget: [], vendors: [],
  foodOwner: { p_green_beans: 'Priya Nair' },
  timeline: [{ id: 't-tables', task: 'Set up the tables', owner: 'Dana Ortiz' }, { id: 't-ice', task: 'Drinks and ice', owner: 'Marcus Bell' }, { id: 't-clean', task: 'Cleanup crew', owner: 'Sam Whitfield' }],
  guests: NAMES.map((name, i) => ({ id: 'g' + i, name, rsvp: RS[i], email: name.split(' ')[0].toLowerCase() + '@example.com', phone: '555-01' + String(40 + i) })),
  foodChoices: ANSWERS,
};
const VPS = { '390': { width: 390, height: 844 }, '820': { width: 820, height: 1180 } };
for (const [vp, size] of Object.entries(VPS)) for (const theme of ['dark', 'light']) {
  test('helper marks render ' + vp + ' ' + theme, async ({ page }) => {
    test.skip(!process.env.HM_SHOTS, 'renders only on request');
    await page.setViewportSize(size);
    await page.addInitScript((e) => {
      if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
      localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
    }, EV);
    await page.goto('?elegant=1&neu=1&theme=' + theme); await settled(page);
    const go = page.locator('[data-neu-calm-go]'); if (await go.count()) await go.first().click().catch(() => {});
    await openSectionByName(page, 'Guests'); await sheetSettled(page);
    const shot = (n) => page.screenshot({ path: OUT + 'real-' + vp + '-' + theme + '-' + n + '.png' });
    await shot('tokens');
    await page.locator('[data-helping-key]').click(); await settled(page); await shot('list');
    await page.locator('[data-helping-key]').click(); await settled(page);
    await page.locator('[data-tok="g1"]').first().click(); await sheetSettled(page); await page.waitForTimeout(900); await page.locator('[data-helping-list]').first().scrollIntoViewIfNeeded(); await page.waitForTimeout(300); await shot('sheet');
  });
}

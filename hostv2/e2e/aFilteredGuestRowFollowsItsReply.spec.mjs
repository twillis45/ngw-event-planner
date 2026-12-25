// ─── A FILTERED GUEST ROW IS RAISED BY ITS REPLY (Opus review of 12/24/2026, finding 3) ───────────────────────────────────────────────
// The legend under the list says "Raised = coming · Sunken = no reply". neu-guest-rows.css raised EVERY row under a reply filter, so under
// "No reply" or "Can't" a raised row sat above a legend that called it coming. The row's look now follows the reply its own token declares
// (.tok.r-yes / .r-pending), through the two existing tokens (--neu-key-raised, --neu-press), never a literal. Made-up plan, @example.com.
// Measured: each row's computed box-shadow against the resolved token. RENDER_OUT=<dir> also writes the list at 390, dark and light.
import fs from 'node:fs';
import { test, expect, settled, dateIn, openSectionByName, sheetSettled } from './fixtures.mjs';

const NAMES = ['Jordan Hale', 'Dana Ortiz', 'Priya Nair', 'Ana Ruiz', 'Marcus Bell', 'Noah Lund', 'Zoe Tan', 'Leo Cruz'];
const RS = ['Yes', 'Yes', 'Maybe', 'Pending', 'Pending', 'No', 'Pending', 'Yes'];
const EV = {
  id: 'e2e-gr', name: 'Winter cookout', type: 'Cookout', createdAt: '2026-10-01', date: dateIn(14), startTime: '14:00', startTimeSource: 'host',
  venue: 'Home', venueKind: 'home', venueCity: 'Austin', venueState: 'TX', rsvpDeadline: dateIn(7), guestMode: 'list', guestEstimate: 8, guestCountSource: 'host',
  plusOnePolicy: 'plus_one_ok', kidsPolicy: 'adults_only', invitesSentAt: new Date(Date.now() - 5 * 86400000).toISOString(),
  vendors: [], totalBudget: 600, budget: [], foodChoices: {}, timeline: [],
  guests: NAMES.map((name, i) => ({ id: 'g' + i, name, rsvp: RS[i], email: 'g' + i + '@example.com', phone: '555-01' + String(i).padStart(2, '0') })),
};
const boot = async (page, theme) => {
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, EV);
  await page.goto('?elegant=1&neu=1&theme=' + theme); await settled(page);
  const go = page.locator('[data-neu-calm-go]'); if (await go.count()) await go.first().click().catch(() => {});
  await openSectionByName(page, 'Guests'); await sheetSettled(page);
};
const filterBy = async (page, k) => { await page.locator('[data-reply-key="' + k + '"]:visible').first().click(); await settled(page); };
// every row under the current filter: its own token's reply state and its computed shadow, beside the two tokens resolved the way the row resolves them
const read = (page) => page.evaluate(() => {
  const probe = (v) => { const p = document.createElement('i'); document.querySelector('[data-neu]').appendChild(p); p.style.boxShadow = v; const s = getComputedStyle(p).boxShadow; p.remove(); return s; };
  const rows = [...document.querySelectorAll('.neu-g-room.is-rows .row.guest')].map((r) => ({
    reply: (r.querySelector('.tok').className.match(/r-(\w+)/) || [])[1], shadow: getComputedStyle(r).boxShadow }));
  return { rows, raised: probe('var(--neu-key-raised, var(--neu-raise-sm))'), sunken: probe('var(--neu-press)') };
});

for (const theme of ['dark', 'light']) {
  test('under a reply filter a row is raised if it is coming and sunken if no reply (' + theme + ')', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await boot(page, theme);
    const shots = process.env.RENDER_OUT; if (shots) fs.mkdirSync(shots, { recursive: true });
    for (const [k, want] of [['yes', 'yes'], ['pending', 'pending'], ['no', 'no']]) {
      await filterBy(page, k);
      const { rows, raised, sunken } = await read(page);
      if (shots) await page.locator('[data-neu-g-room]').first().scrollIntoViewIfNeeded().then(() => page.screenshot({ path: shots + '/' + (process.env.RENDER_TAG || 'x') + '-' + theme + '-' + k + '.png' }));
      expect(rows.length, 'premise: the ' + k + ' filter lists rows').toBeGreaterThan(0);
      expect(raised, 'premise: the two tokens differ').not.toBe(sunken);
      for (const r of rows) {
        expect(r.reply, 'premise: the ' + k + ' filter lists its own replies').toBe(want);
        if (r.reply === 'yes') expect(r.shadow, 'a coming row is raised').toBe(raised);
        if (r.reply === 'pending') expect(r.shadow, 'a no-reply row is sunken').toBe(sunken);
        if (r.reply === 'no') expect(r.shadow, 'a can’t-make-it row is not raised as if coming').not.toBe(raised);
      }
      await filterBy(page, k);   // let go of the key
    }
  });
}

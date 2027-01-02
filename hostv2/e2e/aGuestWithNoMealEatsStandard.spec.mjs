// ─── A GUEST WITH NO MEAL EATS STANDARD (owner, 12/15/2026: "default guests to standard meal") ───
// The guest's sheet offered "Meal not answered" first and showed it for any guest who had not chosen, and Food
// said "N guests haven't picked a meal". Now one reader (lib/guestMeal) makes a guest with no pick Standard: the
// picker shows Standard and has no "not answered" entry, and an explicit pick keeps. Made-up plan; nothing sent.
import { test, expect, settled, openSectionByName, dateIn } from './fixtures.mjs';

const plan = {
  id: 'meal-std', name: 'Supper club', type: 'Dinner Party', date: dateIn(21),
  guestMode: 'list', guestEstimate: 3, guestCountSource: 'host', plusOnePolicy: 'no_plus_ones', kidsPolicy: 'adults_only',
  rsvpDeadline: dateIn(10), invitesSentAt: new Date().toISOString(), vendors: [], budget: [], timeline: [],
  guests: [
    { id: 'g0', name: 'Rosa Lane', email: 'g0@example.com', rsvp: 'Yes' },
    { id: 'g1', name: 'Theo Park', email: 'g1@example.com', rsvp: 'Yes', meal: '—' },
    { id: 'g2', name: 'Ida Moss', email: 'g2@example.com', rsvp: 'Yes', meal: 'Vegan' },
  ],
};

test('the guest sheet reads Standard for no pick, offers no "not answered", and keeps an explicit pick', async ({ page }) => {
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, plan);
  await page.goto('?elegant=1');
  await settled(page);
  await openSectionByName(page, 'Guests & invite', { settle: 700 });
  const kit = page.locator('[data-guests-kit]');
  const pickFor = async (id, name) => {
    await kit.locator('[data-guest="' + id + '"]').first().click();
    const sel = kit.locator('select[aria-label="Meal for ' + name + '"]').first();
    await expect(sel).toBeVisible();
    return sel;
  };
  for (const [id, name, want] of [['g0', 'Rosa Lane', 'Standard'], ['g1', 'Theo Park', 'Standard'], ['g2', 'Ida Moss', 'Vegan']]) {
    // a group may be folded: open every group once so the row is on screen
    if (!(await kit.locator('[data-guest="' + id + '"]').count())) {
      // the groups only: "Any ages to plan for?" under the list folds open too (wave 3 batch 6), and it holds no guest
      for (const b of await kit.locator('button[aria-expanded="false"]:not([data-age-groups] button)').all()) await b.click().catch(() => {});
    }
    const sel = await pickFor(id, name);
    await expect(sel, name + ' reads ' + want).toHaveValue(want);
    await expect(sel.locator('option'), 'no "not answered" entry').not.toContainText(['Meal not answered']);
    // UPDATED 12/25/2026 (owner approved): where the guest's sheet draws over the list (12/15/2026), close it before the next guest; a side pane ignores this.
    await page.keyboard.press('Escape');
  }
});

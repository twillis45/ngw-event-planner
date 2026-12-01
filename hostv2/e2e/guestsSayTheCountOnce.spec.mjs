// ─── GUESTS SAYS THE COUNT ONCE (owner, 11/30/2026, "Go with recommendations";
// live check of 11f405b0) ─────────────────────────────────────────────────────
// #377 gave Guests its strong headline: "5 of 8 coming" over "2 haven't replied
// · replies by Dec 10." The headcount bar's line kept saying the same facts
// again right under it: "5 coming · 2 no reply · 1 can't make it · of 8". One
// fact in one place: the bar's line now says only what the headline doesn't
// ("1 can't make it"), and nothing when there is nothing more to say. The bar
// itself keeps its full spoken label. A made-up plan, at 390 and 1194.
import { test, expect, settled, openSectionByName, dateIn } from './fixtures.mjs';
// The views this spec was written against, from before the 12/1/2026 flip
// (?shell=old&parts=old for one release; see fixtures.mjs).
test.use({ shellOld: true, partsOld: true });

const NAMES = ['Rosa Lane', 'Theo Park', 'Ida Moss', 'Ben Ruiz', 'Ana Cole', 'Lee Fox', 'Max Hart', 'Eve Dunn'];
const plan = (rsvp) => ({
  id: 'guests-once', name: 'Supper club', type: 'Dinner Party', date: dateIn(21),
  guestMode: 'list', guestEstimate: 8, guestCountSource: 'host', plusOnePolicy: 'no_plus_ones', kidsPolicy: 'adults_only',
  rsvpDeadline: dateIn(10), invitesSentAt: new Date().toISOString(), vendors: [], budget: [], timeline: [],
  guests: NAMES.map((n, i) => ({ id: 'g' + i, name: n, email: 'g' + i + '@example.com', rsvp: rsvp(i) })),
});
const boot = async (page, w, h, ev) => {
  await page.setViewportSize({ width: w, height: h });
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e]));
    localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, ev);
  await page.goto('?elegant=1');
  await settled(page);
  await openSectionByName(page, 'Guests & invite', { settle: 700 });
};

for (const [w, h] of [[390, 844], [1194, 834]]) {
  test(`the headline says who's coming; the bar's line says only the rest — ${w}`, async ({ page }) => {
    await boot(page, w, h, plan((i) => (i < 5 ? 'Yes' : i === 5 ? 'No' : '')));
    const kit = page.locator('[data-guests-kit]');
    await expect(kit.locator('[data-section-headline]')).toContainText('5 of 8 coming');
    await expect(kit.locator('[data-section-headline]')).toContainText('2 haven’t replied');
    const legend = kit.locator('[data-headcount] + .legend');
    await expect(legend).toHaveText('1 can’t make it');
    // The bar still says everything to a screen reader.
    await expect(kit.locator('[data-headcount]')).toHaveAttribute('aria-label', '5 coming, 2 no reply, 1 can’t make it, of 8');
  });

  test(`nothing more to say: no line under the bar — ${w}`, async ({ page }) => {
    await boot(page, w, h, plan((i) => (i < 6 ? 'Yes' : '')));
    const kit = page.locator('[data-guests-kit]');
    await expect(kit.locator('[data-section-headline]')).toContainText('6 of 8 coming');
    await expect(kit.locator('[data-headcount]')).toBeVisible();
    await expect(kit.locator('[data-headcount] + .legend')).toHaveCount(0);
  });
}

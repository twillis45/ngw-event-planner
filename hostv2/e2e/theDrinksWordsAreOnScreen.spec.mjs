// The new drinks words, on screen (review, 12/30/2026: new wording needs
// pictures): the "Everyone brings their own" line, and a new drinks question.
import { test, expect, settled, quietDateIn, openSectionByName, toFoodSheet } from './fixtures.mjs';

const plan = (type, extra = {}) => ({ id: 'words', name: 'The ' + type, type, createdAt: '2026-11-20', date: quietDateIn(30),
  guestMode: 'count', guestEstimate: 24, guestCount: 24, guestCountSource: 'host', budget: [], timeline: [], vendors: [], totalBudget: 1200,
  guests: [{ id: 'g1', name: 'Lee Park', rsvp: 'Yes' }], ...extra });
const boot = async (page, ev, [w, h]) => {
  await page.setViewportSize({ width: w, height: h });
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, ev);
  await page.goto('?elegant=1&parts=new&shell=new&neu=1');
  await settled(page);
  await openSectionByName(page, /The spread|Food/, { settle: 700 });
  await toFoodSheet(page);
};

for (const vp of [[390, 844], [1194, 834]]) {
  test(`${vp[0]} · everyone brings their own`, async ({ page }, info) => {
    await boot(page, plan('Watch Party', { foodChoices: { alcohol: 'BYOB' } }), vp);
    const line = page.locator('[data-own-drinks]').last();
    await line.scrollIntoViewIfNeeded();
    await expect(line).toContainText('Everyone brings their own');
    await info.attach(`own-drinks-${vp[0]}`, { body: await page.screenshot(), contentType: 'image/png' });
  });

  test(`${vp[0]} · the New Year's Eve drinks question`, async ({ page }, info) => {
    await boot(page, plan("New Year's Eve Party"), vp);
    await page.getByRole('button', { name: /^Menu/ }).last().click();
    const answer = page.getByText('Guests bring their own', { exact: true }).last();
    await answer.evaluate((el) => el.scrollIntoView({ block: 'center' }));
    await expect(answer).toBeVisible();
    await info.attach(`nye-drinks-${vp[0]}`, { body: await page.screenshot(), contentType: 'image/png' });
  });
}

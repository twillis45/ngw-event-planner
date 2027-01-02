// ─── A NOTE'S ROW SAVES ITSELF (owner, 1/2/2027; review of 36384bc73) ──────────
// "Nice to note" on Calls to make: open a note, and a tap anywhere on a choice saves THAT choice. The first cut drew the
// choices 24px tall and touching, so their tap areas overlapped and a tap low on one row saved the next.
import { test, expect, dateIn, settled, openSectionByName } from './fixtures.mjs';

const PLAN = { id: 'E2E_note', name: 'Offsite', type: 'Team Retreat', date: dateIn(60), createdAt: new Date().toISOString(),
  guestMode: 'count', guestEstimate: 20, guestCountSource: 'host', guests: [], venue: 'Lakeside Lodge', venueKind: 'venue',
  budget: [], vendors: [], timeline: [], foodChoices: {} };

const boot = async (page, look) => {
  await page.addInitScript((e) => {
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e]));
    localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-v2-welcomed', '1');
    localStorage.setItem('ngw-welcomed', '1');
  }, PLAN);
  await page.goto(look);
  // The depth look may open on its own welcome.
  if (look === '?neu=1') await page.getByRole('button', { name: 'Open the plan' }).click({ timeout: 5000 }).catch(() => {});
  await settled(page);
};
const openCalls = async (page) => {
  await openSectionByName(page, 'Calls to make');
  await settled(page);
};
const saved = (page) => page.evaluate(() => (JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0].foodChoices || {}).intensity);

for (const [width, height, look] of [[390, 844, '?elegant=1'], [390, 844, '?neu=1'], [1440, 900, '?elegant=1'], [1440, 900, '?neu=1']]) {
  test.describe(`${width}px ${look}`, () => {
    test.use({ viewport: { width, height }, hasTouch: width < 500 });
    test('a tap high, middle or low on a choice saves that choice', async ({ page }) => {
      await boot(page, look);
      await openCalls(page);
      await page.getByText('Agenda intensity', { exact: true }).first().click();
      const card = page.locator('[data-note="intensity"]');
      await expect(card.locator('button.chip').first()).toBeVisible();
      const labels = await card.locator('button.chip').allInnerTexts();
      expect(labels.length).toBeGreaterThan(2);
      const boxes = [];
      for (const label of labels) boxes.push(await card.getByRole('button', { name: label, exact: true }).boundingBox());
      for (const b of boxes) expect(b.height).toBeGreaterThanOrEqual(44);
      if (process.env.SHOT) await card.screenshot({ path: `${process.env.SHOT}/card-${width}-${look.slice(1, 4)}.png` });
      // Which choice a point answers to, at heights across every row.
      const wrong = await card.evaluate((el) => [...el.querySelectorAll('button.chip')].flatMap((b) => {
        b.scrollIntoView({ block: 'center' });
        const r = b.getBoundingClientRect();
        return [0.05, 0.3, 0.55, 0.8, 0.95].flatMap((at) => {
          const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height * at);
          return hit && hit.closest('button') === b ? [] : [`${b.textContent} at ${at}: ${hit && hit.textContent}`];
        });
      }));
      expect(wrong).toEqual([]);
      // A real tap low on the first row saves the first row, and the note moves to Settled.
      const first = card.getByRole('button', { name: labels[0], exact: true });
      await first.scrollIntoViewIfNeeded();
      const box = await first.boundingBox();
      const point = { position: { x: box.width / 2, y: box.height * 0.8 } };
      await (width < 500 ? first.tap(point) : first.click(point));
      await expect.poll(() => saved(page)).toBe(labels[0]);
      await expect(page.locator('[data-note="intensity"]')).toHaveCount(0);
      await expect(page.getByText(labels[0]).first()).toBeVisible();
    });
  });
}

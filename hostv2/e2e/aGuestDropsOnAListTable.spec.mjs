// A GUEST DROPS ON A TABLE IN LIST VIEW (owner live check D5, 12/5/2026: "Can't
// drag a guest to a table in List view"). Who sits where's sheet lets her drag a
// name onto a table. The ghost followed the pointer in both views, but the drop
// was resolved against Floor plan pucks only (`.tpuck`), so in List view, the
// default, nobody was seated. Tap-a-name-then-a-table worked in both.
//
// One source: the sheet's drop resolver (`tableUnder`) reads `[data-tnum]`,
// which every table carries in both views (the Floor plan puck and the List
// row), the attribute the puck already had. This
// spec drags in List view (red on main), in Floor plan (the control), and back
// onto the tray to unseat, at 390 and 1194. Made-up names; nothing is sent.
import { test, expect, settled, sheetSettled, openSectionByName, quietDateIn } from './fixtures.mjs';

const PLAN = {
  id: 'list-drop', name: 'Avery’s 40th', type: 'Birthday', createdAt: '2026-11-20', date: quietDateIn(30),
  guestMode: 'list', tables: 2,
  guests: [
    { id: 'g1', name: 'Avery Lane', rsvp: 'Yes', email: 'avery@example.com' },
    { id: 'g2', name: 'Riley Stone', rsvp: 'Yes', email: 'riley@example.com' },
    { id: 'g3', name: 'Morgan Vale', rsvp: 'Yes', phone: '555-0142' },
  ],
  budget: [], timeline: [], vendors: [],
};

const boot = async (page, [w, h]) => {
  await page.setViewportSize({ width: w, height: h });
  // Nothing leaves the page: every request that is not a GET is aborted.
  await page.route('**/*', (route) => (route.request().method() === 'GET' ? route.fallback() : route.abort()));
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, PLAN);
  await page.goto('?elegant=1');
  await settled(page);
  // The live path: Who sits where's page, then its "Still need a seat" row opens the sheet.
  await openSectionByName(page, 'Who sits where', { settle: 700 });
  const kit = page.locator('[data-parts-kit="seating"]');
  await kit.locator('[data-part-rows="tray"] [data-row="tray"]').click();
  await sheetSettled(page);
  await expect(page.locator('#sheet-title')).toHaveText('Who sits where');
  return page.locator('.sheet[role="dialog"]').last();
};

// A real mouse drag: press on the name, move in steps (past the 6px tap
// threshold), release over the target's center.
const drag = async (page, from, to) => {
  await to.scrollIntoViewIfNeeded();
  await from.scrollIntoViewIfNeeded();
  const a = await from.boundingBox(); const b = await to.boundingBox();
  await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
  await page.mouse.down();
  await page.mouse.move(a.x + a.width / 2 + 10, a.y + a.height / 2 + 10, { steps: 3 });
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 10 });
  await page.mouse.up();
};

const trayName = (sheet, name) => sheet.locator('.seat-tray .frow', { hasText: name });
const listTable = (sheet, n) => sheet.locator('button.frow', { hasText: 'Table ' + n });

for (const vp of [[390, 844], [1194, 834]]) {
  test.describe(`${vp[0]}`, () => {
    test('List view: dragging a name onto a table seats her there', async ({ page }) => {
      const sheet = await boot(page, vp);
      await expect(sheet.getByRole('button', { name: 'List', exact: true })).toHaveAttribute('aria-pressed', 'true');
      const t1 = listTable(sheet, 1);
      await expect(t1).toContainText('empty');
      await drag(page, trayName(sheet, 'Avery Lane'), t1);
      await expect(t1).toContainText('1 seated');
      await expect(trayName(sheet, 'Avery Lane')).toHaveCount(0);
      // Playwright's own dragTo, the owner's second way.
      const t2 = listTable(sheet, 2);
      await trayName(sheet, 'Riley Stone').dragTo(t2);
      await expect(t2).toContainText('1 seated');
      await expect(trayName(sheet, 'Riley Stone')).toHaveCount(0);
    });

    test('List view: a seated name dragged back to the tray needs a seat again', async ({ page }) => {
      const sheet = await boot(page, vp);
      await drag(page, trayName(sheet, 'Avery Lane'), listTable(sheet, 1));
      await expect(listTable(sheet, 1)).toContainText('1 seated');
      await listTable(sheet, 1).click(); // open the table: its names show
      const seated = sheet.locator('div.frow', { hasText: 'Avery Lane' });
      await expect(seated).toHaveCount(1);
      await drag(page, seated, trayName(sheet, 'Riley Stone'));
      await expect(trayName(sheet, 'Avery Lane')).toHaveCount(1);
      await expect(listTable(sheet, 1)).toContainText('empty');
    });

    test('Floor plan (control): dragging a name onto a table seats her there', async ({ page }) => {
      const sheet = await boot(page, vp);
      await sheet.getByRole('button', { name: 'Floor plan', exact: true }).click();
      const puck = sheet.locator('.tpuck[data-tnum="1"]');
      await expect(puck).toBeVisible();
      await drag(page, trayName(sheet, 'Morgan Vale'), puck);
      await expect(puck.locator('.tp-count')).toHaveText(/^1/);
      await expect(trayName(sheet, 'Morgan Vale')).toHaveCount(0);
    });
  });
}

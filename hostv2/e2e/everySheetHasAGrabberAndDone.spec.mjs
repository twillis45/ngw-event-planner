// ─── EVERY SHEET HAS A GRABBER AND DONE, AND LOOKS LIKE THE KIT (owner, 11/29/
// 2026: "Approve all seven, start wave 1"; plan https://claude.ai/artifact/96rNERLR627brAWUA1LvoU;
// UX_12 §8b "Every sheet has a grabber and Done. A swipe down from the grabber or
// the head closes it"; UX_12 §3 panels at 12px, no border, no shadow) ──────────
// The old sections (Space, People you're hiring, Your checklist, Your money…)
// opened in a frame the redesigned pages don't share: a "Close" pill, no grabber,
// no swipe, bordered cards with a shadow. One frame for all of them now, so moving
// from a new page into an old section no longer feels like a second app.
// Phone 390×844 and iPad 1194×834. Made-up plan only.
import { test, expect, settled, dateIn, openSectionByName } from './fixtures.mjs';
// The views this spec was written against, from before the 12/1/2026 flip
// (?shell=old&parts=old for one release; see fixtures.mjs).
test.use({ shellOld: true, partsOld: true });

const EV = {
  id: 'frame', name: 'Rosa’s 40th', type: 'Birthday Party', createdAt: '2026-11-20', date: dateIn(20),
  guestCount: 14, guestCountSource: 'host', guestMode: 'list', plusOnePolicy: 'no_plus_ones', kidsPolicy: 'adults_only',
  rsvpDeadline: dateIn(10), budget: [], timeline: [], totalBudget: 2400, venue: 'Lakeside Pavilion', venueCity: 'Annapolis', venueState: 'MD',
  vendors: [{ id: 'v1', name: 'Lakeside Pavilion', category: 'Venue', status: 'Booked', cost: 800, depositAmt: 200, depositPaid: true, email: 'events@example.com' }],
  guests: [{ id: 'g0', name: 'Rosa Lane', email: 'rosa@example.com' }],
};
const boot = async (page, [w, h]) => {
  await page.setViewportSize({ width: w, height: h });
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, EV);
  await page.goto('?elegant=1');
  await settled(page);
};
const SECTIONS = [['Space', 'Space, seats & helpers'], ['People you', 'People you’re hiring'], ['Your checklist', 'Your checklist'], ['Your money', 'Your money']];

for (const vp of [[390, 844], [1194, 834]]) {
  test(`${vp[0]}: each old section has a grabber, Done (not Close), and flat panels`, async ({ page }) => {
    await boot(page, vp);
    for (const [door, title] of SECTIONS) {
      await openSectionByName(page, door, { settle: 600 });
      const sheet = page.locator('.sheet[role="dialog"]');
      await expect(page.locator('#sheet-title')).toHaveText(title);
      await expect(sheet.locator('.sheet-grabber')).toBeVisible();
      const done = sheet.locator('.sheet-head').getByRole('button', { name: 'Done', exact: true });
      await expect(done).toBeVisible();
      await expect(sheet.locator('.sheet-head').getByRole('button', { name: 'Close', exact: true })).toHaveCount(0);
      const box = await done.boundingBox();
      expect(box.height, title + ' Done height').toBeGreaterThanOrEqual(44);
      expect(box.width, title + ' Done width').toBeGreaterThanOrEqual(44);
      const panels = await sheet.evaluate((s) => [...s.querySelectorAll('.panel')].filter((p) => p.offsetParent).map((p) => {
        const cs = getComputedStyle(p); return { b: cs.borderTopWidth, s: cs.boxShadow, r: cs.borderTopLeftRadius };
      }));
      for (const p of panels) expect(p, title + ' panel').toEqual({ b: '0px', s: 'none', r: '12px' });
      await done.click();
      await expect(sheet).toHaveCount(0);
    }
  });

  test(`${vp[0]}: a swipe down from the grabber closes the sheet; a short one springs back`, async ({ page }) => {
    await boot(page, vp);
    await openSectionByName(page, 'Space', { settle: 600 });
    const sheet = page.locator('.sheet[role="dialog"]');
    await sheet.evaluate((n) => Promise.all(n.getAnimations().map((a) => a.finished)));
    const g = await sheet.locator('.sheet-grabber').boundingBox();
    const x = g.x + g.width / 2, y = g.y + g.height / 2;
    await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x, y + 40, { steps: 4 }); await page.mouse.up();
    await expect(sheet).toBeVisible();
    await expect.poll(() => sheet.evaluate((n) => n.style.translate || '')).toBe('');
    await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x, y + 160, { steps: 8 });
    await page.mouse.up();
    await expect(sheet).toHaveCount(0);
  });

  // ── NO RED IN THE PLACE CHECK (owner, 11/29/2026: "switch red to amber";
  // UX_12: green done, amber attention). A risk row reads amber, as an open
  // row does; the words carry the difference.
  test(`${vp[0]}: the Space place check paints open and risky rows amber, never red`, async ({ page }) => {
    await boot(page, vp);
    await openSectionByName(page, 'Space', { settle: 600 });
    const c = await page.evaluate(() => {
      const tok = (n) => { const d = document.createElement('div'); d.style.color = `var(${n})`; document.body.appendChild(d); const v = getComputedStyle(d).color; d.remove(); return v; };
      const rows = [...document.querySelectorAll('.sheet .line strong, .sheet .place-line strong')].map((e) => getComputedStyle(e).color);
      return { rows, danger: tok('--danger'), warn: tok('--warn') };
    });
    expect(c.rows.length, 'premise: the place check has rows').toBeGreaterThan(0);
    expect(c.rows, 'premise: an open row is amber').toContain(c.warn);
    expect(c.rows).not.toContain(c.danger);
  });
}


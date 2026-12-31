// ─── EVERY SHEET HAS A GRABBER AND DONE, AND LOOKS LIKE THE KIT (owner, 11/29/
// 2026: "Approve all seven, start wave 1"; plan https://claude.ai/artifact/96rNERLR627brAWUA1LvoU;
// UX_12 §8b "Every sheet has a grabber and Done. A swipe down from the grabber or
// the head closes it"; UX_12 §3 panels at 12px, no border, no shadow) ──────────
// The old sections (Space, People you're hiring, Your checklist, Your money…)
// opened in a frame the redesigned pages don't share: a "Close" pill, no grabber,
// no swipe, bordered cards with a shadow. One frame for all of them now, so moving
// from a new page into an old section no longer feels like a second app.
// Phone 390×844 and iPad 1194×834. Made-up plan only.
import { test, expect, settled, dateIn, openSectionByName, openPartMore, partTitle, withPartsOld } from './fixtures.mjs';
import { openAboutPlace } from './spaceSheetFixture.mjs';

const EV = {
  id: 'frame', name: 'Rosa’s 40th', type: 'Birthday Party', createdAt: '2026-11-20', date: dateIn(20),
  guestCount: 14, guestCountSource: 'host', guestMode: 'list', plusOnePolicy: 'no_plus_ones', kidsPolicy: 'adults_only',
  rsvpDeadline: dateIn(10), budget: [], timeline: [], totalBudget: 2400, venue: 'Lakeside Pavilion', venueCity: 'Annapolis', venueState: 'MD',
  vendors: [{ id: 'v1', name: 'Lakeside Pavilion', category: 'Venue', status: 'Booked', cost: 800, depositAmt: 200, depositPaid: true, email: 'events@example.com' }],
  guests: [{ id: 'g0', name: 'Rosa Lane', email: 'rosa@example.com' }],
};
const boot = async (page, [w, h], { old = false } = {}) => {
  await page.setViewportSize({ width: w, height: h });
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, EV);
  await page.goto(old ? withPartsOld('?elegant=1') : '?elegant=1');
  await settled(page);
};
const SECTIONS = [['About the place', 'About the place'], ['People you', 'People you’re hiring'], ['Your checklist', 'Your checklist'], ['Your money', 'Your money']];
// Each old section is a part page now (the default since 12/1/2026); its sheet,
// the frame this spec is about, is one tap down on the page's ⋯. No-op on
// ?parts=old.
// UPDATED 12/28/2026 (owner approved): Space & gear's sheet is gone; its place check is the About the place sheet, on Venue.
const MORE = { 'People you': ['vendors', 'Everyone, card by card'],
  'Your checklist': ['checklist', 'Every step on one page'], 'Your money': ['money', 'Everything on one page'] };
const openOldSection = async (page, door) => {
  if (door === 'About the place') await openAboutPlace(page);
  else {
    await openSectionByName(page, door, { settle: 600 });
    await openPartMore(page, ...MORE[door]);
  }
  const sheet = page.locator('.sheet[role="dialog"]')[door === 'About the place' ? 'last' : 'first']();
  await sheet.waitFor({ state: 'visible' });
  // Measure the sheet where it lands, not on its way up: mid-"sheetrise" the
  // Done box reads 43.999996 (#417 sweep, 1 run in 3 on desktop).
  await sheet.evaluate((s) => Promise.all(s.getAnimations({ subtree: true }).map((a) => a.finished.catch(() => {}))));
};

for (const vp of [[390, 844], [1194, 834]]) {
  test(`${vp[0]}: each old section has a grabber, Done (not Close), and flat panels`, async ({ page }) => {
    // From 1024 an old section's sheet docks beside its part page (the default
    // since 12/1/2026), a column with Done and no grabber by design: "Nothing to
    // drag: a column does not slide away" (styles.css, .stagewrap[data-parts-beside]
    // .sheet-grabber; aDockedCardReadsCleanly). There the sheet as a sheet, with
    // its grabber, is ?parts=old.
    await boot(page, vp, { old: vp[0] >= 1024 });
    for (const [door, title] of SECTIONS) {
      await openOldSection(page, door);
      const sheet = page.locator('.sheet[role="dialog"]');
      await expect(partTitle(page)).toHaveText(title);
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
      // About the place opens over Venue (12/28/2026), so closing it goes back to Venue: its sheet on ?parts=old, then Done there.
      if (door === 'About the place') {
        await expect(page.locator('[data-about-place]')).toHaveCount(0);
        if (vp[0] >= 1024) {
          await expect(partTitle(page)).toHaveText('Venue');
          await sheet.locator('.sheet-head').getByRole('button', { name: 'Done', exact: true }).click();
        }
      }
      await expect(sheet).toHaveCount(0);
    }
  });

  test(`${vp[0]}: a swipe down from the grabber closes the sheet; a short one springs back`, async ({ page }) => {
    await boot(page, vp);
    await openOldSection(page, 'About the place');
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
  test(`${vp[0]}: the About the place check paints open and risky rows amber, never red`, async ({ page }) => {
    await boot(page, vp);
    // UPDATED 12/28/2026 (owner approved): About the place is its own sheet, opened from Venue; nothing to unfold.
    await openOldSection(page, 'About the place');
    const c = await page.evaluate(() => {
      const tok = (n) => { const d = document.createElement('div'); d.style.color = `var(${n})`; document.body.appendChild(d); const v = getComputedStyle(d).color; d.remove(); return v; };
      const rows = [...document.querySelectorAll('.sheet .line strong, .sheet .place-line strong, .sheet .nsp-state')].map((e) => getComputedStyle(e).color);
      return { rows, danger: tok('--danger'), warn: tok('--warn') };
    });
    expect(c.rows.length, 'premise: the place check has rows').toBeGreaterThan(0);
    expect(c.rows, 'premise: an open row is amber').toContain(c.warn);
    expect(c.rows).not.toContain(c.danger);
  });
}


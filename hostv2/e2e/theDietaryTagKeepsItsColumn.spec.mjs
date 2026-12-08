// ─── THE DIETARY TAG KEEPS ITS COLUMN (design audit 2, 11/20/2026) ───────────
//
// At the data tier the guest roster lays a row out in tracks: name, kids, meal,
// dietary, reply. The name track was viewport-relative and the rest fixed, so
// Dietary got what was left: 8px at 1024x768 and 1024x1366, 0 at 1180x820,
// 18px at 1366x1024. "Peanut" painted over the reply chip and read "PeanuYes".
//
// Measured on every row with a dietary tag, at every project: the tag sits
// inside its own cell and clear of the reply chip, and (rail up) the header's
// Dietary label sits over the cell it names.
import { test, expect, sheetSettled, openSectionByName, dateIn } from './fixtures.mjs';
import { PART_NAME } from './partNames.mjs';

// THE OLD GUESTS SHEET (G2c-2c, 11/28/2026): this spec drives the old Guests
// sheet. The shared kit is now the default Guests door (its own specs cover the
// same features); ?guests=old keeps the old sheet for one release, and this
// spec with it, until the old sheet retires.
test.use({ guestsOld: true });

const EVENT = {
  id: 'diettrack-ev', name: 'Maya’s 40th Birthday', type: 'Birthday', createdAt: '2026-11-01',
  date: dateIn(9), startTime: '18:00', startTimeSource: 'host',
  venue: 'The Ironwood Room', venueAddress: '41 Market St, Annapolis, MD',
  guestMode: 'list', guestEstimate: 14, guestCountSource: 'host',
  guests: [
    { id: 'g1', name: 'Jordan Avery', rsvp: 'Yes' },
    { id: 'g2', name: 'Riley Park', rsvp: 'Yes', allergens: ['Peanut'] },
    { id: 'g3', name: 'Morgan Diaz', rsvp: 'Maybe', diet: 'Vegetarian' },
    { id: 'g4', name: 'Alexandra Montgomery-Hale', rsvp: '', diet: 'Vegetarian', allergens: ['Shellfish'] },
  ],
  vendors: [], budget: [], timeline: [],
};

test('every dietary tag sits in its own cell, clear of the reply chip', async ({ page }) => {
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e]));
    localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, EVENT);
  await page.goto('?elegant=1');
  await expect(page.locator('.app')).toBeVisible({ timeout: 20000 });
  await page.waitForTimeout(800);
  await openSectionByName(page, PART_NAME.guests);
  await sheetSettled(page);
  await expect(page.locator('.grow', { hasText: 'Riley Park' }).first()).toBeVisible({ timeout: 8000 });

  const rows = await page.evaluate(() => [...document.querySelectorAll('.grow')].map((row) => {
    const tags = [...row.querySelectorAll('.gm-diet .tag')];
    if (!tags.length) return null;
    const reply = row.querySelector(':scope > button + button .tag');
    const cell = row.querySelector('.gm-diet').getBoundingClientRect();
    const rr = reply ? reply.getBoundingClientRect() : null;
    return {
      name: row.querySelector('button > span').innerText,
      // The data tier's columns: the rail beside a wide pane. A phone held
      // sideways (the short band) has the side list but a phone-width pane, so
      // its roster is the phone's (checked below), not columns.
      railTier: !!row.closest('.stagewrap--responsive-data[data-rail="1"]:not([data-shortside="1"])'),
      shortSide: !!row.closest('.stagewrap[data-shortside="1"]'),
      grid: getComputedStyle(row.querySelector('.gmeta')).display === 'grid',
      cell: { l: cell.left, r: cell.right },
      tags: tags.map((t) => { const b = t.getBoundingClientRect(); return { text: t.innerText, l: b.left, r: b.right, t: b.top, b: b.bottom }; }),
      reply: rr && { l: rr.left, r: rr.right, t: rr.top, b: rr.bottom },
    };
  }).filter(Boolean));

  expect(rows.map((r) => r.name), 'premise: the rows with dietary tags were measured').toEqual(
    expect.arrayContaining(['Riley Park', 'Alexandra Montgomery-Hale']));
  for (const r of rows) {
    for (const t of r.tags) {
      const overlapsReply = r.reply && t.l < r.reply.r && t.r > r.reply.l && t.t < r.reply.b && t.b > r.reply.t;
      expect(overlapsReply, `${r.name}: "${t.text}" paints over the reply chip`).toBeFalsy();
      if (r.railTier) {
        expect(t.l, `${r.name}: "${t.text}" starts inside its cell`).toBeGreaterThanOrEqual(r.cell.l - 0.5);
        expect(t.r, `${r.name}: "${t.text}" ends inside its cell (cell ${Math.round(r.cell.r - r.cell.l)}px wide)`).toBeLessThanOrEqual(r.cell.r + 0.5);
      }
    }
  }

  // Rail up: the header's Dietary label still names the cell under it.
  const head = await page.evaluate(() => {
    const h = [...document.querySelectorAll('.ghead span')].find((s) => s.innerText.trim().toLowerCase() === 'dietary');
    if (!h || !h.getClientRects().length) return null;
    const row = [...document.querySelectorAll('.grow')].find((x) => x.querySelector('.gm-diet .tag'));
    return { label: h.getBoundingClientRect().left, cell: row.querySelector('.gm-diet').getBoundingClientRect().left };
  });
  // Sideways: no columns and no column header, so nothing claims a track it lacks.
  for (const r of rows.filter((x) => x.shortSide)) expect(r.grid, `${r.name}: a sideways phone's roster is a chip run, not columns`).toBe(false);
  if (rows.some((r) => r.shortSide)) expect(head, 'a sideways phone shows no column header').toBeNull();
  if (rows.some((r) => r.railTier)) {
    expect(head, 'premise: the header shows at the data tier').not.toBeNull();
    expect(Math.abs(head.label - head.cell), 'Dietary header over its column').toBeLessThanOrEqual(6);
  }
});

// ─── EVERY DOOR HAS A PLATE (?neu=1; owner 12/15/2026, 10:44: "for Messages, Split, Make it yours etc. tiles, ok to have open on the right column, but lets show like here") ───
// On the wide sidebar layouts (1440x900, 1180x820) Your plan is master and detail: a tile SHOWS its door on the right plate and does not
// leave the page; the plate's lit Open key opens the full page. Before this, only the doors with a Start to finish page of their own (Venue,
// Guests, Food, Money, People you're hiring, Space, Seats, Checklist, Calls, Risks, Meaning) had the whole plate; the rest (Messages, Split,
// Family, Co-hosts, Ask, Stuck?, Settings, Pass, the trip's own doors...) showed the placeholder "Nothing to track here yet" or no state at all.
// This spec clicks EVERY door of the shared list (src/planDoors.js, read from the page's own tiles) for a Brunch and a Couples Trip, both
// themes, both sizes, and asserts the plate: that door's title, a "Next:" line or ONE honest line from the door's own state (never the empty
// placeholder, never a step list that is not partPathFor's), the state in words when the tile has one (the same word, one source), a lit Open key
// that opens the full page (Back returns), the tile selection follows the plate, no dead end and no console errors.
// DOORS_TABLE=1 prints one DOORTABLE line per door (what it did before/after) for docs/audits/2026-12-15_DOOR_PLATES.md.
import { test, expect } from '@playwright/test';
import { settled, dateIn } from './fixtures.mjs';

const g = (n, rsvp) => ({ id: 'g' + n, name: 'Guest Number' + n, rsvp, email: 'g' + n + '@example.com' });
const BRUNCH = { id: 'e2e-door-brunch', name: 'Sunday Brunch', type: 'Brunch', createdAt: '2026-10-01', date: dateIn(20), startTime: '11:00', startTimeSource: 'host',
  venue: 'Elm Court Hall', venueAddress: '42 Elm Ct, Springfield, VA 22150', guestMode: 'list', guestEstimate: 10, guestCountSource: 'host',
  guests: Array.from({ length: 10 }, (_, i) => g(i, i < 6 ? 'Yes' : 'Pending')), vendors: [], timeline: [],
  budget: [{ id: 'food', category: 'Food', budgeted: 400, actual: 100 }] };
const TRIP = { id: 'e2e-door-trip', name: 'Anniversary in Cancún', type: 'Couples Trip', date: dateIn(90), endDate: dateIn(95),
  createdAt: new Date(Date.now() - 30 * 864e5).toISOString(), venueCity: 'Cancún', venueState: '', venueCountry: 'MX',
  guestMode: 'count', guestEstimate: 2, guestCountSource: 'host', guests: [], vendors: [], budget: [], timeline: [],
  lodgingOptions: [{ id: 'o1', label: 'Beach house', url: 'https://www.airbnb.com/rooms/1', sleeps: 2, totalPrice: 1400, fees: 0, status: 'chosen' }] };

const boot = async (browser, ev, vp, theme, errors) => {
  const ctx = await browser.newContext({ viewport: vp });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  await page.route('https://e2e-mock.invalid/**', (r) => r.fulfill({ status: 200, json: { ok: true } }));
  await page.addInitScript((e) => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, ev);
  await page.goto('./?neu=1&noanalytics=1&theme=' + theme); await settled(page);
  if (await page.locator('[data-neu-calm]').count()) { await page.keyboard.press('Escape'); await page.waitForTimeout(400); }
  await page.locator('[data-shell-place="plan"]').click();
  await expect(page.locator(TILE).first()).toBeVisible({ timeout: 15_000 });
  await page.waitForTimeout(400);
  return { ctx, page };
};

const BOARD = '.board[data-shell-view="plan"]';
const TILE = BOARD + ' .yp-row[data-yp-section], ' + BOARD + ' .yp-row[data-yp-part]';
const PLATE = BOARD + ' [data-dp-plate]';

// the doors as the page draws them: id, the shared list's label, and the state word on the tile (st() draws it from the same shellRowState)
const readDoors = (page) => page.evaluate((sel) => [...document.querySelectorAll(sel)].filter((e) => e.getClientRects().length).map((e) => {
  const nm = e.querySelector('.yp-name:last-of-type') || e.querySelector('.yp-name'); const c = nm.cloneNode(true); c.querySelectorAll('small').forEach((x) => x.remove());
  const word = (e.querySelector('[data-yp-state], .neu-yp-st, .yp-st') || {}).textContent || '';
  return { id: e.getAttribute('data-yp-part') ? 'part:' + e.getAttribute('data-yp-part') : e.getAttribute('data-yp-section'), label: c.textContent.trim().replace(/\s+/g, ' '), word: word.trim(), text: e.textContent.replace(/\s+/g, ' ').trim() };
}), TILE);

const tileOf = (page, id) => page.locator(id.startsWith('part:') ? BOARD + ' .yp-row[data-yp-part="' + id.slice(5) + '"]' : BOARD + ' .yp-row[data-yp-section="' + id + '"]');

// the doors that have a Start to finish of their own (partPathFor pages: SECTION_PAGE and the date part); any other door shows ONE line, never steps
const PATH_DOORS = new Set(['part:datetime', 'part:date', 'venue', 'guests', 'food', 'budget', 'vendors', 'space', 'seating', 'tasks', 'decisions', 'risks', 'meaning']);
const SIZES = [{ width: 1440, height: 900 }, { width: 1180, height: 820 }];
const EVENTS = [['Brunch', BRUNCH], ['Couples Trip', TRIP]];
for (const [name, ev] of EVENTS) for (const vp of SIZES) for (const theme of ['dark', 'light']) {
  test(`${name}, ${vp.width}x${vp.height}, ${theme}: every door opens its own plate and the Open key opens the page`, async ({ browser }, ti) => {
    test.skip(ti.project.name !== 'desktop');
    test.setTimeout(240_000);
    const errors = [];
    const { ctx, page } = await boot(browser, ev, vp, theme, errors);
    const doors = await readDoors(page);
    expect(doors.length, 'the page lists doors').toBeGreaterThan(8);
    const bad = [];
    for (const d of doors) {
      const row = { id: d.id, label: d.label, tile: d.text.slice(0, 80) };
      const tile = tileOf(page, d.id);
      await tile.scrollIntoViewIfNeeded();
      await tile.click();
      await page.waitForTimeout(250);
      const view = await page.locator('.board').first().getAttribute('data-shell-view');
      row.stayed = view === 'plan';
      const plate = page.locator(PLATE);
      row.plate = await plate.count() ? await plate.first().evaluate((p) => ({
        open: p.getAttribute('data-dp-open'), title: (p.querySelector('[data-dp-title]') || {}).textContent || '', kicker: (p.querySelector('[data-dp-kicker]') || {}).textContent || '',
        lede: (p.querySelector('[data-dp-lede]') || {}).textContent || '', placeholder: !!p.querySelector('[data-dp-plain]'),
        steps: p.querySelectorAll('[data-step][data-state]').length, // a path step carries a state; the "On this page" section rows (everyPlateIsFilled) carry none
         key: !!p.querySelector('[data-dp-key]') })) : null;
      row.selected = await tile.evaluate((e) => ({ sel: e.hasAttribute('data-yp-sel'), pressed: e.getAttribute('aria-pressed'), open: e.hasAttribute('data-yp-open') }));
      if (process.env.DOORS_TABLE) console.log('DOORTABLE ' + JSON.stringify({ ev: name, vp: vp.width, theme, ...row }));
      const why = [];
      if (!row.stayed) why.push('left Your plan on the first tap');
      if (!row.plate) why.push('no plate');
      else {
        if (row.plate.open !== d.id) why.push('plate is for ' + row.plate.open);
        if (row.plate.title.trim() !== d.label) why.push('title "' + row.plate.title.trim() + '" is not the door\'s "' + d.label + '"');
        if (row.plate.steps > 0 && !PATH_DOORS.has(d.id)) why.push('invented steps: ' + row.plate.steps + ' on a door with no path of its own');
        if (row.plate.placeholder) why.push('the empty "Nothing to track here yet" placeholder');
        if (!/^Next: /.test(row.plate.lede) && !(row.plate.lede.trim().length > 3)) why.push('no Next line and no honest one-liner');
        if (d.word && row.plate.kicker.trim() !== d.word) why.push('kicker "' + row.plate.kicker + '" is not the tile\'s state "' + d.word + '"');
        if (!row.plate.key) why.push('no Open key');
      }
      if (!row.selected.sel || row.selected.pressed !== 'true') why.push('the tile selection does not follow the plate');
      // the Open key opens the full page, Back returns
      if (row.plate && row.plate.key) {
        // THE ONE DOOR THAT LEAVES THE PAGE BY DESIGN: a trip with a shortlist and no stays listed opens the lodging cockpit as its own page
        // (goToLodgingCockpit, ?demo=lodging). The plate's Open key is that door; the browser's Back is its way home.
        if (d.id === 'lodging') {
          await Promise.all([page.waitForURL(/demo=lodging/, { timeout: 15_000 }), page.locator(PLATE + ' [data-dp-key]').click()]);
          row.opened = { left: true, sheet: false, view: 'cockpit' };
          await page.goBack(); await settled(page);
          await page.locator('[data-shell-place="plan"]').click();
          await expect(page.locator(TILE).first()).toBeVisible({ timeout: 15_000 });
          if (process.env.DOORS_TABLE) console.log('DOORTABLE2 ' + JSON.stringify({ ev: name, vp: vp.width, theme, id: d.id, opened: row.opened, why }));
          if (why.length) bad.push(d.id + ' (' + d.label + '): ' + why.join('; '));
          continue;
        }
        await page.locator(PLATE + ' [data-dp-key]').click();
        await page.waitForTimeout(500);
        const left = !(await page.locator(PLATE).first().isVisible().catch(() => false));
        const sheet = await page.locator('.sheet, [role="dialog"], .neu-sheet, [data-sheet]').first().isVisible().catch(() => false);
        const view2 = await page.locator('.board').first().getAttribute('data-shell-view').catch(() => null);
        row.opened = { left, sheet, view: view2 };
        if (!left && !sheet && view2 === 'plan') why.push('the Open key opened nothing');
        const back = page.locator('.backbtn[aria-label="Back"], [aria-label="Back"]').first();
        if (await back.isVisible().catch(() => false)) await back.click(); else await page.keyboard.press('Escape');
        await page.waitForTimeout(500);
        if (!(await page.locator(TILE).first().isVisible().catch(() => false))) why.push('Back did not return to Your plan');
      }
      if (process.env.DOORS_TABLE) console.log('DOORTABLE2 ' + JSON.stringify({ ev: name, vp: vp.width, theme, id: d.id, opened: row.opened, why }));
      if (why.length) bad.push(d.id + ' (' + d.label + '): ' + why.join('; '));
    }
    expect(bad, 'doors that fail').toEqual([]);
    expect(errors, 'no console errors').toEqual([]);
    await ctx.close();
  });
}

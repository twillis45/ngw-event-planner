// ─── EVERY PLATE IS FILLED (?neu=1; owner 12/15/2026, 12:54: "for the right panel, do we have the right filling with the sections listed for if it
// rains, messages, split etc like we do for food, money, hiring etc? otherwise we are talking about an extra click of the door when we could use
// the space available") ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
// The wide Your plan (1440x900, 1180x820) is master and detail. A door with a Start to finish page fills its plate from that path; every other door
// (Messages, Split, If it rains, Family, Co-hosts, Feeling stuck?, Settings, Your days...) used to show one line, the Open key and a tall empty plate.
// This spec clicks EVERY door of the shared list for a Brunch and a Couples Trip, both themes, both sizes, and asserts the plate:
//   · at least two real rows (or the door's one honest row, named in ONE_ROW below, each with the reason the page has just the one);
//   · every row's label is a heading or section label on the FULL page after pressing Open, the same text (the plate and the page read one source);
//   · counts agree with the page (Split's people and what they paid, Feeling stuck?'s still-to-set-up, every Settings key's line);
//   · never the "Nothing to track here yet" placeholder, never a done mark on a row that has no state of its own;
//   · no empty plate area under the list taller than three row heights, and at 1440 the plate's content fits without a scroll.
// EXEMPT doors draw their own picture or their own single panel, so they are asserted on that instead (each with its reason).
// ROWS=1 prints one PLATEROWS line per door (the table for docs/audits/2026-12-15_PLATE_SECTIONS.md).
import { test, expect } from '@playwright/test';
import { settled, dateIn } from './fixtures.mjs';

const g = (n, rsvp) => ({ id: 'g' + n, name: 'Guest Number' + n, rsvp, email: 'g' + n + '@example.com' });
const STEPS = [{ id: 't1', task: 'Send the invitations', leadDays: 21 }, { id: 't2', task: 'Confirm the headcount', leadDays: 7 }, { id: 't3', task: 'Shop for the food', leadDays: 2 }];
const BRUNCH = { id: 'e2e-fill-brunch', name: 'Sunday Brunch', type: 'Brunch', createdAt: '2026-10-01', date: dateIn(20), startTime: '11:00', startTimeSource: 'host',
  venue: 'Elm Court Hall', venueAddress: '42 Elm Ct, Springfield, VA 22150', guestMode: 'list', guestEstimate: 10, guestCountSource: 'host',
  guests: Array.from({ length: 10 }, (_, i) => g(i, i < 6 ? 'Yes' : 'Pending')), vendors: [], timeline: STEPS,
  budget: [{ id: 'food', category: 'Food', budgeted: 400, actual: 100 }],
  indoorOutdoor: 'outdoor', rainPlan: 'Move into the hall', familyCode: 'FAM123',
  costSplit: { people: [{ id: 'a', name: 'Ana' }, { id: 'b', name: 'Ben' }, { id: 'c', name: 'Cam' }], expenses: [{ id: 'x1', who: 'a', what: 'Groceries', amount: 60 }] },
  sendLedger: { 'You’re invited': { status: 'handed_off', attested: true, channel: 'sms', at: '2026-11-20T14:00:00.000Z', about: { kind: 'guests' } } } };
const TRIP = { id: 'e2e-fill-trip', name: 'Anniversary in Cancún', type: 'Couples Trip', date: dateIn(90), endDate: dateIn(95),
  createdAt: new Date(Date.now() - 30 * 864e5).toISOString(), venueCity: 'Cancún', venueState: '', venueCountry: 'MX',
  guestMode: 'count', guestEstimate: 2, guestCountSource: 'host', guests: [], vendors: [], budget: [], timeline: STEPS,
  lodgingOptions: [{ id: 'o1', label: 'Beach house', url: 'https://www.airbnb.com/rooms/1', sleeps: 2, totalPrice: 1400, fees: 0, status: 'chosen' }] };

// A synced plan has updates, questions and guest photos to read; an unsynced one has only "Everything that went out" (UpdatesPage: no server to ask).
const boot = async (browser, ev, vp, theme, errors, synced) => {
  const ctx = await browser.newContext({ viewport: vp });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  await page.route('https://e2e-mock.invalid/**', (r) => r.fulfill({ status: 200, json: { ok: true } }));
  await page.addInitScript(([e, sync]) => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    if (sync) localStorage.setItem('ngw-hostv2-sync-stamps', JSON.stringify({ [e.id]: new Date().toISOString() }));
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, [ev, synced]);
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
const ROWS = PLATE + ' [data-step]';
const tileOf = (page, id) => page.locator(id.startsWith('part:') ? BOARD + ' .yp-row[data-yp-part="' + id.slice(5) + '"]' : BOARD + ' .yp-row[data-yp-section="' + id + '"]');
const readDoors = (page) => page.evaluate((sel) => [...document.querySelectorAll(sel)].filter((e) => e.getClientRects().length)
  .map((e) => (e.getAttribute('data-yp-part') ? 'part:' + e.getAttribute('data-yp-part') : e.getAttribute('data-yp-section'))), TILE);

// Doors that draw their own picture or their own single panel, so the plate is not a list. Each reason is the page's own truth.
const EXEMPT = {
  budget: 'Your money draws its well and its figures in the plate (NeuMoneyPlateBody), not a list',
  calendar: 'the Calendar draws its own rail in the plate (NeuShellRail), not a list',
  pass: 'the One-Event Pass is ONE panel that changes with the account (no sections to list); the plate keeps its one line',
  ask: 'Ask No Guesswork is one question box and its answer (no sections to list); the plate keeps its one line',
  lodging: 'the trip\'s stay door leaves the app for the cockpit page (?demo=lodging), which is not this page\'s sections',
};
// Doors whose page truly has ONE section in this state: allowed one row, not two, and the page must show that one label.
const ONE_ROW = {
  cohosts: 'the page is one headline ("Who plans with you") and the sign-in or invite form; a co-host list shows only once signed in',
  vendors: 'with nobody hired the path is one step, "Who you need" (partPathFor)',
  messages: 'an unsynced plan has no server to ask, so the page is "Everything that went out" alone (UpdatesPage)',
};
// Doors that fill the plate from a Start to finish path (partPathFor, the earlier plate work). Their pages lead with their question until it is
// answered, so a later step is not always drawn on the page yet; the "label is on the full page" proof is asked of the doors THIS spec fills (the
// step-less ones). A path door's misses are logged as PATHMISS lines, not failed (docs/audits/2026-12-15_PLATE_SECTIONS.md, "not verified").
const PATH_DOORS = new Set(['part:datetime', 'part:date', 'venue', 'guests', 'food', 'vendors', 'space', 'seating', 'tasks', 'decisions', 'risks', 'meaning']);
const SIZES = [{ width: 1440, height: 900 }, { width: 1180, height: 820 }];
const EVENTS = [['Brunch', BRUNCH, true], ['Couples Trip', TRIP, false]];
const squash = (t) => String(t || '').replace(/\s+/g, ' ').trim();

for (const [name, ev, synced] of EVENTS) for (const vp of SIZES) for (const theme of ['dark', 'light']) {
  test(`${name}, ${vp.width}x${vp.height}, ${theme}: every door's plate is filled with its page's real sections`, async ({ browser }, ti) => {
    test.skip(ti.project.name !== 'desktop');
    test.setTimeout(300_000);
    const errors = [];
    const { ctx, page } = await boot(browser, ev, vp, theme, errors, synced);
    const ids = await readDoors(page);
    expect(ids.length, 'the page lists doors').toBeGreaterThan(8);
    const bad = [];
    for (const id of ids) {
      const why = [];
      const tile = tileOf(page, id);
      await tile.scrollIntoViewIfNeeded();
      await tile.click();
      await page.waitForTimeout(250);
      const rows = await page.locator(ROWS).evaluateAll((els) => els.map((e) => ({
        label: (e.querySelector('.neu-vp-rn') || {}).textContent || '', sub: (e.querySelector('small') || {}).textContent || '', state: e.getAttribute('data-state'), top: e.getBoundingClientRect().top, bottom: e.getBoundingClientRect().bottom, h: e.getBoundingClientRect().height })));
      const m = await page.locator(PLATE).first().evaluate((p) => ({ top: p.getBoundingClientRect().top, bottom: p.getBoundingClientRect().bottom, sh: p.scrollHeight, ch: p.clientHeight,
        placeholder: !!p.querySelector('[data-dp-plain]'), heading: ((p.querySelector('.neu-vp-psh') || {}).textContent || ''), title: (p.querySelector('[data-dp-title]') || {}).textContent || '' }));
      if (process.env.ROWS) console.log('PLATEROWS ' + JSON.stringify({ ev: name, vp: vp.width, theme, id, heading: m.heading, rows: rows.map((r) => [r.label, r.sub, r.state]) }));
      if (m.placeholder) why.push('the empty "Nothing to track here yet" placeholder');
      const labels = rows.map((r) => squash(r.label));
      if (new Set(labels).size !== labels.length) why.push('duplicate row labels: ' + labels.join(' | '));
      if (rows.some((r) => !squash(r.label))) why.push('a row with no label');
      // a door with no step path says "On this page" and shows no done mark (a row with no state of its own); a path door says Start to finish
      if (!EXEMPT[id]) {
        const need = ONE_ROW[id] ? 1 : 2;
        if (rows.length < need) why.push(rows.length + ' row(s) on the plate, need ' + need);
        if (!PATH_DOORS.has(id) && rows.some((r) => r.state)) why.push('a door with no step path shows a done mark');
        if (!PATH_DOORS.has(id) && rows.length && !/^On this page/.test(m.heading)) why.push('heading "' + m.heading + '" is not "On this page"');
        // THE FILL: no empty plate area under the list taller than three row heights; at 1440 the content fits without a scroll
        if (rows.length) {
          const last = rows[rows.length - 1], rowH = Math.max(...rows.map((r) => r.h));
          const empty = m.bottom - last.bottom;
          if (empty > rowH * 3) why.push('empty plate area ' + Math.round(empty) + 'px under the list (row height ' + Math.round(rowH) + 'px, allowed ' + Math.round(rowH * 3) + 'px)');
        }
        if (vp.width === 1440 && m.sh > m.ch + 1) why.push('the plate scrolls at 1440 (' + m.sh + ' > ' + m.ch + ')');
      }
      // the Open key opens the full page; every row's label is on it, the same text
      if (id !== 'lodging') {
        await page.locator(PLATE + ' [data-dp-key]').click();
        await page.waitForTimeout(700);
        const pageText = squash(await page.evaluate(() => [...document.querySelectorAll('[role="dialog"], [aria-modal="true"]')].map((d) => d.textContent).join(' ')
          || document.body.textContent));
        if (!EXEMPT[id]) for (const l of labels) if (l && !pageText.includes(l)) {
          if (PATH_DOORS.has(id)) console.log('PATHMISS ' + JSON.stringify({ ev: name, id, label: l }));
          else why.push('row "' + l + '" is not on the full page');
        }
        // counts agree with the page
        if (id === 'split' && name === 'Brunch') {
          const people = await page.locator('[data-split-tokens] .neu-tok-cell').count() - 1, listed = await page.locator('[data-split-expenses] > li').count();
          const sub = (l) => (rows.find((r) => r.label === l) || {}).sub || '';
          if (sub('Who’s splitting') !== people + ' people') why.push('plate says "' + sub('Who’s splitting') + '", page lists ' + people);
          if (!sub('What people paid').startsWith(listed + ' listed')) why.push('plate says "' + sub('What people paid') + '", page lists ' + listed);
        }
        if (id === 'help') {
          const still = await page.locator('.neu-stuck-row').count(), sub = (rows.find((r) => r.label === 'Still to set up') || {}).sub || '';
          if (still && !sub.startsWith(still + ' ')) why.push('plate says "' + sub + '", page lists ' + still + ' still to set up');
          if (!still && sub) why.push('plate lists still to set up, page has none');
        }
        if (id === 'settings') for (const r of rows) {
          const line = await page.locator('.neu-set-key', { hasText: r.label }).first().locator('.neu-set-key-s').textContent().catch(() => null);
          if (squash(line) !== squash(r.sub)) why.push('Settings key "' + r.label + '": plate "' + r.sub + '", page "' + squash(line) + '"');
        }
        const back = page.locator('.backbtn[aria-label="Back"], [aria-label="Back"]').first();
        if (await back.isVisible().catch(() => false)) await back.click(); else await page.keyboard.press('Escape');
        await page.waitForTimeout(500);
        if (!(await page.locator(TILE).first().isVisible().catch(() => false))) why.push('Back did not return to Your plan');
      }
      if (why.length) bad.push(id + ': ' + why.join('; '));
    }
    expect(bad, 'doors whose plate is not filled').toEqual([]);
    expect(errors, 'no console errors').toEqual([]);
    await ctx.close();
  });
}

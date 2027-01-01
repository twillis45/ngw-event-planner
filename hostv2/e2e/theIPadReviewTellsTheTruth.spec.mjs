// ─── THE IPAD REVIEW TELLS THE TRUTH (owner's iPad review, 12/4/2026) ────────
//
// The owner read the live app on an iPad in landscape (sidebar plus one pane,
// dark) and found six places where it said something untrue or said it twice:
//
// 1. The sidebar said Venue "Done" while Venue's own Start to finish said
//    "3 of 4 done". The sidebar read the plan ledger, whose venue parts are the
//    place and its address; the page also asks whether the space works and
//    whether it is booked. The sidebar was wrong. Now every row with a page
//    reads that page's own path (partPathFor), and "Your plan · N of M handled"
//    counts the rows that show a status.
// 2. People you're hiring, Space & seats and Who sits where showed no
//    status at all. The rule now: a row has a status exactly when its page has a
//    Start to finish (or it is a plan part with no page yet); a tool or a place
//    (Calendar, Messages, Co-hosts, the pass, settings) has none.
// 3. Space's supplies read "Rent folding", "Have these second screen" and
//    "Still to get: coolers, folding and folding table." (the name builder cut
//    "Folding / extra chairs" at its slash).
// 4. Space read "What to bring / 3 still to get / Still to get: … / What to
//    bring", and People you're hiring "Who you've hired / No one hired yet / No
//    vendors on this event yet." The eyebrow and the repeated sentence are gone.
// 5. The One-Event Pass sheet at 1194 had a dark block at its top-left edge,
//    next to the sidebar: the sheet and its scrim started 20px into the pane
//    (the old rail's grid gap, which the new sidebar does not have), and the
//    pane's sticky bar showed through the strip.
// 6. Food's Dietary needs read "3 meals unanswered": three guests who haven't
//    picked a meal. A person is never "unanswered".
//
// One made-up plan: a watch party for 13 guests, two days out.
import { PNG } from 'pngjs';
import { test, expect, settled, dateIn, openSectionByName, openJumpTo, passRow, openShellMenu } from './fixtures.mjs';
import { openGear } from './spaceSheetFixture.mjs';

const g = (i, extra) => ({ id: 'wg' + i, name: 'Guest ' + (i + 1), email: 'wg' + i + '@example.com', rsvp: 'Yes', ...extra });
const WATCH = {
  id: 'ipad-watch', name: 'Finals watch party', type: 'Watch Party', date: dateIn(2), startTime: '19:00', createdAt: dateIn(-10),
  guestMode: 'list', guestCountSource: 'host', vendors: [], budget: [], timeline: [],
  // The place and its address are set (the ledger's two venue parts); the page
  // still has the space and the booking open.
  venue: 'Riverside Hall', venueCity: 'Annapolis', venueState: 'MD', venueKind: 'venue', venueConfirmed: true,
  capacityOwned: { 'second screen': true },
  // One pescatarian, nine standard, three who haven't picked.
  guests: [g(0, { meal: 'Pescatarian', diets: ['Pescatarian'] }), ...Array.from({ length: 12 }, (_, i) => g(i + 1, i < 9 ? { meal: 'Standard' } : {}))],
};

const boot = async (page) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return;
    sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e]));
    localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, WATCH);
  await page.goto('?elegant=1');
  await settled(page);
};

// Each row with a part page, and the page it opens.
const PAGES = [
  { k: 'venue', name: 'Venue', part: 'venue' },
  { k: 'food', name: 'Food & supplies', part: 'food' },
  { k: 'budget', name: 'Your money', part: 'money' },
  { k: 'vendors', name: 'People you’re hiring', part: 'vendors' },
  // Removed: Space's row status against "Start to finish"; Gear has no such path, item 2 still checks the row has a status (owner approved 12/29 EST).
  { k: 'seating', name: 'Who sits where', part: 'seating' },
];
// Rows that are tools or places: no status.
const TOOLS = ['calendar', 'messages', 'cohosts', 'family', 'pass'];

// The index: the sidebar where the shell has one, else the phone's Your plan.
const hasSidebar = async (page) => (await page.locator('[data-side-section]').count()) > 0;
const toIndex = async (page) => {
  if (await page.locator('.sheet').count()) { await page.keyboard.press('Escape'); await page.waitForTimeout(250); }
  if (await page.locator('[data-parts-kit]').count()) { await page.keyboard.press('Escape'); await page.waitForTimeout(250); }
  // A short landscape screen keeps the sidebar behind ☰: open it.
  await openShellMenu(page);
  if (await hasSidebar(page)) return;
  await page.locator('[data-shell-tabs]').getByRole('button', { name: 'Your plan', exact: true }).click();
  await page.locator('[data-your-plan]').waitFor();
};
// THE SIDEWAYS PHONE (860x430, the landscape project) wears the shell since
// phone-landscape-shell (12/4/2026): the side list beside one pane, the iPad's
// sidebar packed for a short screen. So it has a status index, and every item
// here runs on it exactly as on the iPad: its rows must say what their pages
// say. Where a layout has no status index at all (no tabs, no side list), its
// "Jump to a section" list must show no status on any row, so none can
// disagree with its page. Checked, not skipped, so a status that appears
// there later has to meet item 1's rule.
const hasStatusIndex = async (page) => (await page.locator('[data-shell-tabs], [data-shell-side]').count()) > 0;
const noStatusOnTheJumpList = async (page) => {
  await openJumpTo(page);
  const sheet = page.locator('.sheet').last();
  await sheet.getByText('Jump to a section', { exact: false }).first().click();
  // PREMISE: the part rows are listed.
  await expect(page.locator('.sheet').last().getByText('Venue', { exact: false }).first()).toBeVisible();
  await expect(page.locator('[data-yp-state]')).toHaveCount(0);
};
const rowSel = async (page, k) => ((await hasSidebar(page)) ? `[data-side-section="${k}"]` : `[data-your-plan] [data-yp-section="${k}"]`);
const statusOf = async (page, k) => {
  const st = page.locator((await rowSel(page, k)) + ' [data-yp-state]');
  return (await st.count()) ? st.first().getAttribute('data-yp-state') : null;
};
const allStatuses = async (page) => {
  // The phone's Your plan folds its extras behind one "More" tile at the end of the list (planDoors.js collapseExtras, 12/15/2026), but the
  // line above it counts every section, so the rows are counted with More open.
  const more = page.locator('[data-your-plan] [data-yp-more]');
  if (!(await hasSidebar(page)) && (await more.count()) && (await more.first().getAttribute('aria-expanded')) !== 'true') await more.first().click();
  const sel = (await hasSidebar(page)) ? '[data-shell-row]' : '[data-your-plan] .yp-row';
  return page.locator(sel).evaluateAll((els) => els.map((el) => { const t = el.querySelector('[data-yp-state]'); return t ? t.getAttribute('data-yp-state') : null; }));
};
const handledLine = async (page) => {
  const el = page.locator((await hasSidebar(page)) ? '[data-side-prog]' : '[data-yp-prog]');
  return (await el.first().textContent()) || '';
};
// Start to finish's own count, as the page prints it.
const startToFinish = async (kit) => {
  const fold = kit.locator('[data-path-fold] .val');
  if (await fold.count()) {
    const m = /(\d+) of (\d+) done/.exec((await fold.first().textContent()) || '');
    return { done: Number(m[1]), total: Number(m[2]) };
  }
  const steps = kit.locator('[data-path]').first().locator('[data-step]');
  const states = await steps.evaluateAll((els) => els.map((el) => el.getAttribute('data-state')));
  return { done: states.filter((s) => s === 'done').length, total: states.length };
};
const openPage = async (page, name, part) => {
  await openSectionByName(page, name);
  const kit = page.locator(`[data-parts-kit="${part}"]`).first();
  await kit.waitFor();
  return kit;
};

test.describe('the iPad review tells the truth', () => {
  test.beforeEach(async ({ page }) => { test.setTimeout(150000); await boot(page); });

  test('1. every part row’s status is its page’s Start to finish: Done only at N of N', async ({ page }) => {
    if (!(await hasStatusIndex(page))) return noStatusOnTheJumpList(page);
    for (const { k, name, part } of PAGES) {
      const kit = await openPage(page, name, part);
      // A page that leads with its question shows that instead of its path:
      // it is asking, so it is not Done.
      const asking = (await kit.locator('[data-question]').count()) > 0;
      const { done, total } = asking ? { done: 0, total: 1 } : await startToFinish(kit);
      expect(total, `${name}: the page has a Start to finish`).toBeGreaterThan(0);
      await toIndex(page);
      const st = await statusOf(page, k);
      expect(st, `${name}: a part page's row has a status`).not.toBeNull();
      expect(st === 'done', `${name}: the row says ${st} while its page says ${asking ? 'a question' : done + ' of ' + total + ' done'}`).toBe(done === total);
    }
  });

  test('1. Venue is not Done while its page has steps open', async ({ page }) => {
    if (!(await hasStatusIndex(page))) return noStatusOnTheJumpList(page);
    const kit = await openPage(page, 'Venue', 'venue');
    const { done, total } = await startToFinish(kit);
    // PREMISE: the fixture's venue has the place and address, not the booking.
    expect(done).toBeLessThan(total);
    await toIndex(page);
    expect(await statusOf(page, 'venue')).not.toBe('done');
  });

  test('1. Your plan’s count is the plan’s parts, said once', async ({ page }) => {
    if (!(await hasStatusIndex(page))) return noStatusOnTheJumpList(page);
    await toIndex(page);
    // Changed 1/1/2027: CHECKS-batch9.md decision 4, one count per screen. The line counts the plan's parts, never the rows.
    const line = await handledLine(page);
    expect(line).not.toMatch(/sections/);
    // The figures are the parts the What’s counted panel lists (set keys and open rows), one by one.
    const set = await page.locator('#whats-counted .neu-wc-k').count();
    const open = await page.locator('#whats-counted .neu-wc-row').count();
    // PREMISE: there are parts to count.
    expect(set + open).toBeGreaterThan(4);
    expect(line).toContain(open ? `${set} of ${set + open} basics set` : `All ${set} set`);
  });

  test('2. hiring, space and seating carry a status; tools and places carry none', async ({ page }) => {
    if (!(await hasStatusIndex(page))) return noStatusOnTheJumpList(page);
    await toIndex(page);
    for (const k of ['vendors', 'space', 'seating']) expect(await statusOf(page, k), k).not.toBeNull();
    for (const k of TOOLS) {
      if (!(await page.locator(await rowSel(page, k)).count())) continue;
      expect(await statusOf(page, k), k).toBeNull();
    }
  });

  // UPDATED 12/28/2026 (owner approved): the bring list is Gear's groups. 
  // Removed: the "What to bring" heading; HELPERS.md problem 3, one of five names for one list (owner approved 12/29 EST).
  test('3 and 4. Gear names whole things and says Still to get once', async ({ page }) => {
    const gear = await openGear(page);
    const rows = await gear.locator('[data-gear-list]:not([data-gear-list="borrowed"]) button.hp-row .nm').evaluateAll((els) => els.map((el) => (el.firstChild && el.firstChild.textContent) || ''));
    // PREMISE: the watch party's list is on the screen.
    expect(rows.length).toBeGreaterThan(2);
    // UPDATED 12/28/2026: the name is the thing; the verb stands under it (the approved Gear picture).
    expect(rows).toEqual(expect.arrayContaining(['Folding chairs', 'Second screen']));
    await expect(gear.locator('button.hp-row', { hasText: 'Folding chairs' }).locator('small')).toHaveText(/^Rent · Need \d+$/);
    for (const r of rows) expect(r, 'a supply name ends on a describing word').not.toMatch(/\b(folding|cocktail|second|extra)$/i);
    for (const r of rows) expect(r).not.toMatch(/^Have these /);
    await expect(gear.locator('[data-gear-stat="toget"]')).toHaveCount(1);
    await expect(gear.locator('[data-gear-group="toget"]')).toHaveCount(rows.length ? await gear.locator('[data-gear-list="toget"]').count() : 0);
    await expect(gear.locator('[data-part-guide]')).toHaveCount(0);
    await expect(gear.getByText(/Still to get:/)).toHaveCount(0);
  });

  test('4. People you’re hiring says "No one hired yet" once', async ({ page }) => {
    const kit = await openPage(page, 'People you’re hiring', 'vendors');
    await expect(kit.locator('[data-part-hero] .fig')).toHaveText('No one hired yet');
    await expect(kit.locator('[data-part-hero] .lbl')).toHaveCount(0);
    await expect(kit.locator('[data-part-guide]')).toHaveCount(0);
    await expect(kit.getByText('No vendors on this event yet.')).toHaveCount(0);
  });

  test('6. Food no longer says guests haven’t picked a meal (they eat Standard, 12/15/2026), and never "unanswered"', async ({ page }) => {
    const kit = await openPage(page, 'Food & supplies', 'food');
    const fold = kit.locator('[data-path-fold] button');
    if (await fold.count() && (await fold.first().getAttribute('aria-expanded')) === 'false') await fold.first().click();
    const diet = kit.locator('[data-step="diet"]').first();
    await expect(diet).not.toContainText(/haven.t picked a meal/);
    await expect(kit).not.toContainText(/unanswered/i);
  });

  test('5. the One-Event Pass sheet meets the sidebar: no strip of the pane shows at its edge', async ({ page }) => {
    const sidebar = (await page.locator('.stagewrap[data-shell="side"]').count()) > 0;
    await openJumpTo(page);
    // The sideways phone's rail is drawn but hidden; its rows are under Menu.
    const menuOpen = async () => ((await page.locator('#sheet-title').count()) && (await page.locator('#sheet-title').textContent()) === 'Menu');
    // The phone's Your plan keeps the Pass (and the other extras) behind its one "More" tile (planDoors.js collapseExtras, 12/15/2026): open it first.
    const more = page.locator('[data-your-plan] [data-yp-more]');
    if (!(await passRow(page).filter({ visible: true }).count()) && (await more.count()) && (await more.first().getAttribute('aria-expanded')) !== 'true') await more.first().click();
    if (!(await passRow(page).filter({ visible: true }).count()) && !(await menuOpen()) && (await page.locator('[aria-label="Menu"]').count())) {
      await page.locator('[aria-label="Menu"]').first().click();
      await expect(page.locator('#sheet-title')).toHaveText('Menu');
    }
    // That Menu has no pass row while billing is off (no Your plan list holds
    // one at this size), and there is no sidebar for a strip to show beside.
    // The edge rule is checked on the sheet that is open, Menu.
    const pass = passRow(page).filter({ visible: true });
    if (sidebar || (await pass.count())) {
      await pass.first().click();
      await expect(page.locator('#sheet-title')).toHaveText('The One-Event Pass');
    }
    await page.waitForTimeout(600);
    if (!sidebar) {
      // No sidebar at this size: the scrim behind the sheet spans the whole
      // screen, so no strip of the page shows at either edge.
      const s = await page.evaluate(() => {
        const r = document.querySelector('.sheet-scrim').getBoundingClientRect();
        return { left: r.left, right: r.right, w: window.innerWidth };
      });
      expect(s.left, `scrim starts at ${s.left}`).toBeLessThanOrEqual(1);
      expect(s.right, `scrim ends at ${s.right} of ${s.w}`).toBeGreaterThanOrEqual(s.w - 1);
      return;
    }
    const m = await page.evaluate(() => {
      const side = document.querySelector('.stagewrap > .srail').getBoundingClientRect();
      const sheet = document.querySelector('.sheet[role="dialog"]').getBoundingClientRect();
      return { sideRight: side.right, sheetLeft: sheet.left };
    });
    // The sheet starts where the sidebar ends.
    expect(Math.abs(m.sheetLeft - m.sideRight), `sheet at ${m.sheetLeft}, sidebar ends at ${m.sideRight}`).toBeLessThanOrEqual(1);
    // And the pixels next to the sidebar are the sheet's surface: each spot just
    // right of the sidebar matches the sheet's own padding at the same height.
    const x0 = Math.ceil(m.sideRight) + 3;
    const ref = Math.round(m.sheetLeft) + 8;
    const shot = PNG.sync.read(await page.screenshot({ clip: { x: 0, y: 0, width: ref + 4, height: 120 } }));
    const px = (x, y) => { const i = (shot.width * y + x) * 4; return [shot.data[i], shot.data[i + 1], shot.data[i + 2]]; };
    for (const y of [20, 40, 60]) {
      const a = px(x0, y), b = px(ref, y);
      const diff = Math.max(...a.map((v, i) => Math.abs(v - b[i])));
      expect(diff, `at y ${y}: ${a} beside the sidebar, ${b} on the sheet`).toBeLessThanOrEqual(3);
    }
  });
});

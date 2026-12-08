// ─── THE IPAD REVIEW TELLS THE TRUTH (owner's iPad review, 12/4/2026) ────────
//
// The owner read the live app on an iPad in landscape (sidebar plus one pane,
// dark) and found six places where it said something untrue or said it twice:
//
// 1. The sidebar said Venue "Done" while Venue's own Start to finish said
//    "3 of 4 done". On 12/4 the sidebar was made to read each page's path.
//    SUPERSEDED (owner, 12/6/2026, option B): the upright iPad then read
//    "Guests & invite · Open" under "✓ Guests" on the ribbon, and two
//    different "handled" counts. The owner's ruling: the sidebar and the ribbon
//    agree. Every row says what its ledger parts say (planRowStates), Done
//    exactly when they are all ✓, whatever its page still lists; open rows say
//    Next, Needs you or Later; "Your plan · N of M handled" is the ribbon's own
//    count. A page keeps its own Start to finish.
// 2. People you're hiring, Space, seats & helpers and Who sits where showed no
//    status at all. The 12/4 rule gave every row with a page a status.
//    SUPERSEDED (12/6/2026): a row has a status exactly when the ledger counts
//    a part under it, so Space and Who sits where (no part) say nothing, and
//    neither does a tool or a place (Calendar, Messages, Co-hosts, the pass).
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
import { PART_NAME } from './partNames.mjs';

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

// The test's own map from a ledger part to the row that holds it (Date & time
// is its own row), written out here so the check does not lean on the code.
const ROW_OF = { location: 'venue', venueaddress: 'venue', headcount: 'guests', thankyous: 'guests', food: 'food', shopping: 'food',
  budget: 'budget', vendors: 'vendors', payments: 'vendors', lodging: 'lodging', rain: 'rain', crabs: 'crabs' };
const rowOfPart = (id) => ROW_OF[id] || 'part:' + id;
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
  await expect(page.locator('.sheet').last().getByText(PART_NAME.venue, { exact: false }).first()).toBeVisible();
  await expect(page.locator('[data-yp-state]')).toHaveCount(0);
};
// A section's row, or a part that is its own row ("part:datetime").
const rowSel = async (page, k) => {
  const part = /^part:(.+)$/.exec(k);
  if (await hasSidebar(page)) return part ? `[data-shell-row][data-yp-part="${part[1]}"]` : `[data-side-section="${k}"]`;
  return part ? `[data-your-plan] [data-yp-part="${part[1]}"]` : `[data-your-plan] [data-yp-section="${k}"]`;
};
const statusOf = async (page, k) => {
  const st = page.locator((await rowSel(page, k)) + ' [data-yp-state]');
  return (await st.count()) ? st.first().getAttribute('data-yp-state') : null;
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
// The ledger as the screen shows it: the upright iPad's ribbon chips and the
// reasons list both carry data-reason-part (✓ as data-state="done"; the part
// Next step asks about as data-state="now" or .is-now). The phone's list is
// closed at rest: "What's counted ▾" opens it.
const ledger = async (page) => {
  if (!(await page.locator('[data-reason-part]').count()) && (await page.locator('[data-pp-prog] .pp-prog-b').count())) {
    await page.locator('[data-pp-prog] .pp-prog-b').first().click();
  }
  await page.locator('[data-reason-part]').first().waitFor({ state: 'attached' });
  const all = await page.locator('[data-reason-part]').evaluateAll((els) => els.map((el) => ({
    id: el.getAttribute('data-reason-part'), done: el.getAttribute('data-state') === 'done',
    now: el.getAttribute('data-state') === 'now' || el.classList.contains('is-now') })));
  return all.filter((p, i) => all.findIndex((q) => q.id === p.id) === i);
};
const heldBy = (parts) => {
  const out = {};
  for (const p of parts) (out[rowOfPart(p.id)] = out[rowOfPart(p.id)] || []).push(p);
  return out;
};
const openPage = async (page, name, part) => {
  await openSectionByName(page, name);
  const kit = page.locator(`[data-parts-kit="${part}"]`).first();
  await kit.waitFor();
  return kit;
};

test.describe('the iPad review tells the truth', () => {
  test.beforeEach(async ({ page }) => { test.setTimeout(150000); await boot(page); });

  test('1. every row says what its ledger parts say: Done exactly when all are ✓, else Next, Needs you or Later', async ({ page }) => {
    if (!(await hasStatusIndex(page))) return noStatusOnTheJumpList(page);
    const parts = await ledger(page);
    // PREMISE: the ledger has handled and open parts.
    expect(parts.some((p) => p.done)).toBe(true);
    expect(parts.some((p) => !p.done)).toBe(true);
    await toIndex(page);
    for (const [k, held] of Object.entries(heldBy(parts))) {
      const st = await statusOf(page, k);
      expect(st, `${k}: a row that holds plan parts has a status`).not.toBeNull();
      expect(st === 'done', `${k}: the row says ${st} while its parts say ${held.map((p) => p.id + (p.done ? ' ✓' : ' open')).join(', ')}`).toBe(held.every((p) => p.done));
      if (st !== 'done') expect(['next', 'now', 'later'], `${k} says how soon`).toContain(st);
    }
  });

  test('1. Venue reads the ledger’s place parts: Done when they are ✓, while its page still lists open steps', async ({ page }) => {
    if (!(await hasStatusIndex(page))) return noStatusOnTheJumpList(page);
    const venueParts = (await ledger(page)).filter((p) => rowOfPart(p.id) === 'venue');
    // PREMISE: the fixture's place and address are set (✓), and the page still
    // has the space and the booking open: the two rules disagree here.
    expect(venueParts.length).toBeGreaterThan(0);
    expect(venueParts.every((p) => p.done)).toBe(true);
    const kit = await openPage(page, PART_NAME.venue, 'venue');
    const { done, total } = await startToFinish(kit);
    expect(done).toBeLessThan(total);
    await toIndex(page);
    expect(await statusOf(page, 'venue')).toBe('done');
  });

  test('1. "Your plan · N of M handled" is the ribbon’s own count', async ({ page }) => {
    if (!(await hasStatusIndex(page))) return noStatusOnTheJumpList(page);
    const parts = await ledger(page);
    const done = parts.filter((p) => p.done).length;
    // PREMISE: there are parts to count.
    expect(parts.length).toBeGreaterThan(3);
    await toIndex(page);
    const want = done >= parts.length ? `All ${parts.length} handled` : `${done} of ${parts.length} handled`;
    expect(await handledLine(page)).toContain(want);
  });

  test('2. a row has a status exactly when the ledger counts a part under it; tools and places carry none', async ({ page }) => {
    if (!(await hasStatusIndex(page))) return noStatusOnTheJumpList(page);
    const held = heldBy(await ledger(page));
    await toIndex(page);
    // Space and Who sits where hold no ledger part: no word, rather than an untrue one.
    for (const k of ['space', 'seating']) expect(await statusOf(page, k), k).toBeNull();
    for (const k of TOOLS) {
      if (!(await page.locator(await rowSel(page, k)).count())) continue;
      expect(await statusOf(page, k), k).toBeNull();
    }
    for (const k of ['venue', 'guests', 'food', 'budget', 'vendors']) {
      if (!(await page.locator(await rowSel(page, k)).count())) continue;
      expect([k, (await statusOf(page, k)) !== null]).toEqual([k, !!held[k]]);
    }
  });

  test('3 and 4. Space names whole things and says What to bring once', async ({ page }) => {
    const kit = await openPage(page, 'Space, seats & helpers', 'space');
    const rows = await kit.locator('[data-part-rows="bring"] .nm').evaluateAll((els) => els.map((el) => (el.firstChild && el.firstChild.textContent) || ''));
    // PREMISE: the watch party's list is on the page.
    expect(rows.length).toBeGreaterThan(2);
    expect(rows).toEqual(expect.arrayContaining(['Rent folding chairs', 'Have the second screen']));
    for (const r of rows) expect(r, 'a supply name ends on a describing word').not.toMatch(/\b(folding|cocktail|second|extra)$/i);
    for (const r of rows) expect(r).not.toMatch(/^Have these /);
    await expect(kit.locator('[data-part-hero] .fig')).toHaveText(/^\d+ still to get$|^All covered$/);
    await expect(kit.locator('[data-part-hero] .lbl')).toHaveCount(0);
    await expect(kit.locator('[data-part-guide]')).toHaveCount(0);
    await expect(kit.getByText(/Still to get:/)).toHaveCount(0);
    await expect(kit.locator('h2.psh', { hasText: 'What to bring' })).toHaveCount(1);
  });

  test(`4. ${PART_NAME.vendors} says "No one hired yet" once`, async ({ page }) => {
    const kit = await openPage(page, PART_NAME.vendors, 'vendors');
    await expect(kit.locator('[data-part-hero] .fig')).toHaveText('No one hired yet');
    await expect(kit.locator('[data-part-hero] .lbl')).toHaveCount(0);
    await expect(kit.locator('[data-part-guide]')).toHaveCount(0);
    await expect(kit.getByText('No vendors on this event yet.')).toHaveCount(0);
  });

  test('6. Food says how many guests haven’t picked a meal, never "unanswered"', async ({ page }) => {
    const kit = await openPage(page, PART_NAME.food, 'food');
    const fold = kit.locator('[data-path-fold] button');
    if (await fold.count() && (await fold.first().getAttribute('aria-expanded')) === 'false') await fold.first().click();
    const diet = kit.locator('[data-step="diet"]').first();
    await expect(diet).toContainText('3 guests haven’t picked a meal');
    await expect(kit).not.toContainText(/unanswered/i);
  });

  test('5. the One-Event Pass sheet meets the sidebar: no strip of the pane shows at its edge', async ({ page }) => {
    const sidebar = (await page.locator('.stagewrap[data-shell="side"]').count()) > 0;
    await openJumpTo(page);
    // The sideways phone's rail is drawn but hidden; its rows are under Menu.
    const menuOpen = async () => ((await page.locator('#sheet-title').count()) && (await page.locator('#sheet-title').textContent()) === 'Menu');
    if (!(await passRow(page).filter({ visible: true }).count()) && !(await menuOpen())) {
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

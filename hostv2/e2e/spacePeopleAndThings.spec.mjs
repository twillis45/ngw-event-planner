// ─── SPACE, SEATS & HELPERS: PEOPLE AND THINGS (owner, 12/18/2026: "go with your recommendations", Option 2) ───────────────────
// The sheet leads with what the host is WAITING ON (a helper who has not confirmed, a borrowed item not back, the supplies still needed),
// one quiet key per row that does the job where it stands, then a quiet Set up (seating, supplies, add a helper, add something borrowed).
// Measured in a script, not by eye: rows and screens of scroll, taps, tap targets, smallest text, contrast, sideways scroll, and the theme
// (data-theme plus the body background's luminance). Set SPT_SHOTS=1 to write the PNGs and measurements.json to
// review-artifacts/space-people-things-build/. Made-up data, @example.com only, nothing is sent.
// UPDATED 12/28/2026 (owner approved: Gear, Helpers and About the place replace the one sheet). Helpers' rows are on Helpers, supplies and
// borrowed things on Gear, the place on Venue, the table count on Who sits where. Checks with NO NEW HOME are kept below as comments marked NO NEW HOME.
// Before this build (origin/neu-preview) the sheet was 21 rows and 3.06 screens at 390; the numbers asserted below are the ones in the report.
import { test, expect, settled } from './fixtures.mjs';
import { bootSpace, openGear, openAboutPlace, openHelpers, addHelper, stored, PLAN } from './spaceSheetFixture.mjs';
import fs from 'node:fs';
import path from 'node:path';

const job = (id, who, task) => ({ id, task, owner: who, done: false, week: 'Day of', leadDays: 0, category: 'event-day' });
// 2 helpers not confirmed, 1 helper already confirmed, 2 borrowed not back, 1 borrowed back; the supplies come from the Brunch playbook.
const FULL = () => PLAN({
  timeline: [job('t1', 'Jordan Example', 'Runs the welcome table'), job('t2', 'Rae Example', 'Brings the drinks and ice'), job('t3', 'Kim Example', 'Sets up the chairs')],
  helperConfirmed: { t3: true },
  borrowed: [
    { id: 'b1', what: '2 pop-up canopies', from: 'Aunt Dee Example', returned: false },
    { id: 'b2', what: 'Folding chairs', from: 'Marcus Example', returned: false },
    { id: 'b3', what: 'Coffee urn', from: 'Rose Example', returned: true },
  ],
});
// Exactly the mock's data: 2 helpers, 2 borrowed, nothing done yet (no Done row), so 5 open.
const FIVE = () => PLAN({
  timeline: [job('t1', 'Jordan Example', 'Runs the welcome table'), job('t2', 'Rae Example', 'Brings the drinks and ice')],
  borrowed: [{ id: 'b1', what: '2 pop-up canopies', from: 'Aunt Dee Example', returned: false }, { id: 'b2', what: 'Folding chairs', from: 'Marcus Example', returned: false }],
});
const EMPTY = () => PLAN({ timeline: [], borrowed: [] });
const SHOTS = process.env.SPT_SHOTS ? path.join(process.cwd(), 'review-artifacts', 'space-people-things-build') : null;
const lum = (rgb) => { const [r, g, b] = rgb.map((v) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };

// One pass over the real page: rows, scroll, tap targets, text, contrast, sideways scroll, theme.
const measure = (page, view) => view.evaluate((root) => {
  const main = root;
  const vis = (el) => el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden' && !el.closest('[inert]');
  const rgb = (c) => { const m = /rgba?\(([^)]+)\)/.exec(c); if (!m) return null; const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; };
  const L = (c) => { const f = [c.r, c.g, c.b].map((v) => { const x = v / 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * f[0] + 0.7152 * f[1] + 0.0722 * f[2]; };
  const bgOf = (el) => { let approx = false; for (let n = el; n; n = n.parentElement) { const s = getComputedStyle(n); if (s.backgroundImage !== 'none') approx = true; const c = rgb(s.backgroundColor); if (c && c.a > 0.95) return { c, approx }; } return { c: { r: 255, g: 255, b: 255, a: 1 }, approx: true }; };
  const own = (el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
  const texts = [...main.querySelectorAll('*')].filter((el) => vis(el) && own(el));
  let low = { ratio: 99, who: '', approx: false }; let small = { px: 99, who: '' };
  for (const el of texts) {
    const s = getComputedStyle(el); const px = parseFloat(s.fontSize); if (px < small.px) small = { px, who: el.textContent.trim().slice(0, 24) };
    const fg = rgb(s.color); const { c: bg, approx } = bgOf(el); if (!fg) continue;
    const a = L({ r: fg.r * fg.a + bg.r * (1 - fg.a), g: fg.g * fg.a + bg.g * (1 - fg.a), b: fg.b * fg.a + bg.b * (1 - fg.a) }); const b = L(bg);
    const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); if (ratio < low.ratio) low = { ratio: Math.round(ratio * 100) / 100, who: el.textContent.trim().slice(0, 24), approx };
  }
  const box = (el) => { const r = el.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height), top: Math.round(r.top) }; };
  const controls = [...main.querySelectorAll('button, a[href], input, select, textarea')].filter((el) => vis(el) && !el.closest('[data-sib-live], .sr-only'));
  const rows = [...main.querySelectorAll('.grp .row')].filter(vis);
  const scroller = (() => { for (let n = main; n; n = n.parentElement) { const s = getComputedStyle(n); if (/(auto|scroll)/.test(s.overflowY) && n.scrollHeight > n.clientHeight + 1) return n; } return main; })();
  return {
    rows: rows.length, rowsUnder52: rows.filter((r) => box(r).h < 52).length, controls: controls.length,
    controlsUnder44: controls.filter((c) => { const b = box(c); return b.h < 44 || b.w < 44; }).map((c) => (c.getAttribute('aria-label') || c.textContent || c.tagName).trim().slice(0, 30)),
    smallestTextPx: small.px, smallestTextWho: small.who, lowestContrast: low.ratio, lowestContrastWho: low.who, contrastApprox: low.approx,
    screens: Math.round((scroller.scrollHeight / innerHeight) * 100) / 100, scrollH: scroller.scrollHeight, viewportH: innerHeight,
    noSidewaysScroll: document.documentElement.scrollWidth <= innerWidth + 1 && main.scrollWidth <= main.clientWidth + 1,
    theme: document.documentElement.getAttribute('data-theme'), bodyBg: getComputedStyle(document.body).backgroundColor,
  };
});
const topOf = (loc) => loc.first().evaluate((el) => Math.round(el.getBoundingClientRect().top));
const hpRow = (view, name) => view.locator('[data-hp-person]').filter({ hasText: name });
const openSeats = async (page) => {
  const view = await openGear(page);
  await view.locator('[data-gear-tables] button').click();
  await page.locator('[data-table-count]').waitFor();
  await page.waitForTimeout(600);
};

const VPS = [['390', { width: 390, height: 844 }], ['820', { width: 820, height: 1180 }], ['1440', { width: 1440, height: 900 }]];
const out = {};

for (const [vpName, vp] of VPS) for (const theme of ['dark', 'light']) {
  test('measured at ' + vpName + ', ' + theme + ': rows, screens, taps, targets, text, contrast, no sideways scroll, theme proven', async ({ page }) => {
    test.setTimeout(120_000);
    await bootSpace(page, { vp, theme, plan: FULL() });
    const check = async (view, name) => {
      const m = await measure(page, view);
      await test.step(name + ': theme is proven by the attribute AND the body background', async () => {
        expect(m.theme).toBe(theme);
        const [r, g, b] = (/rgba?\(([^)]+)\)/.exec(m.bodyBg)[1].split(/[ ,]+/).map(Number));
        const l = lum([r, g, b]);
        if (theme === 'dark') expect(l, 'body bg ' + m.bodyBg).toBeLessThan(0.05); else expect(l, 'body bg ' + m.bodyBg).toBeGreaterThan(0.6);
        m.bodyBgLuminance = Math.round(l * 10000) / 10000;
      });
      await test.step(name + ': a phone is one column; 700 wide and up is two panes', async () => {
        const list = view.locator('[data-gear-pane="list"], [data-hp-pane="list"]');
        await expect(list).toHaveCount(vp.width >= 700 ? 1 : 0);
        if (vp.width >= 700) {
          const a = await list.boundingBox(); const b = await view.locator('[data-gear-pane="detail"], [data-hp-pane="detail"]').boundingBox();
          expect(a.x, 'the list is the left column').toBeLessThan(b.x);
        }
      });
      await test.step(name + ': every control is at least 44px, every row at least 52px, text at least 12px', async () => {
        expect(m.controlsUnder44, 'controls under 44px').toEqual([]);
        expect(m.rowsUnder52, 'rows under 52px').toBe(0);
        expect(m.smallestTextPx, 'smallest text ' + m.smallestTextWho).toBeGreaterThanOrEqual(12);
      });
      await test.step(name + ': contrast clears 4.5:1 and nothing scrolls sideways', async () => {
        expect(m.lowestContrast, 'lowest contrast: ' + m.lowestContrastWho).toBeGreaterThanOrEqual(4.5);
        expect(m.noSidewaysScroll).toBe(true);
      });
      await test.step(name + ': rows and screens of scroll are far under the old 21 rows and 3.06 screens at 390', async () => {
        if (vpName === '390') { expect(m.rows).toBeLessThanOrEqual(14); expect(m.screens).toBeLessThan(2); }
      });
      if (SHOTS) {
        fs.mkdirSync(SHOTS, { recursive: true });
        await page.screenshot({ path: path.join(SHOTS, 'spt-' + name + '-' + vpName + '-' + theme + '.png') });
      }
      out[name + '-' + vpName + '-' + theme] = m;
    };
    const helpers = await openHelpers(page);
    await test.step('the first screen holds the chasing: the helper who has not confirmed is on screen at 390', async () => {
      if (vpName !== '390') return;
      expect(await topOf(hpRow(helpers, 'Jordan Example'))).toBeLessThan(vp.height);
    });
    // NO NEW HOME: a confirm key and a "Mark returned" key on the first screen at 390 (each is now one tap in, on the person or the thing):
    //   for (const name of ['Mark that Jordan Example confirmed Runs the welcome table', 'Mark returned: 2 pop-up canopies']) expect(await keyTop(sheet, name)).toBeLessThan(vp.height);
    await check(helpers, 'helpers');
    await check(await openGear(page), 'gear');
    if (SHOTS && vpName === '1440' && theme === 'light') fs.writeFileSync(path.join(SHOTS, 'measurements.json'), JSON.stringify(out, null, 1));
  });
}

test('with the mock’s five open and nothing done, each job has its way in on the first screen of its page at 390', async ({ page }) => {
  await bootSpace(page, { vp: { width: 390, height: 844 }, plan: FIVE() });
  // NO NEW HOME: one "5 open" total (it is 2 on Helpers, 2 borrowed and the supplies on Gear), and all three jobs' keys on ONE first screen:
  //   await expect(sheet.locator('[data-space-hero]')).toContainText('5 open');
  const helpers = await openHelpers(page);
  await expect(helpers.locator('[data-hp-stat="waiting"]')).toContainText('2');
  for (const name of ['Jordan Example', 'Rae Example']) expect(await topOf(hpRow(helpers, name)), name + ' sits inside the first screen').toBeLessThan(844);
  const gear = await openGear(page);
  await expect(gear.locator('[data-gear-list="borrowed"] [data-gear]')).toHaveCount(2);
  await openSeats(page);
  expect(await topOf(page.getByRole('button', { name: 'One table more' })), 'One table more sits inside the first screen').toBeLessThan(844);
});

test('the count is the data: 2 helpers not confirmed, 2 borrowed not back, and the supplies, and the rows match', async ({ page }) => {
  await bootSpace(page, { plan: FULL() });
  const helpers = await openHelpers(page);
  await expect(helpers.locator('[data-hp-list="waiting"] [data-hp-person]')).toHaveCount(2);
  // the confirmed helper is not waiting
  await expect(helpers.locator('[data-hp-list="waiting"]')).not.toContainText('Kim Example');
  const gear = await openGear(page);
  const borrowed = gear.locator('[data-gear-list="borrowed"] [data-gear]');
  await expect(borrowed.filter({ hasText: 'Not back' })).toHaveCount(2);
  // the supplies count is the Still to get rows themselves
  const left = await gear.locator('[data-gear-list="toget"] [data-gear]').count();
  await expect(gear.locator('[data-gear-stat="toget"] b')).toHaveText(String(left));
});

test('Confirmed writes helperConfirmed through the one writer, and the person leaves Not confirmed', async ({ page }) => {
  await bootSpace(page, { plan: FULL() });
  const view = await openHelpers(page);
  // NO NEW HOME: confirming in ONE tap from the list (it is now the person, then the switch).
  await hpRow(view, 'Jordan Example').click();
  await view.page().locator('[data-hp-set="yes"]').click();
  await expect.poll(async () => (await stored(page)).helperConfirmed).toEqual({ t3: true, t1: true });
  // the host's word, said as before ("... confirmed — that one is spoken for"); it never claims the helper answered in the app
  await expect(page.locator('.toast').last()).toContainText('Jordan Example confirmed — that one is spoken for.');
  await expect(view.locator('[data-hp-list="waiting"] [data-hp-person]')).toHaveCount(1);
  await expect(view.locator('[data-hp-stat="waiting"]')).toContainText('1');
  await expect(view).not.toContainText(/answered in the app/i);
  // it is Confirmed, and it can be undone from there
  await expect(view.locator('[data-hp-list="confirmed"]')).toContainText('Jordan Example');
  await page.locator('[data-hp-set="no"]').click();
  await expect.poll(async () => (await stored(page)).helperConfirmed).toEqual({ t3: true });
  await expect(view.locator('[data-hp-list="waiting"] [data-hp-person]')).toHaveCount(2);
});

test('It’s back marks a borrowed item returned, and it reads Back', async ({ page }) => {
  await bootSpace(page, { plan: FULL() });
  const view = await openGear(page);
  // NO NEW HOME: "It’s back" in ONE tap from the list (it is now the thing, then the key).
  await view.locator('[data-gear="b:b1"]').click();
  await page.locator('[data-gear-key="back"]').click();
  await expect.poll(async () => ((await stored(page)).borrowed.find((b) => b.id === 'b1') || {}).returned).toBe(true);
  await expect(view.locator('[data-gear-list="borrowed"] [data-gear]').filter({ hasText: 'Not back' })).toHaveCount(1);
  await expect(page.locator('[data-gear-key="back"]')).toContainText('Not back after all');
  await page.locator('[data-gear-key="back"]').click();
  await expect.poll(async () => ((await stored(page)).borrowed.find((b) => b.id === 'b1') || {}).returned).toBe(false);
});

test('the seating stepper still works, one row from Gear, and persists', async ({ page }) => {
  await bootSpace(page, { plan: FULL() });
  await openSeats(page);
  const count = page.locator('[data-table-count]');
  const n0 = Number(await count.innerText());
  await page.getByRole('button', { name: 'One table more' }).click();
  await expect.poll(async () => (await stored(page)).tables).toBe(n0 + 1);
  await expect(count).toHaveText(String(n0 + 1));
});

test('Add a helper and Add something borrowed work, and the new rows land in their lists', async ({ page }) => {
  await bootSpace(page, { plan: EMPTY() });
  const helpers = await openHelpers(page);
  await addHelper(page, 'Aunt Rose', 'Runs the welcome table');
  await expect(helpers.locator('[data-hp-list="waiting"]')).toContainText('Aunt Rose');
  const gear = await openGear(page);
  await gear.locator('[data-borrowed-add]').click();
  const form = page.locator('[data-borrowed-form]');
  await form.getByLabel('What was borrowed').fill('Coffee urn');
  // From whom is the one picker (owner 12/28/2026): Aunt Rose is on its list now that she helps; a name not on it goes through its last option.
  await form.getByLabel('Borrowed from whom').selectOption({ label: 'Someone new…' });
  await form.getByLabel('Borrowed from: name').fill('Rose Example');
  await form.getByRole('button', { name: 'Add it' }).click();
  await expect(gear.locator('[data-gear-list="borrowed"]')).toContainText('Coffee urn');
  await expect(gear.locator('[data-gear-list="borrowed"]')).toContainText('from Rose Example');
});

test('empty states are honest: a plain statement when nothing waits, and no "all set" unless the data says so', async ({ page }) => {
  test.setTimeout(120_000);
  const W = { width: 1440, height: 900 };
  await bootSpace(page, { vp: W, plan: EMPTY() });
  const helpers = await openHelpers(page);
  await expect(helpers.locator('[data-hp-empty]')).toBeVisible();
  const view = await openGear(page);
  // nothing borrowed, the supplies still needed: the screen counts them and claims nothing else
  await expect(view.locator('[data-gear-list="borrowed"]')).toHaveCount(0);
  expect(await view.innerText()).not.toMatch(/all set|all done|everything/i);
  // the host covers every supply by their own count; now nothing is left to get, and the screen says exactly that
  const toget = view.locator('[data-gear-list="toget"] button[data-gear]');
  for (let i = 0; i < 20 && await toget.count(); i++) {
    await toget.first().click();
    const have = view.locator('[data-gear-detail] input[type="number"]');
    if (await have.count()) await have.fill('999');   // clamped to the need: the host covers it
    else await view.locator('[data-gear-key="have"]').click();
    await page.waitForTimeout(150);
  }
  await expect(toget).toHaveCount(0);
  await expect(view.locator('[data-gear-stat="toget"] b')).toHaveText('0');
  await expect(view).toContainText('Everything is covered.');
});

test('with helpers confirmed and things back, they are done, not waiting', async ({ page }) => {
  const plan = FULL(); plan.helperConfirmed = { t1: true, t2: true, t3: true }; plan.borrowed = plan.borrowed.map((b) => ({ ...b, returned: true }));
  await bootSpace(page, { vp: { width: 1440, height: 900 }, plan });
  const helpers = await openHelpers(page);
  await expect(helpers.locator('[data-hp-list="waiting"]')).toHaveCount(0);
  await expect(helpers.locator('[data-hp-list="confirmed"] [data-hp-person]')).toHaveCount(3);
  const gear = await openGear(page);
  const borrowed = gear.locator('[data-gear-list="borrowed"] [data-gear]');
  await expect(borrowed).toHaveCount(3);
  await expect(borrowed.filter({ hasText: 'Not back' })).toHaveCount(0);
});

test('the editors with no other home are still reachable under About the place', async ({ page }) => {
  await bootSpace(page, { plan: FULL() });
  const gear = await openGear(page);
  await expect(gear.locator('[data-indoor-outdoor]')).toHaveCount(0);       // the place is not on Gear
  const sheet = await openAboutPlace(page);
  await sheet.locator('[data-indoor-outdoor="outdoor"]').click();
  await expect.poll(async () => (await stored(page)).indoorOutdoor).toBe('outdoor');
  await sheet.locator('[data-space-destination]').click();
  await expect.poll(async () => (await stored(page)).isDestination).toBe(true);
  const row = sheet.locator('[data-place-row="parking"]');
  await row.locator('button.nsp-row').click();
  await row.getByLabel('Parking & access', { exact: true }).fill('The lot behind the church');
  await row.getByRole('button', { name: 'Save' }).click();
  await expect.poll(async () => (await stored(page)).parkingNotes).toBe('The lot behind the church');
});

test('what was removed is said once, on its home page, not here', async ({ page }) => {
  await bootSpace(page, { plan: FULL() });
  const gear = await openGear(page);
  const text = await gear.innerText();
  for (const gone of [/6 of 6 set/, /\d of \d set/, /Guest arrival/, /^Dates$/m, /Decor, cleanup/, /Your days/, /Venue \/ location/]) expect(text, String(gone)).not.toMatch(gone);
  const sheet = await openAboutPlace(page);
  expect(await sheet.innerText()).not.toMatch(/Guest arrival|Venue \/ location/);
});

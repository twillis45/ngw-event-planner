// ─── SPACE, SEATS & HELPERS: PEOPLE AND THINGS (owner, 12/18/2026: "go with your recommendations", Option 2) ───────────────────
// The sheet leads with what the host is WAITING ON (a helper who has not confirmed, a borrowed item not back, the supplies still needed),
// one quiet key per row that does the job where it stands, then a quiet Set up (seating, supplies, add a helper, add something borrowed).
// Measured in a script, not by eye: rows and screens of scroll, taps, tap targets, smallest text, contrast, sideways scroll, and the theme
// (data-theme plus the body background's luminance). Set SPT_SHOTS=1 to write the PNGs and measurements.json to
// review-artifacts/space-people-things-build/. Made-up data, @example.com only, nothing is sent.
// Before this build (origin/neu-preview) the sheet was 21 rows and 3.06 screens at 390; the numbers asserted below are the ones in the report.
import { test, expect, settled } from './fixtures.mjs';
import { bootSpace, openSpaceSheet, stored, PLAN } from './spaceSheetFixture.mjs';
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
const measure = (page, sheet) => sheet.evaluate((root) => {
  const main = root.querySelector('.sheet-body') || root;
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
  const controls = [...main.querySelectorAll('button, a[href], input, select, textarea')].filter(vis);
  const rows = [...main.querySelectorAll('.nsp-row')].filter(vis);
  const scroller = (() => { for (let n = main; n; n = n.parentElement) { const s = getComputedStyle(n); if (/(auto|scroll)/.test(s.overflowY) && n.scrollHeight > n.clientHeight + 1) return n; } return main; })();
  return {
    rows: rows.length, rowsUnder52: rows.filter((r) => box(r).h < 52).length, controls: controls.length,
    controlsUnder44: controls.filter((c) => { const b = box(c); return b.h < 44 || b.w < 44; }).map((c) => (c.getAttribute('aria-label') || c.textContent || c.tagName).trim().slice(0, 30)),
    smallestTextPx: small.px, smallestTextWho: small.who, lowestContrast: low.ratio, lowestContrastWho: low.who, contrastApprox: low.approx,
    screens: Math.round((scroller.scrollHeight / innerHeight) * 100) / 100, scrollH: scroller.scrollHeight, viewportH: innerHeight,
    noSidewaysScroll: document.documentElement.scrollWidth <= innerWidth + 1 && root.scrollWidth <= root.clientWidth + 1 && main.scrollWidth <= main.clientWidth + 1,
    theme: document.documentElement.getAttribute('data-theme'), bodyBg: getComputedStyle(document.body).backgroundColor,
  };
});
const keyTop = (sheet, label) => sheet.getByRole('button', { name: label }).first().evaluate((el) => Math.round(el.getBoundingClientRect().top));

const VPS = [['390', { width: 390, height: 844 }], ['820', { width: 820, height: 1180 }], ['1440', { width: 1440, height: 900 }]];
const out = {};

for (const [vpName, vp] of VPS) for (const theme of ['dark', 'light']) {
  test('measured at ' + vpName + ', ' + theme + ': rows, screens, taps, targets, text, contrast, no sideways scroll, theme proven', async ({ page }) => {
    test.setTimeout(90_000);
    await bootSpace(page, { vp, theme, plan: FULL() });
    const sheet = await openSpaceSheet(page);
    const m = await measure(page, sheet);
    await test.step('theme is proven by the attribute AND the body background', async () => {
      expect(m.theme).toBe(theme);
      const [r, g, b] = (/rgba?\(([^)]+)\)/.exec(m.bodyBg)[1].split(/[ ,]+/).map(Number));
      const l = lum([r, g, b]);
      if (theme === 'dark') expect(l, 'body bg ' + m.bodyBg).toBeLessThan(0.05); else expect(l, 'body bg ' + m.bodyBg).toBeGreaterThan(0.6);
      m.bodyBgLuminance = Math.round(l * 10000) / 10000;
    });
    await test.step('a phone is one column; 700 wide and up is two (a media query, not script)', async () => {
      const cols = await sheet.locator('[data-space-cols]').evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(' ').length);
      expect(cols).toBe(vp.width >= 700 ? 2 : 1);
      if (vp.width >= 700) {
        const a = await sheet.locator('[data-space-waiting]').boundingBox(); const b = await sheet.locator('[data-space-setup]').boundingBox();
        expect(a.x, 'Waiting on is the left column').toBeLessThan(b.x);
      }
    });
    await test.step('the first screen holds the chasing: a confirm key and a back key are on screen at 390', async () => {
      if (vpName !== '390') return;
      for (const name of ['Mark that Jordan Example confirmed Runs the welcome table', 'Mark returned: 2 pop-up canopies']) {
        const top = await keyTop(sheet, name);
        expect(top, name + ' sits inside the first screen').toBeLessThan(vp.height);
      }
    });
    await test.step('every control is at least 44px, every row at least 52px, text at least 12px', async () => {
      expect(m.controlsUnder44, 'controls under 44px').toEqual([]);
      expect(m.rowsUnder52, 'rows under 52px').toBe(0);
      expect(m.smallestTextPx, 'smallest text ' + m.smallestTextWho).toBeGreaterThanOrEqual(12);
    });
    await test.step('contrast clears 4.5:1 and nothing scrolls sideways', async () => {
      expect(m.lowestContrast, 'lowest contrast: ' + m.lowestContrastWho).toBeGreaterThanOrEqual(4.5);
      expect(m.noSidewaysScroll).toBe(true);
    });
    await test.step('rows and screens of scroll are far under the old 21 rows and 3.06 screens at 390', async () => {
      if (vpName === '390') { expect(m.rows).toBeLessThanOrEqual(14); expect(m.screens).toBeLessThan(2); }
    });
    if (SHOTS) {
      fs.mkdirSync(SHOTS, { recursive: true });
      await page.screenshot({ path: path.join(SHOTS, 'spt-' + vpName + '-' + theme + '.png') });
      if (vpName === '390') {
        await sheet.evaluate((root) => { const s = (root.querySelector('.sheet-body') || root); s.style.maxHeight = 'none'; });
        await page.screenshot({ path: path.join(SHOTS, 'spt-' + vpName + '-full-' + theme + '.png'), fullPage: true });
      }
    }
    out[vpName + '-' + theme] = m;
    if (SHOTS && vpName === '1440' && theme === 'light') fs.writeFileSync(path.join(SHOTS, 'measurements.json'), JSON.stringify(out, null, 1));
  });
}

test('with the mock’s five open and nothing done, all three jobs have their key on the first screen at 390', async ({ page }) => {
  await bootSpace(page, { vp: { width: 390, height: 844 }, plan: FIVE() });
  const sheet = await openSpaceSheet(page);
  await expect(sheet.locator('[data-space-hero]')).toContainText('5 open');
  const tops = {};
  for (const name of ['Mark that Jordan Example confirmed Runs the welcome table', 'Mark returned: 2 pop-up canopies', 'One more table']) tops[name] = await keyTop(sheet, name);
  for (const [n, t] of Object.entries(tops)) expect(t, n + ' sits inside the first screen').toBeLessThan(844);
  const m = await measure(page, sheet);
  out['five-390'] = { ...m, tops };
  if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: path.join(SHOTS, 'spt-five-390-dark.png') }); fs.writeFileSync(path.join(SHOTS, 'measurements-five.json'), JSON.stringify(out['five-390'], null, 1)); }
});

test('the count is the data: 5 open is 2 helpers + 2 borrowed + 1 supplies row, and the rows match', async ({ page }) => {
  await bootSpace(page, { plan: FULL() });
  const sheet = await openSpaceSheet(page);
  await expect(sheet.locator('[data-space-hero]')).toContainText('5 open');
  await expect(sheet.locator('[data-wait-row="helper"]')).toHaveCount(2);
  await expect(sheet.locator('[data-wait-row="borrowed"]')).toHaveCount(2);
  await expect(sheet.locator('[data-wait-row="supplies"]')).toHaveCount(1);
  // the supplies row counts the What to bring rows that are not covered, read from the list itself
  await sheet.locator('[data-supplies-toggle]').click().catch(() => {});
  const left = await sheet.locator('[data-space-bring] .fstat').evaluateAll((els) => els.filter((e) => !/covered|brings/.test(e.getAttribute('aria-label') || '')).length);
  await expect(sheet.locator('[data-wait-row="supplies"] .nsp-name')).toHaveText(left + (left === 1 ? ' supply still needed' : ' supplies still needed'));
  // the confirmed helper and the returned item are not waiting, and the neutral "Not back" word is on the borrowed rows
  await expect(sheet.locator('[data-space-waiting]')).not.toContainText('Kim Example');
  await expect(sheet.locator('[data-wait-row="borrowed"] .nsp-state[data-state="neutral"]').first()).toHaveText('Not back');
});

test('They confirmed writes helperConfirmed through the one writer, in one tap, and the row leaves Waiting on', async ({ page }) => {
  await bootSpace(page, { plan: FULL() });
  const sheet = await openSpaceSheet(page);
  await sheet.getByRole('button', { name: 'Mark that Jordan Example confirmed Runs the welcome table' }).click();   // ONE tap
  await expect.poll(async () => (await stored(page)).helperConfirmed).toEqual({ t3: true, t1: true });
  await expect(sheet.locator('[data-wait-row="helper"]')).toHaveCount(1);
  await expect(sheet.locator('[data-space-hero]')).toContainText('4 open');
  // the host's word, said as before ("... confirmed — that one is spoken for"); it never claims the helper answered in the app
  await expect(page.locator('.toast').last()).toContainText('Jordan Example confirmed — that one is spoken for.');
  await expect(sheet.locator('[data-space-waiting]')).not.toContainText(/in the app|answered/i);
  // it is Done, and it can be undone from there
  await sheet.locator('[data-wait-done]').click();
  await sheet.getByRole('button', { name: 'Reopen: Jordan Example has not confirmed' }).click();
  await expect.poll(async () => (await stored(page)).helperConfirmed).toEqual({ t3: true });
  await expect(sheet.locator('[data-wait-row="helper"]')).toHaveCount(2);
});

test('It’s back marks a borrowed item returned in one tap, and it leaves Waiting on', async ({ page }) => {
  await bootSpace(page, { plan: FULL() });
  const sheet = await openSpaceSheet(page);
  await sheet.getByRole('button', { name: 'Mark returned: 2 pop-up canopies' }).click();   // ONE tap
  await expect.poll(async () => ((await stored(page)).borrowed.find((b) => b.id === 'b1') || {}).returned).toBe(true);
  await expect(sheet.locator('[data-wait-row="borrowed"]')).toHaveCount(1);
  await expect(sheet.locator('[data-space-hero]')).toContainText('4 open');
  await sheet.locator('[data-wait-done]').click();
  await sheet.getByRole('button', { name: 'Mark not returned: 2 pop-up canopies' }).click();
  await expect.poll(async () => ((await stored(page)).borrowed.find((b) => b.id === 'b1') || {}).returned).toBe(false);
});

test('the seating stepper still works from the Set up area, in one tap, and persists', async ({ page }) => {
  await bootSpace(page, { plan: FULL() });
  const sheet = await openSpaceSheet(page);
  const n0 = Number(((await sheet.locator('[data-seat-result]').innerText()).match(/· (\d+) tables?$/) || [])[1]);
  await sheet.getByRole('button', { name: 'One more table' }).click();
  await expect.poll(async () => (await stored(page)).tables).toBe(n0 + 1);
  await expect(sheet.locator('[data-seat-result]')).toContainText('· ' + (n0 + 1) + ' tables');
});

test('Add a helper and Add something borrowed work from Set up and the new rows land in Waiting on', async ({ page }) => {
  await bootSpace(page, { plan: EMPTY() });
  const sheet = await openSpaceSheet(page);
  await sheet.locator('[data-helper-add]').click();
  await sheet.getByLabel('Helper name').fill('Aunt Rose');
  await sheet.getByLabel('What this helper is covering').fill('Runs the welcome table');
  await sheet.getByRole('button', { name: 'Add this helper' }).click();
  await expect(sheet.locator('[data-wait-row="helper"]')).toContainText('Aunt Rose');
  await sheet.locator('[data-borrowed-add]').click();
  await sheet.getByLabel('What was borrowed').fill('Coffee urn');
  // From whom is the one picker (owner 12/28/2026): Aunt Rose is on its list now that she helps; a name not on it goes through its last option.
  await sheet.getByLabel('Borrowed from whom').selectOption({ label: 'Someone not on the list…' });
  await sheet.getByLabel('Borrowed from whom').fill('Rose Example');
  await sheet.getByRole('button', { name: 'Add it' }).click();
  await expect(sheet.locator('[data-wait-row="borrowed"]')).toContainText('Coffee urn');
  await expect(sheet.locator('[data-wait-row="borrowed"]')).toContainText('from Rose Example');
});

test('empty states are honest: a plain statement when nothing waits, and no "all set" unless the data says so', async ({ page }) => {
  test.setTimeout(120_000);
  const W = { width: 1440, height: 900 };
  await bootSpace(page, { vp: W, plan: EMPTY() });
  let sheet = await openSpaceSheet(page);
  // no helpers, nothing borrowed, the supplies still needed: the hero counts that one row and claims nothing else
  await expect(sheet.locator('[data-space-hero]')).toContainText('1 open');
  expect(await sheet.locator('[data-space-hero]').innerText()).not.toMatch(/all set|all done|everything/i);
  // the host covers every supply by their own count; now nothing is tracked as waiting, and the sheet says exactly that
  for (let i = 0; i < 20 && await sheet.locator('[data-wait-row="supplies"]').count(); i++) {
    const next = sheet.locator('[data-space-bring] .fstat[aria-label*="still need"]').first();
    await next.click();
    await next.locator('xpath=..').locator('input[type="number"]').first().fill('999');   // clamped to the need: the host covers it
    await page.waitForTimeout(150);
  }
  await expect(sheet.locator('[data-wait-row="supplies"]')).toHaveCount(0);
  await expect(sheet.locator('[data-space-hero]')).toContainText('Nothing waiting');
  await expect(sheet.locator('[data-waiting-empty]')).toContainText('Nothing is waiting on you');
});

test('with helpers confirmed and things back, they are Done, not waiting', async ({ page }) => {
  const plan = FULL(); plan.helperConfirmed = { t1: true, t2: true, t3: true }; plan.borrowed = plan.borrowed.map((b) => ({ ...b, returned: true }));
  await bootSpace(page, { vp: { width: 1440, height: 900 }, plan });
  const sheet = await openSpaceSheet(page);
  await expect(sheet.locator('[data-wait-row="helper"]')).toHaveCount(0);
  await expect(sheet.locator('[data-wait-row="borrowed"]')).toHaveCount(0);
  await expect(sheet.locator('[data-wait-done]')).toContainText('3 confirmed · 3 back');
});

test('the editors with no other home are still reachable under About the place', async ({ page }) => {
  await bootSpace(page, { plan: FULL() });
  const sheet = await openSpaceSheet(page);
  await expect(sheet.locator('[data-indoor-outdoor="outdoor"]')).toHaveCount(0);       // shut until needed: one door, not four rows
  await sheet.locator('[data-about-toggle]').click();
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
  const sheet = await openSpaceSheet(page);
  const text = await sheet.innerText();
  for (const gone of [/6 of 6 set/, /\d of \d set/, /Guest arrival/, /^Dates$/m, /Decor, cleanup/, /Your days/, /Venue \/ location/]) expect(text, String(gone)).not.toMatch(gone);
  await sheet.locator('[data-about-toggle]').click();
  expect(await sheet.innerText()).not.toMatch(/Guest arrival|Venue \/ location/);
});

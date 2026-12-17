// ─── THE SWIPE ROWS, MEASURED AND LOOKED AT (owner 12/17/2026, slice 2) ───
// Under a reply filter the list is rows. Measured in a script, not by eye: no sideways scroll, every row and every swipe action at least 44px each
// way, text contrast at least 4.5:1 against what it sits on, and the theme really applied (data-theme and the page background, since emulateMedia alone
// did not switch it). Screenshots go to review-artifacts/guests-swipe-rows/ at 390, 1194 and 1440, dark and light: the filtered rows, and a row swiped open.
// Made-up plan; nothing is sent.
import path from 'node:path';
import { test, expect, settled, dateIn, openSectionByName, sheetSettled } from './fixtures.mjs';

const OUT = path.join(process.cwd(), 'review-artifacts', 'guests-swipe-rows');
const NAMES = ['Jordan Hale', 'Dee Park', 'Ana Ruiz', 'Rob Wu', 'Sam Ortiz', 'Lena Cho', 'Kim Nash', 'Priya Shah', 'Marcus Bell', 'Tess Moon', 'Omar Haddad', 'Ivy Reed', 'Noah Lund', 'Zoe Tan', 'Leo Cruz', 'Mia Fox', 'Eli Gray', 'Ruth Katz', 'Hank Ross', 'Nora Stone', 'Gus Webb', 'Ada Yang', 'Finn Zhu', 'Jade Diaz', 'Cole Pike'];
const RS = ['Yes', 'Yes', 'Yes', 'Yes', 'Yes', 'Yes', 'Yes', 'Yes', 'Yes', 'Maybe', 'Maybe', 'Maybe', 'Pending', 'Pending', 'Pending', 'Pending', 'Pending', 'Pending', 'Pending', 'Pending', 'No', 'No', 'No', 'Pending', 'Pending'];
const EV = {
  id: 'e2e-swipe-look', name: 'New Year’s Eve Party', type: 'Party', createdAt: '2026-10-01', date: dateIn(14), startTime: '21:00', startTimeSource: 'host',
  venue: 'Home', venueKind: 'home', venueCity: 'Austin', venueState: 'TX', rsvpDeadline: dateIn(7), guestMode: 'list', guestEstimate: 25, guestCountSource: 'host',
  plusOnePolicy: 'plus_one_ok', kidsPolicy: 'adults_only', invitesSentAt: new Date(Date.now() - 5 * 86400000).toISOString(),
  guests: NAMES.map((name, i) => ({ id: 'g' + i, name, rsvp: RS[i], email: 'g' + i + '@example.com', phone: '555-01' + String(i).padStart(2, '0'), ...(i === 0 ? { plusOne: 'Pat Hale' } : {}) })),
  vendors: [], totalBudget: 600, budget: [], foodChoices: {}, timeline: [],
};

// WCAG contrast of a text color on the first opaque background above it.
const contrastOf = (page, sel) => page.evaluate((s) => {
  const parse = (c) => { const m = c.match(/rgba?\(([^)]+)\)/) || c.match(/color\(srgb ([^)]+)\)/); if (!m) return null; const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); const k = c.startsWith('color(') ? 255 : 1; return { r: p[0] * k, g: p[1] * k, b: p[2] * k, a: p[3] == null ? 1 : p[3] }; };
  const lum = ({ r, g, b }) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const el = document.querySelector(s); if (!el) return null;
  let bg = { r: 255, g: 255, b: 255, a: 0 }; const layers = [];
  for (let n = el; n; n = n.parentElement) { const c = parse(getComputedStyle(n).backgroundColor); if (c && c.a > 0) { layers.push(c); if (c.a >= 1) break; } }
  let base = layers.length && layers[layers.length - 1].a >= 1 ? layers.pop() : { r: 255, g: 255, b: 255, a: 1 };
  while (layers.length) { const t = layers.pop(); base = { r: t.r * t.a + base.r * (1 - t.a), g: t.g * t.a + base.g * (1 - t.a), b: t.b * t.a + base.b * (1 - t.a), a: 1 }; }
  const fg = parse(getComputedStyle(el).color); const a = lum(fg), b = lum(base);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}, sel);


const boot = async (page, w, h, theme) => {
  await page.setViewportSize({ width: w, height: h });
  await page.emulateMedia({ colorScheme: theme });
  await page.addInitScript(([e, th]) => {
    localStorage.setItem('ngw-theme', th);
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, [EV, theme]);
  await page.goto('?elegant=1&neu=1&theme=' + theme); await settled(page);
  const go = page.locator('[data-neu-calm-go]'); if (await go.count()) await go.first().click();
  await openSectionByName(page, 'Guests'); await sheetSettled(page);
  await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
};
const pageBg = (page) => page.evaluate(() => getComputedStyle(document.body).backgroundColor);

for (const theme of ['dark', 'light']) for (const [w, h] of [[390, 844], [1194, 834], [1440, 900]]) {
  test(`${w}, ${theme}: the swipe rows measured, and looked at`, async ({ page }) => {
    await boot(page, w, h, theme);
    const wide = w >= 1024;
    const bg = await pageBg(page);
    const shot = (n) => page.screenshot({ path: path.join(OUT, `${w}-${theme}-${n}.png`) });
    await page.locator((wide ? '[data-gp-pane="replies"] button' : '[data-reply-strip] button') + '[data-reply-key="pending"]').click();
    const LIST = wide ? '[data-gp-pane="replies"]' : '[data-neu-guests]';
    const rows = page.locator(LIST + ' .row.guest');
    await expect(rows).toHaveCount(10);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), 'no sideways scroll').toBe(true);
    const sizes = await rows.evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; }));
    for (const [rw, rh] of sizes) { expect(rw).toBeGreaterThanOrEqual(44); expect(rh, 'row is at least 44px tall').toBeGreaterThanOrEqual(44); }
    const R = LIST + ' .row.guest[data-guest="g12"]';
    const c = { name: await contrastOf(page, R + ' .nm > span'), reply: await contrastOf(page, R + ' .val') };
    expect(c.name, 'row name contrast').toBeGreaterThanOrEqual(4.5); expect(c.reply, 'row reply contrast').toBeGreaterThanOrEqual(4.5);
    await shot('rows');
    // Swipe it open on each side: the action keys are at least 44px tall and their words read at 4.5:1.
    const box = await page.locator(R).boundingBox();
    const sw = page.locator(LIST + ' .swipe:has([data-guest="g12"])');
    const dragTo = async (dx) => { const x = dx > 0 ? box.x + 24 : box.x + box.width - 24, y = box.y + box.height / 2; await page.mouse.move(x, y); await page.mouse.down(); for (let s = 1; s <= 10; s++) await page.mouse.move(x + (dx * s) / 10, y); await page.mouse.up(); };
    await dragTo(70);
    await expect(sw).toHaveAttribute('data-dir', 'right');
    await page.waitForTimeout(400);   // the slide settles
    const acts = { right: ['ok', 'maybe'], left: ['no', 'none', 'rm'] };
    const actSizes = {};
    for (const a of acts.right) { actSizes[a] = await sw.locator('.acts.right .a.' + a).evaluate((e) => { const r = e.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; }); c[a] = await contrastOf(page, LIST + ' .swipe:has([data-guest="g12"]) .acts.right .a.' + a); }
    for (const a of ['ok', 'maybe']) { expect(actSizes[a][0]).toBeGreaterThanOrEqual(44); expect(actSizes[a][1]).toBeGreaterThanOrEqual(44); expect(c[a], a + ' action contrast').toBeGreaterThanOrEqual(4.5); }
    // The row's edge clears the tray: nothing of an action key is under the row (the tray was 24px wider than the slide, "an't make it").
    const clear = async (side) => page.evaluate(([sel, sd]) => { const sw = document.querySelector(sel); const r = sw.querySelector('.row.guest').getBoundingClientRect(); const a = sw.querySelector('.acts.' + sd).getBoundingClientRect(); return sd === 'right' ? Math.round((r.left - a.right) * 10) / 10 : Math.round((a.left - r.right) * 10) / 10; }, [LIST + ' .swipe:has([data-guest="g12"])', side]);
    expect(await clear('right'), 'the row does not cover the right keys').toBeGreaterThanOrEqual(-1);
    await shot('open-right');
    await page.mouse.click(box.x + box.width - 30, box.y + box.height / 2);   // a tap on an open row closes it
    await expect(sw).not.toHaveAttribute('data-dir', /right|left/); await page.waitForTimeout(300);
    await dragTo(-70);
    await expect(sw).toHaveAttribute('data-dir', 'left');
    await page.waitForTimeout(400);
    for (const a of acts.left) { actSizes[a] = await sw.locator('.acts.left .a.' + a).evaluate((e) => { const r = e.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; }); c[a] = await contrastOf(page, LIST + ' .swipe:has([data-guest="g12"]) .acts.left .a.' + a); }
    for (const a of acts.left) { expect(actSizes[a][0]).toBeGreaterThanOrEqual(44); expect(actSizes[a][1]).toBeGreaterThanOrEqual(44); expect(c[a], a + ' action contrast').toBeGreaterThanOrEqual(4.5); }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), 'no sideways scroll with a row open').toBe(true);
    expect(await clear('left'), 'the row does not cover the left keys').toBeGreaterThanOrEqual(-1);
    await shot('open-left');
    test.info().annotations.push({ type: 'measured', description: JSON.stringify({ theme, bg, c, actSizes }) });
  });
}

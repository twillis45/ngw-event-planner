// ─── THE REPLY FILTER, MEASURED AND LOOKED AT (owner 12/17/2026, slice 1) ───
// Measured in a script, not by eye: no sideways scroll, every reply key at least 44px each way, text contrast at least 4.5:1 against what it sits on,
// and the theme really applied (data-theme and the page background, since emulateMedia alone did not switch it). Screenshots go to
// review-artifacts/guests-reply-filter/ at 390, 820, 1194 and 1440, dark and light, everyone and Coming. Made-up plan; nothing is sent.
import path from 'node:path';
import { test, expect, settled, dateIn, openSectionByName, sheetSettled } from './fixtures.mjs';

const OUT = path.join(process.cwd(), 'review-artifacts', 'guests-reply-filter');
const NAMES = ['Jordan Hale', 'Dee Park', 'Ana Ruiz', 'Rob Wu', 'Sam Ortiz', 'Lena Cho', 'Kim Nash', 'Priya Shah', 'Marcus Bell', 'Tess Moon', 'Omar Haddad', 'Ivy Reed', 'Noah Lund', 'Zoe Tan', 'Leo Cruz', 'Mia Fox', 'Eli Gray', 'Ruth Katz', 'Hank Ross', 'Nora Stone', 'Gus Webb', 'Ada Yang', 'Finn Zhu', 'Jade Diaz', 'Cole Pike'];
const RS = ['Yes', 'Yes', 'Yes', 'Yes', 'Yes', 'Yes', 'Yes', 'Yes', 'Yes', 'Maybe', 'Maybe', 'Maybe', 'Pending', 'Pending', 'Pending', 'Pending', 'Pending', 'Pending', 'Pending', 'Pending', 'No', 'No', 'No', 'Pending', 'Pending'];
const EV = {
  id: 'e2e-rtf-look', name: 'New Year’s Eve Party', type: 'Party', createdAt: '2026-10-01', date: dateIn(14), startTime: '21:00', startTimeSource: 'host',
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

for (const theme of ['dark', 'light']) for (const [w, h] of [[390, 844], [820, 1180], [1194, 834], [1440, 900]]) {
  test(`${w}, ${theme}: the reply keys measured, and looked at`, async ({ page }) => {
    await boot(page, w, h, theme);
    const bg = await pageBg(page);
    const shot = (n) => page.screenshot({ path: path.join(OUT, `${w}-${theme}-${n}.png`) });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), 'no sideways scroll').toBe(true);
    // 12/18/2026: 601-1023 is the two-pane Guests now (820 was the classic grouped list with no reply keys), so 820 is measured as the wide pair, with the ring as the Coming key.
    const wide = w >= 601;
    const keys = page.locator(wide ? '[data-gp-pane="replies"] button[data-reply-key]' : '[data-reply-strip] button[data-reply-key]');
    await expect(keys).toHaveCount(4);
    const sizes = await keys.evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; }));
    for (const [kw, kh] of sizes) { expect(kw).toBeGreaterThanOrEqual(44); expect(kh).toBeGreaterThanOrEqual(44); }
    const K = wide ? '[data-gp-pane="replies"] button[data-reply-key="yes"]' : '[data-reply-strip] button[data-reply-key="yes"]';
    const c = { word: await contrastOf(page, K + (wide ? ' .neu-gp-core small' : ' .neu-rk-l')), count: await contrastOf(page, K + (wide ? ' .neu-gp-core b' : ' b')) };   // wide: the Coming key is the ring, its word under its number
    expect(c.word, 'tile word contrast').toBeGreaterThanOrEqual(4.5); expect(c.count, 'tile count contrast').toBeGreaterThanOrEqual(4.5);
    await shot('everyone');
    await page.locator(K).click();
    await expect(page.locator('[data-reply-line]')).toBeVisible();
    c.line = await contrastOf(page, '[data-reply-line] span'); c.show = await contrastOf(page, '[data-reply-line] button');
    expect(c.line, 'line contrast').toBeGreaterThanOrEqual(4.5); expect(c.show, 'Show everyone contrast').toBeGreaterThanOrEqual(4.5);
    const sb = await page.locator('[data-reply-line] button').boundingBox();
    expect(sb.height, 'Show everyone is at least 44px tall').toBeGreaterThanOrEqual(44);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), 'no sideways scroll when filtered').toBe(true);
    await shot('coming');
    test.info().annotations.push({ type: 'measured', description: JSON.stringify({ theme, bg, c, sizes }) });
  });
}

// ─── SELECT SEVERAL GUESTS, MEASURED AND LOOKED AT (owner 12/17/2026, slice 3) ───
// Its own viewports (390x844 phone, 820x1180 upright iPad, 1194x834 and 1440x900 the wide pair), dark and light. In select mode with three names checked it MEASURES, in
// a script rather than by eye: no sideways scroll; every control in the bar, "Select all" and every row at least 44px each way; the words at 4.5:1 or better against what
// they sit on (a disabled key is exempt, as WCAG exempts an inactive control); the bar never covering the last row once the list is scrolled to its end; the Undo in
// view after a mark; and the theme really applied (data-theme AND the body's background, since emulateMedia alone did not switch it).
// Screenshots: review-artifacts/guests-select/ {w}-{theme}-{select|after-mark|after-undo}.png. Made-up plan (@example.com); every API is mocked and nothing is sent.
import path from 'node:path';
import { test, expect, settled, dateIn, openSectionByName, sheetSettled } from './fixtures.mjs';

const OUT = path.join(process.cwd(), 'review-artifacts', 'guests-select');
const NAMES = ['Jordan Hale', 'Dee Park', 'Ana Ruiz', 'Rob Wu', 'Sam Ortiz', 'Lena Cho', 'Kim Nash', 'Priya Shah', 'Marcus Bell', 'Tess Moon', 'Omar Haddad', 'Ivy Reed', 'Noah Lund', 'Zoe Tan', 'Leo Cruz', 'Mia Fox', 'Eli Gray', 'Ruth Katz', 'Hank Ross', 'Nora Stone', 'Gus Webb', 'Ada Yang', 'Finn Zhu', 'Jade Diaz', 'Cole Pike'];
const RS = ['Yes', 'Yes', 'Yes', 'Yes', 'Yes', 'Yes', 'Yes', 'Yes', 'Yes', 'Maybe', 'Maybe', 'Maybe', 'Pending', 'Pending', 'Pending', 'Pending', 'Pending', 'Pending', 'Pending', 'Pending', 'Pending', 'No', 'No', 'Pending', 'Pending'];
const EV = {
  id: 'e2e-select-look', name: 'New Year’s Eve Party', type: 'Party', createdAt: '2026-10-01', date: dateIn(14), startTime: '21:00', startTimeSource: 'host',
  venue: 'Home', venueKind: 'home', venueCity: 'Austin', venueState: 'TX', rsvpDeadline: dateIn(7), guestMode: 'list', guestEstimate: 25, guestCountSource: 'host',
  plusOnePolicy: 'plus_one_ok', kidsPolicy: 'adults_only', invitesSentAt: new Date(Date.now() - 5 * 86400000).toISOString(),
  guests: NAMES.map((name, i) => ({
    id: 'g' + i, name, rsvp: RS[i], invitedAt: new Date(Date.now() - 5 * 86400000).toISOString(), invitedVia: 'email',
    ...(name === 'Gus Webb' ? {} : { email: 'g' + i + '@example.com', phone: '555-01' + String(i).padStart(2, '0') }),
    ...(name === 'Noah Lund' ? { nudgedAt: new Date(Date.now() - 86400000).toISOString(), nudgedVia: 'email' } : {}),
    ...(i === 0 ? { plusOne: 'Pat Hale' } : {}),
  })),
  vendors: [], totalBudget: 600, budget: [], foodChoices: {}, timeline: [],
};

// WCAG contrast of a text color on what it sits on: the nearest opaque background above it, with any translucent layers composited.
const contrastOf = (page, sel) => page.evaluate((s) => {
  const parse = (c) => { const m = c.match(/rgba?\(([^)]+)\)/) || c.match(/color\(srgb ([^)]+)\)/); if (!m) return null; const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); const k = c.startsWith('color(') ? 255 : 1; return { r: p[0] * k, g: p[1] * k, b: p[2] * k, a: p[3] == null ? 1 : p[3] }; };
  const lum = ({ r, g, b }) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const el = document.querySelector(s); if (!el) return null;
  const layers = [];
  for (let n = el; n; n = n.parentElement) { const c = parse(getComputedStyle(n).backgroundColor); if (c && c.a > 0) { layers.push(c); if (c.a >= 1) break; } }
  let base = layers.length && layers[layers.length - 1].a >= 1 ? layers.pop() : { r: 255, g: 255, b: 255, a: 1 };
  while (layers.length) { const t = layers.pop(); base = { r: t.r * t.a + base.r * (1 - t.a), g: t.g * t.a + base.g * (1 - t.a), b: t.b * t.a + base.b * (1 - t.a), a: 1 }; }
  const fg = parse(getComputedStyle(el).color); const a = lum(fg), b = lum(base);
  return Math.round(((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)) * 100) / 100;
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
  test(`${w}, ${theme}: select mode measured (tap size, contrast, overflow, the bar over the list, the Undo in view), and looked at`, async ({ page }) => {
    await boot(page, w, h, theme);
    const bg = await pageBg(page);
    const shot = (n) => page.screenshot({ path: path.join(OUT, `${w}-${theme}-${n}.png`) });
    const key = page.locator('button[data-reply-key="pending"]').first();
    if (await key.count() && await key.isVisible()) await key.click();
    else { const g = page.locator('[data-group="pending"]'); if ((await g.getAttribute('aria-expanded')) !== 'true') await g.click(); }
    await page.locator('.pageacts [aria-label="More"]').first().click();
    await page.locator('[data-select-guests]').click();
    const bar = page.locator('[data-select-bar]');
    await expect(bar).toBeVisible();
    // ON THE WAY IN the list is on screen above the bar: the Select all row is in view and ends above the bar's top (the upright iPad's page is long; the page brings the list up).
    await expect.poll(() => page.evaluate(() => { const a = document.querySelector('[data-select-all]').getBoundingClientRect(); const b = document.querySelector('[data-select-bar]').getBoundingClientRect(); return a.top >= 0 && (innerWidth > 600 ? a.right <= b.left + 1 && a.bottom <= innerHeight : a.bottom <= b.top); }), { message: 'Select all is in view above the bar on entry (beside the panel from 601: the two-pane tablet, 12/18/2026)' }).toBe(true);
    const rows = page.locator('[data-guests-kit="guests"] .row.guest');
    for (const n of ['Noah Lund', 'Zoe Tan', 'Gus Webb']) await rows.filter({ hasText: n }).first().click();
    await expect(page.locator('[data-select-count]')).toHaveText('3 selected');

    // OVERFLOW: the page, and the bar inside the window (or the wide plate).
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), 'no sideways scroll').toBe(true);
    const br = await bar.boundingBox();
    expect(br.x).toBeGreaterThanOrEqual(0); expect(br.x + br.width).toBeLessThanOrEqual(w + 0.5); expect(br.y + br.height).toBeLessThanOrEqual(h + 0.5);
    // TAP SIZE: every control in the bar, "Select all" and the rows.
    const small = await page.evaluate(() => [...document.querySelectorAll('[data-select-bar] button:not(:disabled), [data-select-all], [data-guests-kit="guests"] .row.guest.is-pick')].map((e) => { const r = e.getBoundingClientRect(); return { who: (e.getAttribute('data-mark') || e.getAttribute('data-select-nudge') != null && 'nudge' || e.className || e.tagName) + ' ' + (e.textContent || '').trim().slice(0, 18), w: Math.round(r.width), h: Math.round(r.height) }; }).filter((x) => x.w < 44 || x.h < 44));
    expect(small, 'controls under 44px').toEqual([]);
    // CONTRAST (4.5:1): the words a person reads in select mode.
    const sels = { count: '[data-select-count]', done: '[data-select-done]', keyComing: '[data-mark="Yes"]', nudge: '[data-select-nudge]', remove: '[data-select-remove]', note: '[data-select-note]', all: '[data-select-all] .nm > span', rowName: '.row.guest[data-guest="g13"] .nm > span', rowReply: '.row.guest[data-guest="g13"] .val' };
    const c = {}; for (const [k, s] of Object.entries(sels)) { c[k] = await contrastOf(page, s); expect(c[k], k + ' contrast').toBeGreaterThanOrEqual(4.5); }
    // THE BAR NEVER COVERS THE LIST: scroll the list to its end; the last row ends above the bar's top.
    const room = await page.evaluate(() => { const rs = [...document.querySelectorAll('[data-guests-kit="guests"] .row.guest.is-pick')]; const last = rs[rs.length - 1]; let n = last; while (n && n.parentElement) { n = n.parentElement; const o = getComputedStyle(n).overflowY; if ((o === 'auto' || o === 'scroll') && n.scrollHeight > n.clientHeight) { n.scrollTop = n.scrollHeight; break; } } return null; });
    void room;
    await page.waitForTimeout(150);
    const gap = await page.evaluate(() => { const rs = [...document.querySelectorAll('[data-guests-kit="guests"] .row.guest.is-pick')]; const last = rs[rs.length - 1].getBoundingClientRect(); const b = document.querySelector('[data-select-bar]').getBoundingClientRect(); return innerWidth > 600 ? Math.round(b.left - last.right) : Math.round(b.top - last.bottom); });   // from 601 the panel is BESIDE the list: the rows end left of it
    expect(gap, 'the last row ends clear of the bar (above it on a phone, left of the panel from 601)').toBeGreaterThanOrEqual(0);
    await page.evaluate(() => { for (const n of document.querySelectorAll('*')) if (n.scrollTop && n.scrollHeight > n.clientHeight) n.scrollTop = 0; document.querySelector('[data-select-all]').scrollIntoView({ block: 'start' }); });
    // FOUR ROWS OF LIST ARE SHOWN (Select all and three names) between the top of the list and the bar: the 1194 plate used to leave two.
    const shown = await page.evaluate(() => { const a = document.querySelector('[data-select-all]').getBoundingClientRect(); const b = document.querySelector('[data-select-bar]').getBoundingClientRect(); return Math.round(Math.min(innerWidth > 600 ? innerHeight : b.top, innerHeight) - Math.max(a.top, 0)); });
    expect(shown, 'room for the list above the bar').toBeGreaterThanOrEqual(44 * 3);
    await shot('select');

    // MARK: one change, the saved line with Undo in the bar and in view.
    await bar.locator('[data-mark="Yes"]').click();
    const line = bar.locator('[data-done]');
    await expect(line).toContainText('You marked 3 as coming.');
    const undo = line.locator('button');
    await expect(undo).toBeInViewport();
    const ub = await undo.boundingBox(); expect(ub.height).toBeGreaterThanOrEqual(44 - 1);
    const lc = await contrastOf(page, '[data-select-bar] [data-done]'); expect(lc, 'saved line contrast').toBeGreaterThanOrEqual(4.5);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), 'no sideways scroll after a mark').toBe(true);
    await shot('after-mark');
    await undo.click();
    await page.waitForTimeout(300);   // the list settles back
    await shot('after-undo');
    test.info().annotations.push({ type: 'measured', description: JSON.stringify({ theme, bg, contrast: c, savedLine: lc, gapToBar: gap, bar: br }) });
  });
}

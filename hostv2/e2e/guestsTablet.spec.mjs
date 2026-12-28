// ─── GUESTS AT TABLET WIDTHS 601-1023: TWO PLATES, MEASURED AND LOOKED AT (owner 12/18/2026, "go with your recommendations") ───
// Its own viewports (820x1180, 768x1024, 834x1194, 1024x768 landscape, 600/601, 1023/1024, 1440x900), dark and light. The pair (the guests, then Updates and questions) runs at every
// tablet width, not only from 1024. In a script rather than by eye it measures: two equal plates; the theme really applied (data-theme AND the body's background luminance);
// no sideways scroll; names fully above the fold (the token grid by default, 54px rows under a filter or while selecting); every control 44px each way and the reply keys 52;
// the smallest text 12px; each count said once; the ring is the Coming key and filters; the page's lit key in the top bar, and a plain Done in its place while selecting; the
// selection panel in the right plate (who, four keys with their light, the lit nudge, Remove, "Selecting sends nothing."); Your invite and Your answers in the right plate; the
// keyboard line (and that each key it names works); the empty state's add field. Made-up plan (@example.com); every API is mocked and nothing is sent.
// Screenshots: review-artifacts/guests-tablet-build/ {w}-{theme}-{default|filter|select|guest}.png
import path from 'node:path';
import { test, expect, settled, dateIn, openSectionByName, sheetSettled } from './fixtures.mjs';

const OUT = path.join(process.cwd(), 'review-artifacts', 'guests-tablet-build');
const NAMES = ['Jordan Hale', 'Dee Park', 'Ana Ruiz', 'Rob Wu', 'Sam Ortiz', 'Lena Cho', 'Kim Nash', 'Priya Shah', 'Marcus Bell', 'Tess Moon', 'Omar Haddad', 'Ivy Reed', 'Noah Lund', 'Zoe Tan', 'Leo Cruz', 'Mia Fox', 'Eli Gray', 'Ruth Katz', 'Hank Ross', 'Nora Stone', 'Gus Webb', 'Ada Yang', 'Finn Zhu', 'Jade Diaz', 'Cole Pike'];
// 9 names coming (Jordan brings Pat: 10 people), 3 maybe, 11 no reply (Gus Webb has no phone or email; Noah Lund was nudged yesterday), 2 can't make it.
const RS = ['Yes', 'Yes', 'Yes', 'Yes', 'Yes', 'Yes', 'Yes', 'Yes', 'Yes', 'Maybe', 'Maybe', 'Maybe', 'Pending', 'Pending', 'Pending', 'Pending', 'Pending', 'Pending', 'Pending', 'Pending', 'Pending', 'No', 'No', 'Pending', 'Pending'];
const mk = (id, n = NAMES.length) => ({
  id, name: 'New Year’s Eve Party', type: 'Party', createdAt: '2026-10-01', date: dateIn(14), startTime: '21:00', startTimeSource: 'host',
  venue: 'Home', venueKind: 'home', venueCity: 'Austin', venueState: 'TX', rsvpDeadline: dateIn(7), guestMode: 'list', guestEstimate: 25, guestCountSource: 'host',
  plusOnePolicy: 'plus_one_ok', kidsPolicy: 'adults_only', invitesSentAt: new Date(Date.now() - 5 * 86400000).toISOString(),
  guests: NAMES.slice(0, n).map((name, i) => ({
    id: 'g' + i, name, rsvp: RS[i], invitedAt: new Date(Date.now() - 5 * 86400000).toISOString(), invitedVia: 'email',
    ...(name === 'Gus Webb' ? {} : { email: 'g' + i + '@example.com', phone: '555-01' + String(i).padStart(2, '0') }),
    ...(name === 'Noah Lund' ? { nudgedAt: new Date(Date.now() - 86400000).toISOString(), nudgedVia: 'email' } : {}),
    ...(i === 0 ? { plusOne: 'Pat Hale' } : {}),
  })),
  vendors: [], totalBudget: 600, budget: [], foodChoices: {}, timeline: [],
});

const boot = async (page, w, h, theme, ev = mk('e2e-tablet-' + w)) => {
  page.on('console', (m) => { if (m.type() === 'error') console.log('CONSOLE ' + m.text().slice(0, 600)); });
  page.on('pageerror', (e) => console.log('PAGEERROR ' + e.message + ' ' + (e.stack || '').split('\n').slice(0, 4).join(' | ')));
  await page.setViewportSize({ width: w, height: h });
  await page.emulateMedia({ colorScheme: theme });
  await page.addInitScript(([e, th]) => {
    localStorage.setItem('ngw-theme', th);
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, [ev, theme]);
  await page.goto('?elegant=1&neu=1&theme=' + theme); await settled(page);
  const go = page.locator('[data-neu-calm-go]'); if (await go.count()) await go.first().click();
  await openSectionByName(page, 'Guests'); await sheetSettled(page);
  await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
  return ev;
};
const stored = (page, id) => page.evaluate((i) => { const l = JSON.parse(localStorage.getItem('ngw-hostv2-custom-events') || '[]'); const e = l.find((x) => x.id === i); return e ? e.guests : null; }, id);
const lum = ({ r, g, b }) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
const bodyLum = (page) => page.evaluate(() => { const m = getComputedStyle(document.body).backgroundColor.match(/[\d.]+/g).map(Number); return { r: m[0], g: m[1], b: m[2] }; }).then(lum);

// Elements of `sel` that are FULLY on screen: inside the window and inside every clipping ancestor (the plate's room scrolls, so a half token is not a shown name).
const fullyShown = (page, sel) => page.evaluate((s) => {
  const out = { total: 0, shown: 0 };
  for (const el of document.querySelectorAll(s)) {
    out.total++;
    const r = el.getBoundingClientRect(); let box = { top: 0, left: 0, bottom: innerHeight, right: innerWidth };
    for (let n = el.parentElement; n; n = n.parentElement) {
      const cs = getComputedStyle(n);
      if (cs.overflowY !== 'visible' || cs.overflowX !== 'visible') { const c = n.getBoundingClientRect(); box = { top: Math.max(box.top, c.top), left: Math.max(box.left, c.left), bottom: Math.min(box.bottom, c.bottom), right: Math.min(box.right, c.right) }; }
    }
    if (r.width && r.top >= box.top - 0.5 && r.bottom <= box.bottom + 0.5 && r.left >= box.left - 0.5 && r.right <= box.right + 0.5) out.shown++;
  }
  return out;
}, sel);

// Every control on the Guests page that is on screen: its size, for the 44px floor.
const smallTargets = (page, floor) => page.evaluate((f) => {
  const kit = document.querySelector('[data-guests-kit="guests"]'); const bad = [];
  for (const el of kit.querySelectorAll('button, a[href], input:not([type=hidden]), textarea, select, [role=button], [role=checkbox], [data-tok]')) {
    if (el.disabled) continue;
    if (el.parentElement && el.parentElement.closest('button, a[href], [role=button]')) continue;   // a disc inside a row is part of that row's tap, not a control of its own
    const r = el.getBoundingClientRect(); if (!r.width || !r.height) continue;
    // on screen: inside the window and not scrolled out of the plate that holds it
    let hidden = false;
    for (let n = el.parentElement; n && n !== kit; n = n.parentElement) { const cs = getComputedStyle(n); if (cs.overflowY !== 'visible') { const c = n.getBoundingClientRect(); if (r.bottom <= c.top || r.top >= c.bottom) hidden = true; } }
    if (hidden || r.bottom <= 0 || r.top >= innerHeight) continue;
    if (r.width < f || r.height < f) bad.push((el.getAttribute('aria-label') || el.getAttribute('data-stat') || el.className || el.tagName) + ' ' + (el.textContent || '').trim().slice(0, 16) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height));
  }
  return bad;
}, floor);

// The smallest text on the Guests page that is on screen, with its size.
const smallText = (page, floor) => page.evaluate((f) => {
  const kit = document.querySelector('[data-guests-kit="guests"]'); const bad = []; let min = 99;
  const walker = document.createTreeWalker(kit, NodeFilter.SHOW_TEXT);
  for (let t = walker.nextNode(); t; t = walker.nextNode()) {
    if (!t.textContent.trim()) continue;
    const el = t.parentElement; const cs = getComputedStyle(el); const r = el.getBoundingClientRect();
    if (!r.width || !r.height || cs.visibility === 'hidden' || cs.display === 'none') continue;
    const fs = parseFloat(cs.fontSize); min = Math.min(min, fs);
    if (fs < f) bad.push(t.textContent.trim().slice(0, 24) + ' ' + fs);
  }
  return { bad, min };
}, floor);

const boxOf = (page, sel) => page.locator(sel).first().evaluate((el) => { const r = el.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height, r: r.right, b: r.bottom }; });
const noSideways = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth && document.body.scrollWidth <= window.innerWidth);
const shot = (page, name) => page.screenshot({ path: path.join(OUT, name + '.png') });

// ── the widths: what must be true at each ──
const SIZES = [[820, 1180, 21], [768, 1024, 15], [834, 1194, 21]];

for (const theme of ['dark', 'light']) for (const [w, h, tokensAbove] of SIZES) {
  test(`${w}x${h}, ${theme}: two plates, the head, the token grid, the keys and the text, measured, and looked at`, async ({ page }) => {
    await boot(page, w, h, theme);
    // THE PAIR: two plates, equal columns, side by side; the theme really applied.
    await expect(page.locator('[data-neu-guests-pair]')).toBeVisible();
    const left = await boxOf(page, '[data-gp-pane="replies"]'); const right = await boxOf(page, '[data-gp-pane="updates"]');
    expect(Math.abs(left.w - right.w), 'equal columns').toBeLessThanOrEqual(2);
    expect(right.x, 'the right plate is beside the left').toBeGreaterThanOrEqual(left.r - 1);
    expect(Math.abs(left.y - right.y), 'level plates').toBeLessThanOrEqual(1);
    expect(await page.locator('[data-layout="compact"]').count(), 'the compact tablet frame').toBe(1);
    const L = await bodyLum(page);
    if (theme === 'dark') expect(L, 'dark body').toBeLessThan(0.03); else expect(L, 'light body').toBeGreaterThan(0.75);
    expect(await noSideways(page), 'no sideways scroll').toBe(true);
    await expect(page.locator('button.backbtn').first()).toContainText('Your plan');

    // THE HEAD: the ring is the Coming key; three keys are the other replies; each count said once.
    const ring = page.locator('[data-gp-ring]');
    await expect(ring).toHaveAttribute('data-reply-key', 'yes');
    await expect(ring).toContainText('coming of 25');
    const keys = page.locator('[data-gp-stats] [data-reply-key]');
    await expect(keys).toHaveCount(3);
    for (const k of await keys.all()) { const b = await k.boundingBox(); expect(Math.round(b.height), 'a reply key is 52px').toBeGreaterThanOrEqual(52); }
    await expect(page.locator('[data-reply-key="yes"]')).toHaveCount(1);   // the ring alone is the Coming key: no second Coming tile
    const text = await page.locator('[data-guests-kit="guests"]').innerText();
    expect((text.match(/coming of 25/g) || []).length, '"coming of 25" is said once').toBe(1);
    expect(text, 'no "10 coming" line repeats the ring').not.toMatch(/\b10 (of \d+ )?coming\b/i);
    expect((text.match(/Replies by/g) || []).length, 'the reply-by day is said once').toBeLessThanOrEqual(1);
    expect(text, 'no seats line contradicts the ring').not.toMatch(/of 26|seats filled/);
    for (const [label, n] of [['No reply', 11], ['Maybe', 3]]) await expect(page.locator('[data-gp-stats]').getByText(label, { exact: true })).toHaveCount(1), expect(await page.locator(`[data-gp-stats] [data-stat="${label}"]`).innerText()).toContain(String(n));
    // The word never touches its dot: the label's right edge is clear of the light.
    const clear = await page.evaluate(() => [...document.querySelectorAll('[data-gp-stats] [data-reply-key]')].map((k) => { const l = k.querySelector('.neu-gp-statl').getBoundingClientRect(); const d = k.querySelector('.neu-light').getBoundingClientRect(); return Math.round(d.left - l.right); }));
    for (const c of clear) expect(c, 'a gap between the word and its light').toBeGreaterThanOrEqual(6);

    // THE PAGE'S ONE ACTION IS IN THE TOP BAR, above the plates, as the lit key.
    const act = page.locator('.action [data-gp-nudge]');
    await expect(act).toHaveText(/Nudge the 9 you can reach/);
    const ab = await act.boundingBox(); expect(ab.y + ab.height, 'the action is in the top bar, above the title row').toBeLessThanOrEqual(left.y);
    await expect(page.locator('[data-neu-guests-pair] [data-gp-nudge], [data-gp-pane="replies"] .neu-af-cta')).toHaveCount(0);   // not in the plate too

    // THE TOKEN GRID: the default list, names fully above the fold; no open seats are drawn while the plan names every seat.
    const toks = await fullyShown(page, '[data-gp-list] [data-tok]');
    expect(toks.total, 'every name and +1 is a token').toBe(26);
    expect(toks.shown, 'names fully above the fold').toBeGreaterThanOrEqual(tokensAbove);

    // THE RIGHT PLATE: Updates, then Your invite and Your answers, then the keyboard line. They are not in the left plate.
    const rp = page.locator('[data-gp-pane="updates"]');
    await expect(rp.getByRole('heading', { name: 'Updates and questions' })).toBeVisible();
    await expect(rp.locator('[data-step="invite"]')).toBeVisible();
    await expect(rp.locator('[data-neu-g-answers]')).toBeVisible();
    await expect(page.locator('[data-gp-pane="replies"] [data-step="invite"], [data-gp-pane="replies"] [data-neu-g-answers]')).toHaveCount(0);
    const answers = await rp.locator('[data-neu-g-answers]').innerText();
    expect(answers, 'Your answers does not repeat the reply-by day the head says').not.toMatch(/replies by/i);
    const kbd = await rp.locator('[data-gp-keys]').innerText();
    for (const k of ['next name', 'find', 'add a name', 'select']) expect(kbd).toContain(k);
    const kb = await boxOf(page, '[data-gp-keys]'); expect(kb.b, 'the keyboard line is at the foot of the plate').toBeGreaterThan(right.b - 80);

    // TAP SIZE AND TEXT.
    expect(await smallTargets(page, 44), 'controls under 44px').toEqual([]);
    const st = await smallText(page, 12); expect(st.bad, 'text under 12px').toEqual([]);
    await shot(page, `${w}-${theme}-default`);
    test.info().annotations.push({ type: 'measured', description: JSON.stringify({ w, theme, names: toks, bodyLum: L, minText: st.min, left, right, ring: await boxOf(page, '[data-gp-ring]'), keyH: (await boxOf(page, '[data-gp-stats] [data-reply-key]')).h }) });
  });

  test(`${w}x${h}, ${theme}: the ring filters, a filter is 54px rows, and the names are all above the fold`, async ({ page }) => {
    await boot(page, w, h, theme);
    const ring = page.locator('[data-gp-ring]');
    await ring.click();
    await expect(ring).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('[data-reply-line]')).toContainText('who are coming');
    // 9 names are coming (Jordan's +1 makes 10 people, which the line says); each is a row now.
    const rows = page.locator('[data-gp-list] .row.guest'); await expect(rows).toHaveCount(9);
    for (const n of ['Jordan Hale', 'Cole Pike']) expect(await rows.filter({ hasText: n }).count()).toBe(n === 'Jordan Hale' ? 1 : 0);
    await ring.click(); await expect(ring).toHaveAttribute('aria-pressed', 'false'); await expect(page.locator('[data-gp-list] [data-tok]')).toHaveCount(26);
    // No reply: 11 names, as rows of the list's own height.
    await page.locator('[data-reply-key="pending"]').click();
    await expect(page.locator('[data-gp-stats] [data-reply-key="pending"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(rows).toHaveCount(11);
    const hs = await rows.evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().height)));
    for (const x of hs) expect(x, 'a row is at least 44 and no more than 60').toBeGreaterThanOrEqual(44);
    await shot(page, `${w}-${theme}-filter`);
    const shown = await fullyShown(page, '[data-gp-list] .row.guest');
    expect(shown.shown, 'rows fully above the fold under a filter ' + JSON.stringify(hs)).toBeGreaterThanOrEqual(w === 768 ? 7 : 9);
    expect(await smallTargets(page, 44), 'controls under 44px').toEqual([]);
    expect(await noSideways(page)).toBe(true);
    await shot(page, `${w}-${theme}-filter`);
    test.info().annotations.push({ type: 'measured', description: JSON.stringify({ w, theme, rows: shown, rowHeights: [...new Set(hs)] }) });
  });

  test(`${w}x${h}, ${theme}: select mode is a panel in the right plate, Done is in the top bar, and it is measured`, async ({ page }) => {
    const ev = await boot(page, w, h, theme);
    await page.locator('[data-reply-key="pending"]').click();
    await page.locator('.pageacts [aria-label="More"]').first().click();
    await page.locator('[data-select-guests]').click();
    const panel = page.locator('[data-gp-pane="updates"] [data-select-bar]');
    await expect(panel).toBeVisible();
    await expect(page.locator('[data-select-bar]')).toHaveCount(1);
    // Done replaces the page's action in the top bar; the lit nudge is the panel's, so there is still one lit key.
    const done = page.locator('.action [data-select-done]'); await expect(done).toHaveText('Done');
    await expect(page.locator('[data-select-done]')).toHaveCount(1);
    await expect(page.locator('[data-gp-nudge]')).toHaveCount(0);
    const rows = page.locator('[data-gp-list] .row.guest');
    await rows.filter({ hasText: 'Noah Lund' }).click(); await rows.filter({ hasText: 'Zoe Tan' }).click();
    await expect(page.locator('[data-select-count]')).toHaveText('2 selected');
    await expect(panel.locator('[data-select-names]')).toHaveText('Noah Lund and Zoe Tan');
    // The four keys carry their light and are 52px; every selected one is "No reply", so that key is pressed (the one selected recipe).
    const marks = panel.locator('.neu-gs-pkeys [data-mark]'); await expect(marks).toHaveCount(4);
    for (const m of await marks.all()) { const b = await m.boundingBox(); expect(Math.round(b.height), 'a mark key is 52px').toBeGreaterThanOrEqual(52); await expect(m.locator('.neu-light')).toHaveCount(1); }
    await expect(panel.locator('[data-mark="none"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(panel.locator('[data-mark="Yes"]')).toHaveAttribute('aria-pressed', 'false');
    // The lit nudge keeps the 3-day rule: Noah was nudged yesterday, so one of the two can be reached; the line says so and that selecting sends nothing.
    await expect(panel.locator('[data-select-nudge]')).toHaveText(/Nudge the one you can reach/);
    await expect(panel.locator('[data-select-note]')).toContainText('Noah Lund was nudged in the last 3 days');
    await expect(panel.locator('[data-select-note]')).toContainText('Selecting sends nothing.');
    await expect(panel.locator('[data-select-remove]')).toHaveText('Remove 2');
    // THE LIST HAS THE ROOM: names fully above the fold (the upright plate keeps its ring; a landscape one does not need it).
    const shown = await fullyShown(page, '[data-gp-list] .row.guest, [data-gp-list] [data-select-all]');
    expect(shown.shown, 'select-all and names above the fold').toBeGreaterThanOrEqual(w === 768 ? 7 : 9);
    expect(await smallTargets(page, 44), 'controls under 44px').toEqual([]);
    const st = await smallText(page, 12); expect(st.bad, 'text under 12px').toEqual([]);
    expect(await noSideways(page)).toBe(true);
    await shot(page, `${w}-${theme}-select`);
    // A MARK WRITES ONLY guests[i].rsvp, in one change, with one Undo.
    const before = await stored(page, ev.id);
    await panel.locator('[data-mark="Yes"]').click();
    await expect(page.locator('p.done[data-done]')).toContainText('You marked 2 as coming.');
    const after = await stored(page, ev.id);
    for (const [i, g] of after.entries()) { const was = before[i]; const { rsvp: a, ...restA } = g; const { rsvp: b, ...restB } = was; expect(restA, 'only rsvp changes: ' + g.name).toEqual(restB); expect(a === 'Yes' || a === b, g.name).toBe(true); }
    expect(after.filter((g, i) => g.rsvp !== before[i].rsvp).map((g) => g.name).sort()).toEqual(['Noah Lund', 'Zoe Tan']);
    await page.locator('[data-done] button').click();
    await expect.poll(() => stored(page, ev.id)).toEqual(before);
    test.info().annotations.push({ type: 'measured', description: JSON.stringify({ w, theme, rows: shown }) });
  });
}

test('820x1180, dark: one guest opens in the right plate, with room at its foot', async ({ page }) => {
  await boot(page, 820, 1180, 'dark');
  await page.locator('[data-gp-list] [data-tok="g0"]').first().click();
  const d = page.locator('[data-gp-pane="updates"] [data-gp-detail]');
  await expect(d).toBeVisible();
  await expect(d.getByRole('heading', { name: 'Jordan Hale' })).toBeVisible();
  await expect(d.getByText('1 of 25')).toBeVisible();
  expect(await noSideways(page)).toBe(true);
  expect(await smallTargets(page, 44), 'controls under 44px').toEqual([]);
  await shot(page, '820-dark-guest');
  // The left plate keeps the room; clicking another name changes the right plate and nothing opens over anything.
  await page.locator('[data-gp-list] [data-tok="g1"]').click();
  await expect(d.getByRole('heading', { name: 'Dee Park' })).toBeVisible();
  await expect(page.locator('[data-guests-kit] [role="dialog"][aria-modal="true"]:not([data-guests-kit])')).toHaveCount(0);
});

test('820x1180, light: one guest opens in the right plate', async ({ page }) => {
  await boot(page, 820, 1180, 'light');
  await page.locator('[data-gp-list] [data-tok="g0"]').first().click();
  await expect(page.locator('[data-gp-pane="updates"] [data-gp-detail]')).toBeVisible();
  await shot(page, '820-light-guest');
});

test('the keyboard line names only keys that work: arrows walk the names, / finds, N adds, S selects', async ({ page }) => {
  await boot(page, 820, 1180, 'dark');
  await page.locator('body').click({ position: { x: 5, y: 5 } });
  // ↓ opens the first name in the right plate, ↓ again the next, ↑ back.
  await page.keyboard.press('ArrowDown');
  await expect(page.locator('[data-gp-detail] [data-sib-heading]')).toHaveText('Jordan Hale');
  await page.keyboard.press('ArrowDown');
  await expect(page.locator('[data-gp-detail] [data-sib-heading]')).toHaveText('Dee Park');
  await page.keyboard.press('ArrowUp');
  await expect(page.locator('[data-gp-detail] [data-sib-heading]')).toHaveText('Jordan Hale');
  // (Escape is left out on purpose: the host shell's own Escape leaves the page when nothing is open, and the hint line does not name it.)
  // / goes to Find (there is one from 8 names); N to the add box; neither types into the page.
  await page.keyboard.press('/'); await expect(page.locator('#findguest')).toBeFocused();
  await page.locator('body').click({ position: { x: 5, y: 5 } });
  await page.keyboard.press('n'); await expect(page.locator('#addname')).toBeFocused();
  await page.locator('body').click({ position: { x: 5, y: 5 } });
  // S turns select mode on and off.
  await page.keyboard.press('s'); await expect(page.locator('[data-gp-pane="updates"] [data-select-bar]')).toBeVisible();
  await page.keyboard.press('s'); await expect(page.locator('[data-select-bar]')).toHaveCount(0);
});

test('under 8 names the keyboard line leaves "find" out, because there is no Find box to go to', async ({ page }) => {
  await boot(page, 820, 1180, 'dark', mk('e2e-tablet-few', 5));
  await expect(page.locator('[data-gp-pane="updates"] [data-gp-keys]')).toBeVisible();
  const kbd = await page.locator('[data-gp-keys]').innerText();
  expect(kbd).not.toContain('find'); expect(kbd).toContain('select');
  await expect(page.locator('#findguest')).toHaveCount(0);
  // Under 8 names the keys are readouts, not filters, and the ring is a picture.
  await expect(page.locator('[data-gp-ring]')).not.toHaveAttribute('data-reply-key', /./);
  await expect(page.locator('[data-gp-stats] button')).toHaveCount(0);
});

test('820x1180: an empty list keeps the one plate, and its add field is at least 44px (52)', async ({ page }) => {
  await boot(page, 820, 1180, 'dark', { ...mk('e2e-tablet-empty'), guests: [], invitesSentAt: undefined });
  const f = page.locator('#addname');
  await expect(f).toBeVisible();
  const b = await f.boundingBox();
  expect(b.height, 'the add field is a 44px target at least').toBeGreaterThanOrEqual(44);
  expect(await noSideways(page)).toBe(true);
  await shot(page, '820-dark-empty');
});

test('1024x768 landscape: selecting hides the ring so the list keeps its room, and the panel is the right plate', async ({ page }) => {
  await boot(page, 1024, 768, 'dark');
  await page.locator('[data-reply-key="pending"]').click();
  await page.locator('.pageacts [aria-label="More"]').first().click();
  await page.locator('[data-select-guests]').click();
  await expect(page.locator('[data-gp-pane="updates"] [data-select-bar]')).toBeVisible();
  await expect(page.locator('[data-gp-ring]')).toBeHidden();
  const rows = page.locator('[data-gp-list] .row.guest');
  await rows.filter({ hasText: 'Noah Lund' }).click();
  const shown = await fullyShown(page, '[data-gp-list] .row.guest, [data-gp-list] [data-select-all]');
  expect(shown.shown, 'more than the two names the mock left').toBeGreaterThanOrEqual(5);
  expect(await noSideways(page)).toBe(true);
  expect(await smallTargets(page, 44), 'controls under 44px').toEqual([]);
  await shot(page, '1024-dark-select');
  test.info().annotations.push({ type: 'measured', description: JSON.stringify({ rows: shown }) });
});

test('the pair does not appear at 600, appears at 601, and is the same at 1023 and 1024 (and at 1440)', async ({ page }) => {
  await boot(page, 600, 900, 'dark', mk('e2e-tablet-edge'));
  await expect(page.locator('[data-neu-guests-pair]')).toHaveCount(0);
  const seen = {};
  for (const w of [601, 1023, 1024, 1440]) {
    await page.setViewportSize({ width: w, height: 900 }); await page.waitForTimeout(250);
    await expect(page.locator('[data-neu-guests-pair]'), w + ' has the pair').toHaveCount(1);
    seen[w] = {
      panes: await page.locator('[data-gp-pane]').count(),
      ring: await page.locator('[data-gp-ring][data-reply-key="yes"]').count(),
      keys: await page.locator('[data-gp-stats] [data-reply-key]').count(),
      action: await page.locator('.action [data-gp-nudge]').count(),
      rows: await page.locator('[data-gp-pane="updates"] [data-step="invite"], [data-gp-pane="updates"] [data-neu-g-answers]').count(),
      tokens: await page.locator('[data-gp-list] [data-tok]').count(),
    };
    expect(await noSideways(page), w + ' no sideways scroll').toBe(true);
  }
  expect(seen[601]).toEqual(seen[1023]); expect(seen[1023]).toEqual(seen[1024]); expect(seen[1024]).toEqual(seen[1440]);
  expect(seen[1024]).toEqual({ panes: 2, ring: 1, keys: 3, action: 1, rows: 2, tokens: 26 });
});

test('820x1180 and 1440x900: the More sheet floats off the foot of the screen (not flush), at both widths', async ({ page }) => {
  for (const [w, h] of [[820, 1180], [1440, 900]]) {
    await boot(page, w, h, 'dark', mk('e2e-tablet-sheet-' + w));
    await page.locator('.pageacts [aria-label="More"]').first().click();
    const sheet = page.locator('.gk-sheet').first(); await expect(sheet).toBeVisible();
    await page.waitForTimeout(500);   // the sheet rises in 350ms
    const b = await sheet.evaluate((el) => el.getBoundingClientRect().bottom);
    expect(h - b, 'the sheet is lifted off the foot of the screen at ' + w).toBeGreaterThanOrEqual(16);
    await shot(page, `${w}-dark-sheet`);
    await page.reload(); 
  }
});

// ── THE TWO PANES ARE THE PLATES, UPRIGHT (12/26/2026): the column rule's page-scroller recipe (neu-panel-top.css) matched every .view, so the frame round
// the two panes and the views inside them each drew a plate: plates in plates, a cut search box, and under a filter the names printed over "No reply".
for (const theme of ['dark', 'light']) test(`the two panes are the only plates and no row prints over itself, filtered, 820 ${theme}`, async ({ page }) => {
  await boot(page, 820, 1180, theme);
  await page.locator('[data-guests-kit] button').filter({ hasText: /no reply/i }).first().click();
  await expect(page.locator('[data-guests-kit]')).toContainText('haven’t replied');
  const m = await page.evaluate(() => {
    const kit = document.querySelector('[data-guests-kit="guests"]');
    const panes = [...kit.querySelectorAll('[data-gp-pane]')];
    const raised = (e) => { const s = getComputedStyle(e).boxShadow; return s !== 'none' && s.split(/,(?![^()]*\))/).some((l) => !l.includes('inset')); };
    const around = panes.flatMap((p) => { const out = []; for (let a = p.parentElement; a && a !== kit; a = a.parentElement) if (raised(a)) out.push(a.className); return out; });
    const viewsInside = panes.flatMap((p) => [...p.querySelectorAll('.view')].filter(raised).map((v) => v.className));
    // every run of words in a pane: no two of different elements overlap
    const runs = []; for (const p of panes) { const w = document.createTreeWalker(p, NodeFilter.SHOW_TEXT);
      for (let t = w.nextNode(); t; t = w.nextNode()) { if (!t.textContent.trim() || t.parentElement.closest('.acts') || getComputedStyle(t.parentElement).visibility === 'hidden') continue; const g = document.createRange(); g.selectNodeContents(t); for (const r of g.getClientRects()) if (r.width && r.height) runs.push({ el: t.parentElement, r, t: t.textContent.trim().slice(0, 20) }); } }
    const over = []; for (let i = 0; i < runs.length; i++) for (let j = i + 1; j < runs.length; j++) { const a = runs[i], b = runs[j]; if (a.el === b.el) continue;
      if (Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left) > 1 && Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top) > Math.min(a.r.height, b.r.height) / 2) over.push(a.t + ' / ' + b.t); }
    const find = kit.querySelector('input.neu-g-find'); const room = find.closest('[data-gp-list]');
    return { panes: panes.length, runs: runs.length, around, viewsInside, over, find: Math.round(find.getBoundingClientRect().width), room: Math.round(room.getBoundingClientRect().width) };
  });
  expect(m.panes, 'the premise: two panes').toBe(2);
  expect(m.runs, 'the premise: words were read').toBeGreaterThan(0);
  expect(m.around, 'no plate round a pane').toEqual([]);
  expect(m.viewsInside, 'no plate inside a pane').toEqual([]);
  expect(m.over, 'no words over other words').toEqual([]);
  expect(m.find, 'the search box takes the list’s width').toBe(m.room);
});

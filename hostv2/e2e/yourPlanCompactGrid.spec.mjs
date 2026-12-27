// ─── YOUR PLAN BESIDE THE SIDEBAR IS A COMPACT GRID (owner 12/26/2026: "Build the compact grid"; approved mock your-plan-1440/1180) ───
// Where the sidebar layout is up: six keys across from 1280 wide, four from 1024 to 1279; 8px between keys; a label may wrap to two
// balanced lines and is never cut; Settings is not a key (the sidebar has it); Pass sits in More, not on its own row. Measured here.
// The counts and the gap are read from neuTokens.json; the one census line below pins the owner's numbers. Made-up plan only (@example.com).
import fs from 'node:fs';
import { test, expect, settled, dateIn } from './fixtures.mjs';

const TOK = JSON.parse(fs.readFileSync(new URL('../src/neuTokens.json', import.meta.url), 'utf8'));
const SHOTS = new URL('../review-shots/plan-grid/', import.meta.url).pathname;
fs.mkdirSync(SHOTS, { recursive: true });
const g = (n, rsvp) => ({ id: 'g' + n, name: 'Guest Number' + n, rsvp, email: 'g' + n + '@example.com' });
const EV = { id: 'e2e-plan-grid', name: 'Todd’s Winter Cookout', type: 'Cookout', createdAt: '2026-10-01', date: dateIn(4), startTime: '15:00', startTimeSource: 'host',
  venue: 'Elm Court Hall', venueAddress: '42 Elm Ct, Springfield, VA 22150', guestMode: 'list', guestEstimate: 12, guestCountSource: 'host',
  guests: Array.from({ length: 12 }, (_, i) => g(i, i < 7 ? 'Yes' : 'Pending')), vendors: [{ id: 'v1', name: 'Sam Example Photo', category: 'Photographer', status: 'Booked', cost: 250, depositPaid: true, depositAmt: 100 }], timeline: [],
  budget: [{ id: 'food', category: 'Food', budgeted: 600, actual: 150 }] };
// the day before: keys carry their "why" line under the word, the tightest a key gets
const EVE = { ...EV, id: 'e2e-plan-grid-eve', date: dateIn(1) };

const SIZES = [{ w: 1440, h: 900 }, { w: 1280, h: 800 }, { w: 1180, h: 820 }, { w: 1024, h: 768 }];
const colsAt = (w) => Number(w >= 1280 ? TOK.size.planColsD : TOK.size.planColsIL);
const BOARD = '.board[data-shell-view="plan"]';

test('the owner’s column counts (12/26/2026)', () => {
  expect([TOK.size.planColsD, TOK.size.planColsIL, TOK.size.planColsSide, TOK.size.planColsPhone]).toEqual(['6', '4', '3', '4']);
});

const open = async (browser, ev, { w, h }, theme) => {
  const ctx = await browser.newContext({ viewport: { width: w, height: h } });
  const page = await ctx.newPage();
  await page.route('https://e2e-mock.invalid/**', (r) => r.fulfill({ status: 200, json: { ok: true } }));
  await page.addInitScript((e) => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, ev);
  await page.goto('./?neu=1&noanalytics=1&theme=' + theme); await settled(page);
  if (await page.locator('[data-neu-calm]').count()) { await page.keyboard.press('Escape'); await page.waitForTimeout(400); }
  await page.locator('[data-shell-place="plan"]').click();
  await expect(page.locator(BOARD + ' .yp-row').first()).toBeVisible({ timeout: 10_000 });
  await page.waitForTimeout(800);
  return { ctx, page };
};

const measure = (page) => page.evaluate((sel) => {
  const board = document.querySelector(sel);
  const keys = [...board.querySelectorAll('.yp-row')].filter((e) => e.getClientRects().length);
  const id = (e) => e.getAttribute('data-yp-section') || 'part:' + e.getAttribute('data-yp-part');
  const panels = [...board.querySelectorAll('.yp-panel')].filter((p) => p.getClientRects().length).map((p) => {
    const cs = getComputedStyle(p);
    return { group: p.closest('[data-yp-group]').getAttribute('aria-label'), cols: cs.gridTemplateColumns.split(' ').length, colGap: cs.columnGap, rowGap: cs.rowGap,
      ids: [...p.querySelectorAll('.yp-row')].map(id) };
  });
  const cut = [];
  for (const k of keys) {
    const kr = k.getBoundingClientRect();
    for (const t of k.querySelectorAll('.neu-yp-key, .neu-yp-why')) {
      if (!t.getClientRects().length) continue;
      const r = t.getBoundingClientRect();
      const lines = Math.round(r.height / parseFloat(getComputedStyle(t).lineHeight));
      if (t.scrollWidth > t.clientWidth + 1 || t.scrollHeight > t.clientHeight + 1 || lines > 2 || r.top < kr.top - 0.5 || r.bottom > kr.bottom + 0.5 || r.left < kr.left - 0.5 || r.right > kr.right + 0.5) cut.push({ id: id(k), text: t.textContent, lines, sw: t.scrollWidth, cw: t.clientWidth, h: r.height, keyH: kr.height });
    }
  }
  let scrolls = null;
  for (let n = board; n && n !== document.documentElement; n = n.parentElement) { if (/(auto|scroll)/.test(getComputedStyle(n).overflowY) && n.scrollHeight > n.clientHeight + 1) { scrolls = n.scrollHeight - n.clientHeight; break; } }
  if (document.scrollingElement.scrollHeight > innerHeight + 1) scrolls = document.scrollingElement.scrollHeight - innerHeight;
  return { panels, cut, scrolls, keys: keys.length, lowest: Math.round(Math.max(...keys.map((e) => e.getBoundingClientRect().bottom))),
    small: keys.map((e) => ({ id: id(e), w: e.getBoundingClientRect().width, h: e.getBoundingClientRect().height })).filter((k) => k.w < 43.99 || k.h < 43.99),
    whys: keys.filter((e) => e.querySelector('.neu-yp-why')).length, sideways: document.documentElement.scrollWidth > innerWidth };
}, BOARD);

for (const vp of SIZES) for (const theme of ['dark', 'light']) for (const [seed, ev] of [['plan', EV], ['eve', EVE]]) {
  test(`compact grid ${vp.w}x${vp.h} ${theme} ${seed}: ${colsAt(vp.w) || '?'} across, all above the fold, nothing cut`, async ({ browser }) => {
    const { ctx, page } = await open(browser, ev, vp, theme);
    await page.screenshot({ path: `${SHOTS}${vp.w}x${vp.h}-${theme}-${seed}.png` });
    const m = await measure(page);
    console.log('##grid', vp.w, theme, seed, JSON.stringify({ cols: m.panels.map((p) => p.cols), gap: m.panels[0].colGap, lowest: m.lowest, scrolls: m.scrolls, keys: m.keys, whys: m.whys, cut: m.cut }));
    if (seed === 'eve') expect(m.whys, 'the eve seed puts a why line on a key').toBeGreaterThan(0);
    for (const p of m.panels) {
      expect(p.cols, p.group + ' columns').toBe(colsAt(vp.w));
      expect([p.colGap, p.rowGap], p.group + ' gap between keys').toEqual([TOK.space.gapTight + 'px', TOK.space.gapTight + 'px']);
    }
    const ids = m.panels.flatMap((p) => p.ids);
    expect(ids, 'Settings is in the sidebar, not a key').not.toContain('settings');
    expect(m.panels.find((p) => p.ids.includes('pass'))?.group, 'Pass sits in More').toBe('More');
    expect(m.cut, 'no label is cut').toEqual([]);
    expect(m.small, 'every key is at least 44px each way').toEqual([]);
    expect(m.lowest, 'every key is above the fold').toBeLessThanOrEqual(vp.h);
    // Nothing under the keys makes the page scroll: claimed from 1280 (both seeds) and at 1180 in the approved picture's state. NOT claimed: the
    // day-before seed below 1280 (its "then the rest of your list" row sits under the keys) and 1024x768 (the key hint); measured 12/27/2026.
    if (vp.w >= 1280 || (vp.w >= 1180 && seed === 'plan')) expect(m.scrolls, 'nothing scrolls under the keys').toBeNull();
    expect(m.sideways).toBe(false);
    // Settings is reachable from the sidebar
    const set = page.locator('.srail [data-settings-key]');
    await expect(set).toBeInViewport();
    await set.click();
    await expect(page.locator('#sheet-title')).toHaveText('You & settings');
    await ctx.close();
  });
}

// A WORD HAS ROOM BESIDE IT (review of 64c2b44e2, 12/27/2026: "Who's going" ran edge to edge and selected "Messages" sat against the blue rim).
// The least distance from any line of any key's words to that key's side, at rest and selected, is at least space.keyInX. A trip carries the
// longest words ("Who's going"), 1280 is where "Messages" is tightest.
const TRIP = { ...EVE, id: 'e2e-plan-grid-trip', name: 'Todd’s Beach Trip', type: 'Couples Trip', endDate: dateIn(3) };
const sideGaps = (page, only) => page.evaluate(([sel, want]) => [...document.querySelectorAll(sel + ' .yp-row')].filter((k) => k.getClientRects().length).map((k) => {
  const id = k.getAttribute('data-yp-section') || 'part:' + k.getAttribute('data-yp-part');
  if (want && id !== want) return null;
  const kr = k.getBoundingClientRect(); let gap = Infinity, text = '';
  for (const t of k.querySelectorAll('.neu-yp-key, .neu-yp-why')) {
    if (!t.getClientRects().length) continue;
    const range = document.createRange(); range.selectNodeContents(t);
    for (const r of range.getClientRects()) { const g = Math.min(r.left - kr.left, kr.right - r.right); if (g < gap) { gap = g; text = t.textContent; } }
  }
  return { id, text, gap: Math.round(gap * 10) / 10 };
}).filter(Boolean), [BOARD, only || null]);

for (const vp of [{ w: 1024, h: 768 }, { w: 1280, h: 800 }, { w: 1366, h: 768 }, { w: 1440, h: 900 }]) for (const [seed, ev] of [['cookout', EV], ['cookout eve', EVE], ['trip eve', TRIP]]) {
  test(`key words have side room ${vp.w} ${seed}, at rest and selected`, async ({ browser }) => {
    test.setTimeout(120_000);
    const { ctx, page } = await open(browser, ev, vp, 'light');
    const rest = await sideGaps(page);
    expect(rest.length).toBeGreaterThan(15);
    const tight = rest.filter((k) => k.gap < TOK.space.keyInX).map((k) => ({ ...k, state: 'rest' }));
    let selected = 0;
    for (const { id } of rest) {
      const key = page.locator(BOARD + (id.startsWith('part:') ? ` .yp-row[data-yp-part="${id.slice(5)}"]` : ` .yp-row[data-yp-section="${id}"]`)).first();
      // the open key is already the selected one, and a second tap would open its page
      if (await key.getAttribute('data-yp-open') === null) await key.click();
      await page.waitForTimeout(150);
      if (await key.getAttribute('data-yp-open') === null) continue;   // a key that opens something instead of being selected
      selected++;
      const [s] = await sideGaps(page, id);
      if (s.gap < TOK.space.keyInX) tight.push({ ...s, state: 'selected' });
    }
    console.log('##sidegap', vp.w, seed, JSON.stringify({ least: Math.min(...rest.map((k) => k.gap)), selected, of: rest.length, tight }));
    expect(selected, 'most keys can be selected, so the selected state was really read').toBeGreaterThan(15);
    expect(tight, 'words closer to the side of their key than space.keyInX').toEqual([]);
    await ctx.close();
  });
}

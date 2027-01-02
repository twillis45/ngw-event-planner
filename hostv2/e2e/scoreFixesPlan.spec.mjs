// ─── THE SCORER'S FOUR (a) FAILURES ON THE PLAN TILES, EACH A SPEC (12/15/2026; docs/audits/2026-12-15_SCORE_FIXES_PLAN.md) ───────
// The independent score of the plan tiles failed the bless on four things the specs had passed over. This spec measures each in a real browser:
//   F1  every legend phrase is true of a REAL tile: "green = done" is a green dot on a RAISED tile; only the selected tile is carved (owner 12/15 10:27).
//   F2  the tile grid has equal tile widths in every group, and the More/Fewer tile is ONE normal tile at the end (it was 350x350 on a phone,
//       the grid computed `350px 0 0 0`: repeat(auto-fit) collapses the empty tracks of a group that has fewer than four tiles).
//   F3  the Calendar's "+N" is not cut to a bare "+" at 390 and 360 (the marks row must fit three marks and "+99").
// Red-proof: F1 restore "pressed in" in STATUS.done.note; F2 restore auto-fit in neu-a2.css; F3 narrow the marks row. Each is watched failing.
import fs from 'node:fs';
import { test, expect, openSectionByName, openShellMenu } from './fixtures.mjs';
import { settled, dateIn } from './fixtures.mjs';
import { bootDay } from './theDayParityFixture.mjs';
import { STATUS } from '../src/statusLegend.js';

const g = (n, rsvp) => ({ id: 'g' + n, name: 'Guest Number' + n, rsvp, email: 'g' + n + '@example.com' });
const BRUNCH = { id: 'e2e-score-fixes-brunch', name: 'Winter Brunch', type: 'Brunch', createdAt: '2026-10-01', date: dateIn(20), startTime: '11:00', startTimeSource: 'host',
  venue: 'Elm Court Hall', venueAddress: '42 Elm Ct, Springfield, VA 22150', guestMode: 'list', guestEstimate: 12, guestCountSource: 'host',
  guests: Array.from({ length: 12 }, (_, i) => g(i, i < 7 ? 'Yes' : 'Pending')), vendors: [], timeline: [],
  budget: [{ id: 'food', category: 'Food', budgeted: 600, actual: 150 }] };
const TRIP = { id: 'e2e-score-fixes-trip', name: 'Anniversary in Cancún', type: 'Couples Trip', date: dateIn(90), endDate: dateIn(95),
  createdAt: new Date(Date.now() - 30 * 864e5).toISOString(), venueCity: 'Cancún', venueState: '', venueCountry: 'MX',
  guestMode: 'count', guestEstimate: 2, guestCountSource: 'host', guests: [], vendors: [], budget: [], timeline: [] };

const boot = async (browser, ev, vp, theme) => {
  const ctx = await browser.newContext({ viewport: vp, hasTouch: vp.width < 1024 });
  const page = await ctx.newPage();
  await page.route('https://e2e-mock.invalid/**', (r) => r.fulfill({ status: 200, json: { ok: true } }));
  await page.addInitScript((e) => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, ev);
  await page.goto('./?neu=1&noanalytics=1' + (theme ? '&theme=' + theme : '')); await settled(page);
  if (await page.locator('[data-neu-calm]').count()) { await page.keyboard.press('Escape'); await page.waitForTimeout(400); }
  // wide: the rail's place; an upright iPad: the same place behind the menu button (owner 12/26/2026); a phone: the dock's tab
  await openShellMenu(page);
  const place = page.locator('[data-shell-place="plan"]:visible, [data-shell-tab="plan"]:visible').first();
  await place.click();
  await expect(page.locator(TILE).first()).toBeVisible({ timeout: 15_000 });
  await page.waitForTimeout(600);
  return { ctx, page };
};

const TILE = '.board[data-shell-view="plan"] [data-yp-group]:not([aria-label="The One-Event Pass"]) .yp-row';
const VP = (w, h) => ({ width: w, height: h });

// ─── F1: THE LEGEND TELLS THE TRUTH ABOUT A REAL TILE ─────────────────────────────────────────────────────────────────────────
// A phrase in the legend is a claim about how a tile looks. Each claim below is checked against the computed look of a real tile.
const insetFirst = (shadow) => { let d = 0, cut = shadow.length; for (let i = 0; i < shadow.length; i++) { const c = shadow[i]; if (c === '(') d++; else if (c === ')') d--; else if (c === ',' && d === 0) { cut = i; break; } } return /\binset\b/.test(shadow.slice(0, cut)); };
for (const [name, ev] of [['Brunch', BRUNCH], ['Couples Trip', TRIP]]) for (const vp of [VP(1440, 900), VP(390, 844)]) for (const theme of ['dark', 'light']) {
  test(`F1 the legend's words are true of a real tile: ${name}, ${vp.width}x${vp.height}, ${theme}`, async ({ browser }, ti) => {
    test.skip(ti.project.name !== 'desktop');
    const { ctx, page } = await boot(browser, ev, vp, theme);
    // red-proof hook: REDPROOF_F1=1 puts the old false phrase back in the page, and this test must fail on it
    if (process.env.REDPROOF_F1) await page.evaluate(() => { const e = document.querySelector('[data-yp-legend]'); e.textContent = e.textContent.replace('Done', 'Done, pressed in'); });
    const sub = (await page.locator('[data-yp-legend]').textContent()).replace(/\s+/g, ' ');
    // the key is the STATUS words (its dots carry the colors, thePlanLegendHasDots.spec.mjs); the done entry is the one that starts with STATUS done's word
    const entries = sub.trim().split(' · ').map((s) => ({ words: s.trim() }));
    const done = entries.find((e) => e.words.startsWith(STATUS.done.word));
    expect(done, 'the key has a Done entry: ' + sub).toBeTruthy();
    expect(entries.map((e) => e.words[0]), 'the legend names every status').toEqual([STATUS.next, STATUS.needs, STATUS.open, STATUS.done].map((x) => x.word[0]));

    const facts = await page.evaluate((tile) => {
      const probe = document.createElement('i'); document.body.appendChild(probe);
      const tok = (n) => { probe.style.backgroundColor = 'var(' + n + ')'; return getComputedStyle(probe).backgroundColor; };
      const out = { doneToken: tok('--neu-status-done'), tiles: [] };
      probe.remove();
      const cv = document.createElement('canvas'); cv.width = cv.height = 1; const cx = cv.getContext('2d', { willReadFrequently: true });
      out.rgb = {}; const norm = (c) => { cx.clearRect(0, 0, 1, 1); cx.fillStyle = '#000'; cx.fillStyle = c; cx.fillRect(0, 0, 1, 1); out.rgb[c] = [...cx.getImageData(0, 0, 1, 1).data].slice(0, 3); };
      norm(out.doneToken);
      for (const t of document.querySelectorAll(tile)) {
        const cs = getComputedStyle(t), dot = getComputedStyle(t, '::after');
        out.tiles.push({ id: t.getAttribute('data-yp-section') || t.getAttribute('data-yp-part') || (t.hasAttribute('data-yp-more') ? 'more' : '?'), done: !!t.querySelector('.yp-st.is-done'), selected: t.hasAttribute('data-yp-sel'),
          shadow: cs.boxShadow, dotBg: dot.backgroundColor, dotW: parseFloat(dot.width) || 0 }); norm(dot.backgroundColor);
      }
      return out;
    }, TILE);
    const sel = facts.tiles.filter((t) => t.selected), doneTiles = facts.tiles.filter((t) => t.done && !t.selected);
    expect(sel.length, 'exactly one tile is selected').toBe(1);
    expect(insetFirst(sel[0].shadow), 'the selected tile is carved (first shadow layer inset): ' + sel[0].shadow).toBe(true);
    if (name === 'Brunch') expect(doneTiles.length, 'the seeded plan has a done tile to measure').toBeGreaterThan(0);

    // claim: "pressed in" / "carved" / "sunk" about done  =>  the done tile must be inset. "raised" => it must not be.
    const claimsPressed = /pressed|carved|sunk|inset/i.test(done.words), claimsRaised = /raised/i.test(done.words);
    for (const t of doneTiles) {
      const inset = insetFirst(t.shadow);
      if (claimsPressed) expect(inset, 'the legend says done is "' + done.words + '" but the ' + t.id + ' done tile is ' + (inset ? 'carved' : 'RAISED') + ': ' + t.shadow).toBe(true);
      if (claimsRaised) expect(inset, 'the legend says raised but ' + t.id + ' is carved').toBe(false);
      // whatever the words, the truth the owner ruled (10:27): a done tile is raised like the rest, with a green dot, and only the selected tile is carved
      expect(inset, t.id + ' (done) is raised, not carved: ' + t.shadow).toBe(false);
      // the dot is the status token lightened a little for its glow (--neu-done, neu-states.css): green by hue and within 40/255 of the token on every channel
      const d = facts.rgb[t.dotBg], k = facts.rgb[facts.doneToken];
      expect(d[1] - Math.max(d[0], d[2]), t.id + ': "green" is a green dot ' + t.dotBg).toBeGreaterThan(30);
      for (let c = 0; c < 3; c++) expect(Math.abs(d[c] - k[c]), t.id + ': the dot is the status token (' + facts.doneToken + '), not another green: ' + t.dotBg).toBeLessThanOrEqual(40);
      expect(t.dotW, t.id + ': the dot is a mark, not a bar').toBeGreaterThan(3);
    }
    // the legend's "green" must not describe anything else: no other tile wears the done token
    for (const t of facts.tiles.filter((x) => !x.done)) { const d = facts.rgb[t.dotBg]; expect(d[1] - Math.max(d[0], d[2]), t.id + ' is not done and not green: ' + t.dotBg).toBeLessThanOrEqual(30); }
    await ctx.close();
  });
}

// ─── F2: ONE TILE SIZE IN EVERY GROUP, MORE IS ONE TEXT LINK UNDER THEM (owner 1/2/2027, the Pass mockup; it was a tile) ───────
const F2 = [[VP(390, 844), BRUNCH], [VP(360, 740), BRUNCH], [VP(820, 1180), BRUNCH], [VP(1180, 820), BRUNCH], [VP(390, 844), TRIP]];
for (const [vp, ev] of F2) for (const theme of ['dark', 'light']) {
  test(`F2 the tile grid: equal tiles, More is one text link under them: ${ev.type}, ${vp.width}x${vp.height}, ${theme}`, async ({ browser }, ti) => {
    test.skip(ti.project.name !== 'desktop');
    const { ctx, page } = await boot(browser, ev, vp, theme);
    const read = () => page.evaluate((tile) => {
      const tiles = [...document.querySelectorAll(tile)].filter((t) => t.getClientRects().length).map((t) => { const r = t.getBoundingClientRect(); return { id: t.hasAttribute('data-yp-more') ? 'more' : (t.getAttribute('data-yp-section') || t.getAttribute('data-yp-part')), w: r.width, h: r.height, l: r.left, r: r.right, t: r.top, label: (t.querySelector('.neu-yp-key') || {}).textContent };  });
      const panels = [...new Set([...document.querySelectorAll(tile)].map((t) => t.parentElement))].filter((p) => p.getClientRects().length).map((p) => { const pr = p.getBoundingClientRect(); return { cols: getComputedStyle(p).gridTemplateColumns.split(' ').map(parseFloat), l: pr.left, r: pr.right, sw: p.scrollWidth, cw: p.clientWidth }; });
      return { tiles, panels, doc: document.documentElement.scrollWidth, vw: innerWidth };
    }, TILE);
    const check = async (when) => {
      const f = await read();
      expect(f.tiles.length, when + ': tiles').toBeGreaterThan(5);
      const w0 = f.tiles[0].w;
      for (const t of f.tiles) expect(Math.abs(t.w - w0), when + ': ' + t.id + ' is ' + t.w + 'px wide, the first tile is ' + w0 + 'px').toBeLessThanOrEqual(1);
      for (const p of f.panels) { for (const c of p.cols) expect(c, when + ': no collapsed or empty grid column: ' + p.cols.join(' ')).toBeGreaterThan(20); expect(p.sw, when + ': a panel does not overflow').toBeLessThanOrEqual(p.cw + 1); }
      for (const t of f.tiles) { expect(t.l, t.id + ' inside the screen').toBeGreaterThanOrEqual(-0.5); expect(t.r, t.id + ' inside the screen').toBeLessThanOrEqual(f.vw + 0.5); }
      expect(f.doc, when + ': the page does not scroll sideways').toBeLessThanOrEqual(f.vw);
      expect(f.tiles.some((t) => t.id === 'more'), when + ': More is not a tile').toBe(false);
      const more = page.locator('[data-yp-more]');
      if (await more.count()) {
        await expect(more, when + ': one More link').toHaveCount(1);
        const b = await more.boundingBox();
        expect(Math.min(b.width, b.height), when + ': the link holds the tap floor').toBeGreaterThanOrEqual(44);
        expect(b.y, when + ': the link is under every tile').toBeGreaterThanOrEqual(Math.max(...f.tiles.map((t) => t.t + t.h)) - 0.5);
      }
      return f;
    };
    const f = await check('closed');
    const narrow = vp.width < 1100;
    // owner ruling: where everything fits there is no More tile; narrow, More then Fewer, at the end
    if (narrow) {
      await expect(page.locator('[data-yp-more]'), 'a narrow screen ends in a More link').toHaveText('More');
      await page.locator('[data-yp-more]').click(); await page.waitForTimeout(400);
      const o = await check('open');
      await expect(page.locator('[data-yp-more]'), 'open, the link says Fewer').toHaveText('Fewer');
      expect(o.tiles.length, 'More opened more tiles').toBeGreaterThan(f.tiles.length);
    } else await expect(page.locator('[data-yp-more]'), 'a wide screen shows every door, no More').toHaveCount(0);
    await ctx.close();
  });
}

// ─── F3: THE CALENDAR'S "+N" IS NOT CLIPPED ──────────────────────────────────────────────────────────────────────────────────────
// The widest marks row: three late rings and "+99" (Dec 11), "+9" (Dec 12), "+1" (Dec 13). Today 12/15, the event 12/16.
const DAYS = { '2026-12-11': -5, '2026-12-12': -4, '2026-12-13': -3 };
const stepsOn = (day, n, p) => Array.from({ length: n }, (_, i) => ({ id: p + i, week: 'This month', task: 'Step ' + p + i, done: false, leadDays: DAYS[day] }));
const CAL = { id: 'e2e-score-fixes-cal', name: 'Cal plan', type: 'Cookout', honoree: 'Todd', createdAt: '2026-11-20', date: '2026-12-16', startTime: '15:00', startTimeSource: 'host',
  venue: 'The back yard', venueAddress: '12 Oak Ln, Springfield, VA 22150', guestMode: 'count', guestCount: 30, guestEstimate: 30, guestCountSource: 'host', guests: [], vendors: [], budget: [],
  timeline: [...stepsOn('2026-12-11', 102, 'a'), ...stepsOn('2026-12-12', 12, 'b'), ...stepsOn('2026-12-13', 4, 'c')] };
for (const theme of ['light', 'dark']) for (const [w, h] of [[360, 740], [390, 844], [481, 900], [820, 1180]]) {
  test(`F3 the Calendar's +N fits its day: ${w}x${h}, ${theme}`, async ({ page }, ti) => {
    test.skip(ti.project.name !== 'desktop');
    await bootDay(page, { width: w, height: h }, { at: '2026-12-15T10:00:00', event: CAL, theme });
    const go = page.locator('[data-neu-calm-go]'); if (await go.count()) await go.first().click();
    if (w >= 1024) await page.getByRole('button', { name: 'Calendar', exact: true }).first().click(); else await openSectionByName(page, 'Calendar');
    await expect(page.locator('[data-calendar]')).toBeVisible({ timeout: 15_000 });
    if (w < 1024) await page.locator('[data-cal-grid]').click();
    await expect(page.locator('[data-cal-month]')).toBeVisible(); await page.waitForTimeout(400);
    const rows = await page.evaluate(() => [...document.querySelectorAll('.cal-cell[data-date] .cal-dots')].map((d) => {
      const c = d.closest('.cal-cell'), cr = c.getBoundingClientRect(), dr = d.getBoundingClientRect(), m = d.querySelector('.cal-more'), mr = m && m.getBoundingClientRect();
      return { date: c.dataset.date, sw: d.scrollWidth, cw: d.clientWidth, more: m ? m.textContent : null, moreRight: mr ? mr.right : null, moreLeft: mr ? mr.left : null, rowRight: dr.right, rowLeft: dr.left, cellRight: cr.right, cellLeft: cr.left, moreW: m ? m.scrollWidth : 0, moreCW: m ? m.clientWidth : 0, rowBottom: dr.bottom, cellBottom: cr.bottom };
    }));
    const wide = rows.filter((r) => r.more);
    expect(wide.map((r) => r.more).join(' '), 'the seeded month has the widest case').toContain('+99');
    for (const r of rows) {
      expect(r.sw, r.date + ': the marks row is not wider than itself (' + r.sw + ' in ' + r.cw + ')').toBeLessThanOrEqual(r.cw);
      if (r.more) {
        expect(r.moreRight, r.date + ' "' + r.more + '": its right edge is inside the row').toBeLessThanOrEqual(r.rowRight + 0.5);
        expect(r.moreLeft, r.date + ' "' + r.more + '": its left edge is inside the row').toBeGreaterThanOrEqual(r.rowLeft - 0.5);
      }
      expect(r.rowRight, r.date + ': the row is inside its day').toBeLessThanOrEqual(r.cellRight + 0.5);
      expect(r.rowLeft, r.date + ': the row is inside its day').toBeGreaterThanOrEqual(r.cellLeft - 0.5);
      expect(r.rowBottom, r.date + ': the row is inside its day (bottom)').toBeLessThanOrEqual(r.cellBottom + 0.5);
    }
    // the page does not scroll sideways because of it
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'no sideways scroll').toBe(true);
  });
}

// ─── F4: "1 days" ──────────────────────────────────────────────────────────────────────────────────────────────────────────────
// Today is 12/15 and the event is 12/16: the month's header says "1 day", and with the event two days out, "2 days".
for (const [at, want, not] of [['2026-12-15T10:00:00', '· 1 day', /\b1 days\b/], ['2026-12-14T10:00:00', '· 2 days', /\b2 day\b/]]) {
  test(`F4 the Calendar header counts days in the right form: ${want}`, async ({ page }, ti) => {
    test.skip(ti.project.name !== 'desktop');
    await bootDay(page, { width: 1440, height: 900 }, { at, event: CAL, theme: 'dark' });
    const go = page.locator('[data-neu-calm-go]'); if (await go.count()) await go.first().click();
    await page.getByRole('button', { name: 'Calendar', exact: true }).first().click();
    await expect(page.locator('[data-calendar]')).toBeVisible({ timeout: 15_000 });
    const t = (await page.locator('[data-neu-cal-today]').textContent()).replace(/\s+/g, ' ').trim();
    expect(t, 'the header: ' + t).toContain(want);
    expect(t, 'the wrong form').not.toMatch(not);
  });
}

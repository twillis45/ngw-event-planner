// ─── THE ROUTE LINE AND THE STATUS CHIP ON A FLIGHT ROW (canvas FD1/FD2; owner 12/14/2026, tracker F37) ───
// Owner: "the side by sides for flight list show more readable travel details and line for travel to from with airplane icon for direction and lowest total or
// chip with the status dot". Written FIRST and watched fail on the unfixed code (12/14/2026). Every number is read from the page (getBoundingClientRect,
// getComputedStyle), never from a screenshot. Desktop project, its own viewports: 1440x900, 1180x820 and 820x1180 (touch) and the 390x844 phone, which keeps its text lines.
// The baselines below are the row heights of the build BEFORE this change (measured 12/14/2026 on origin/neu-preview c74f6308b, same seeds).
import { test, expect } from '@playwright/test';
import { boot, pasteDrafts, rows, saved, smallControls, KEPT4, NOCOUNT, withOptions, DESKTOP, IPAD_P, IPAD_L, PHONE } from './flightsBuildKit.mjs';

test.beforeEach(({}, ti) => { test.skip(ti.project.name !== 'desktop'); });
test.use({ timezoneId: 'America/New_York', locale: 'en-US' });

const SIZES = [['1440x900', DESKTOP, false], ['1180x820 iPad landscape', IPAD_L, true], ['820x1180 iPad portrait', IPAD_P, true], ['390x844 phone', PHONE, false]];
const BEFORE_COMPARE_1440 = [105, 105, 105, 105];                                  // KEPT4, Compare, the build before the route line
const BEFORE_DRAFTS_1440 = [95, 74, 120, 74, 95, 120, 74, 74, 74, 74];              // the owner's real 10-option Kayak paste, Drafts
const SCREENS = {
  Compare: { open: (page, v, theme) => boot(page, { ...v, trip: withOptions(KEPT4), theme }), row: '[data-fare-row]' },
  Drafts: { open: async (page, v, theme) => { const fl = await boot(page, { ...v, theme }); await pasteDrafts(page, fl); return fl; }, row: '[data-paste-draft]' },
};
const FIRST_FARE_MAX = 330;   // first fare top at 1440x900 (set by the top-of-screen work; not given back)

// the route line of every row, as laid out
const readRoutes = (page, rowSel) => page.evaluate((rowSel) => [...document.querySelectorAll(rowSel)].map((row) => {
  const box = (e) => { if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height, r: r.right, b: r.bottom }; };
  const rb = row.getBoundingClientRect();
  const legs = [...row.querySelectorAll('[data-route-leg]')].map((leg) => {
    const plane = leg.querySelector('[data-route-plane]'); const ends = [...leg.querySelectorAll('[data-route-end]')];
    const codes = [...leg.querySelectorAll('[data-route-code]')].map((c) => c.textContent.trim());
    const t = plane ? getComputedStyle(plane).transform : null; const m = t && t !== 'none' ? t.match(/matrix\(([^)]+)\)/) : null;
    const a = m ? Number(m[1].split(',')[0]) : (t === 'none' ? 1 : null);
    return { dir: leg.getAttribute('data-route-leg'), isReturn: leg.hasAttribute('data-return-leg'), codes, plane: !!plane, planeDir: plane && plane.getAttribute('data-dir'), planeSx: a, transform: t,
      planeBox: box(plane), endsBox: ends.map(box), times: [...leg.querySelectorAll('[data-route-time]')].map((e) => e.textContent.trim()), stops: (leg.querySelector('[data-route-stops]') || {}).textContent || '',
      dur: (leg.querySelector('[data-route-duration]') || {}).textContent || '', box: box(leg),
      parts: [...leg.querySelectorAll('[data-route-code], [data-route-time], [data-route-stops], [data-route-duration], [data-route-via], .neu-fl-meta')].map((e) => ({ t: e.textContent.trim().slice(0, 24), sw: e.scrollWidth, cw: e.clientWidth, to: getComputedStyle(e).textOverflow, r: e.getBoundingClientRect().right, l: e.getBoundingClientRect().left })) };
  });
  return { h: rb.height, y: rb.y, right: rb.right, legs, tiles: row.querySelectorAll('[data-airline-marks]').length, air: (row.querySelector('.neu-fl-air') || {}).textContent };
}), rowSel);

for (const [tag, v, touch] of SIZES) {
  test.describe(tag, () => {
    test.use({ hasTouch: touch });
    for (const [name, s] of Object.entries(SCREENS)) {
      test.describe(name, () => {
        test('no sideways scroll, every target 44px, the airline tile is on every row, and the phone keeps its text lines', async ({ page }) => {
          await s.open(page, v);
          expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'no horizontal overflow').toBe(true);
          expect(await smallControls(page, 'main.view'), 'controls under 44px').toEqual([]);
          const r = await readRoutes(page, s.row);
          expect(r.length).toBeGreaterThan(0);
          for (const row of r) { expect(row.tiles, 'airline tile on the row of ' + row.air).toBeGreaterThanOrEqual(1); if (v.w < 720) expect(row.legs, 'phone keeps its text lines').toHaveLength(0); }
        });
        if (v.w < 720) return;

        test('each row draws both legs as a route line: from-code, a plane, to-code, both planes pointing right (round 2: time order, no mirroring)', async ({ page }) => {
          await s.open(page, v); const r = await readRoutes(page, s.row);
          const withTimes = r.filter((row) => row.legs.length);
          expect(withTimes.length, 'rows that carry times').toBeGreaterThan(0);
          for (const row of withTimes) {
            expect(row.legs.map((l) => l.dir), 'outbound then return, ' + row.air).toEqual(['out', 'back']);
            const [o, b] = row.legs;
            for (const l of [o, b]) {
              expect(l.codes, 'from-code and to-code on the ' + l.dir + ' leg of ' + row.air).toHaveLength(2);
              expect(l.codes.every((c) => /^[A-Z]{3}$/.test(c))).toBe(true);
              expect(l.plane, 'a plane on the ' + l.dir + ' leg of ' + row.air).toBe(true);
              expect(l.endsBox[0].r, 'departure end left of the plane').toBeLessThanOrEqual(l.planeBox.x + 1);
              expect(l.planeBox.x + l.planeBox.w, 'plane left of the arrival end').toBeLessThanOrEqual(l.endsBox[1].x + 1);
              expect(l.planeSx, 'the ' + l.dir + ' plane points right and is not mirrored (' + l.transform + ')').toBeGreaterThan(0);
            }
            expect(o.isReturn).toBe(false); expect(b.isReturn).toBe(true);
            expect(b.codes, 'the return starts at the far airport and ends at home').toEqual([...o.codes].reverse());
          }
        });

        test('times, stops and duration are all there and none is clipped or ellipsized', async ({ page }) => {
          await s.open(page, v); const r = await readRoutes(page, s.row);
          expect(r.filter((x) => x.legs.length).length, 'rows with a route line').toBeGreaterThan(0);
          for (const row of r.filter((x) => x.legs.length)) for (const l of row.legs) {
            expect(l.times, 'two times on the ' + l.dir + ' leg of ' + row.air).toHaveLength(2);
            for (const t of l.times) expect(t).toMatch(/^\d{1,2}:\d{2}[ap]( \+\d)?$/);
            expect(l.stops, 'stops on the ' + l.dir + ' leg of ' + row.air).toMatch(/^(Nonstop|\d+ stops?)$/);
            expect(l.dur, 'duration on the ' + l.dir + ' leg of ' + row.air).toMatch(/^\d+h( \d+m)?$|^\d+m$/);
            for (const p of l.parts) { expect(p.sw, 'not clipped: ' + p.t).toBeLessThanOrEqual(p.cw + 1); expect(p.to, 'no ellipsis: ' + p.t).not.toBe('ellipsis'); expect(p.r, 'inside the row: ' + p.t).toBeLessThanOrEqual(row.right + 1); }
            expect(l.box.r, 'the leg is inside the row').toBeLessThanOrEqual(row.right + 1);
          }
        });
      });
    }
  });
}

test.describe('1440x900 row height and the top of the list', () => {
  test('Compare: no row grows more than 12px over the build before, and the first fare starts at 330px or higher', async ({ page }) => {
    await SCREENS.Compare.open(page, DESKTOP); const r = await readRoutes(page, SCREENS.Compare.row);
    expect(r.map((x) => x.h).length).toBe(BEFORE_COMPARE_1440.length);
    r.forEach((x, i) => expect(x.h, 'row ' + i + ' height ' + x.h + ' against ' + BEFORE_COMPARE_1440[i]).toBeLessThanOrEqual(BEFORE_COMPARE_1440[i] + 12));
    expect(r[0].y, 'first fare top').toBeLessThanOrEqual(FIRST_FARE_MAX);
  });
  test('Drafts: no row grows more than 12px over the build before, and the first fare starts at 330px or higher', async ({ page }) => {
    await SCREENS.Drafts.open(page, DESKTOP); const r = await readRoutes(page, SCREENS.Drafts.row);
    expect(r.map((x) => x.h).length).toBe(BEFORE_DRAFTS_1440.length);
    r.forEach((x, i) => expect(x.h, 'row ' + i + ' height ' + x.h + ' against ' + BEFORE_DRAFTS_1440[i]).toBeLessThanOrEqual(BEFORE_DRAFTS_1440[i] + 12));
    expect(r[0].y, 'first fare top').toBeLessThanOrEqual(FIRST_FARE_MAX);
  });
});

// ── the lowest-total chip: words AND a dot, on exactly the cheapest fare ──
const chipsOf = (fl) => fl.evaluate((root) => [...root.querySelectorAll('[data-fare-row]')].map((row) => {
  const chip = row.querySelector('[data-chip="lowest"]'); const dot = chip && chip.querySelector('[data-chip-dot]'); const d = dot && dot.getBoundingClientRect(); const cs = dot && getComputedStyle(dot);
  return { air: row.querySelector('.neu-fl-air').textContent, chip: !!chip, text: chip ? chip.textContent.trim() : '', dot: !!dot, dotW: d ? d.width : 0, dotH: d ? d.height : 0, dotRadius: cs ? cs.borderRadius : '', dotBg: cs ? cs.backgroundColor : '' };
}));
test.describe('the Lowest total chip', () => {
  test.use({ hasTouch: false });
  test('words and a dot, on exactly the cheapest fare (American $655 of four)', async ({ page }) => {
    const fl = await SCREENS.Compare.open(page, DESKTOP); const c = await chipsOf(fl);
    const carrying = c.filter((x) => x.chip);
    expect(carrying.map((x) => x.air), 'exactly one fare carries it, and it is the cheapest').toEqual(['American']);
    expect(carrying[0].text).toBe('Lowest total');
    expect(carrying[0].dot, 'a dot element inside the chip').toBe(true);
    expect(carrying[0].dotW).toBeGreaterThanOrEqual(8); expect(carrying[0].dotH).toBeGreaterThanOrEqual(8); expect(carrying[0].dotRadius).toMatch(/50%|\d+px/);
    expect(carrying[0].dotBg).not.toMatch(/rgba\(0, 0, 0, 0\)|transparent/);
  });
  test('a tie: every fare at the lowest total carries the chip (the rule: equal to the lowest means lowest)', async ({ page }) => {
    const tie = KEPT4.map((o) => (o.airline === 'Delta' ? { ...o, total: 655 } : o));
    const fl = await boot(page, { ...DESKTOP, trip: withOptions(tie) }); const c = await chipsOf(fl);
    expect(c.filter((x) => x.chip).map((x) => x.air).sort()).toEqual(['American', 'Delta']);
    expect(c.filter((x) => x.chip).every((x) => x.dot)).toBe(true);
  });
  test('one fare alone: no chip', async ({ page }) => {
    const fl = await boot(page, { ...DESKTOP, trip: withOptions(KEPT4.slice(0, 1)) }); expect((await chipsOf(fl)).filter((x) => x.chip)).toHaveLength(0);
  });
});

// ── contrast, dark and light: the route line text 4.5:1, the plane and the dot 3:1, each against the ground it sits on ──
const contrast = (page, rowSel) => page.evaluate((rowSel) => {
  const parse = (c) => { const m = /rgba?\(([^)]+)\)/.exec(c); if (!m) return null; const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; };
  const lum = ({ r, g, b }) => { const f = (x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const groundOf = (el) => { const chain = []; for (let e = el; e; e = e.parentElement) chain.push(e); let base = parse(getComputedStyle(document.body).backgroundColor) || { r: 30, g: 32, b: 36, a: 1 }; if (base.a < 1) base = { r: 30, g: 32, b: 36, a: 1 };
    for (const e of chain.reverse()) { const c = parse(getComputedStyle(e).backgroundColor); if (c && c.a > 0) base = { r: c.r * c.a + base.r * (1 - c.a), g: c.g * c.a + base.g * (1 - c.a), b: c.b * c.a + base.b * (1 - c.a), a: 1 }; } return base; };
  const ratio = (fg, bg) => { const a = lum(fg); const b = lum(bg); return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); };
  const out = { text: [], glyph: [], dot: [] };
  for (const row of document.querySelectorAll(rowSel)) {
    for (const e of row.querySelectorAll('[data-route-code], [data-route-time], .neu-fl-meta')) { if (!e.textContent.trim()) continue; out.text.push({ t: e.textContent.trim().slice(0, 18), r: Math.round(ratio(parse(getComputedStyle(e).color), groundOf(e)) * 100) / 100 }); }
    for (const e of row.querySelectorAll('[data-route-plane]')) out.glyph.push({ t: e.getAttribute('data-dir'), r: Math.round(ratio(parse(getComputedStyle(e).color), groundOf(e)) * 100) / 100 });
    for (const e of row.querySelectorAll('[data-chip-dot]')) out.dot.push({ t: e.parentElement.textContent.trim(), r: Math.round(ratio(parse(getComputedStyle(e).backgroundColor), groundOf(e.parentElement)) * 100) / 100 });
  }
  return out;
}, rowSel);
for (const theme of ['dark', 'light']) {
  for (const [name, s] of Object.entries(SCREENS)) {
    test('route line text 4.5:1, plane and dot 3:1, in ' + theme + ' on ' + name, async ({ page }) => {
      await s.open(page, DESKTOP, theme);
      expect(await page.evaluate(() => document.documentElement.dataset.theme), 'the theme took').toBe(theme);
      const c = await contrast(page, s.row);
      expect(c.text.length).toBeGreaterThan(0); expect(c.glyph.length).toBeGreaterThan(0);
      expect(c.text.filter((x) => x.r < 4.5), 'text under 4.5:1').toEqual([]);
      expect(c.glyph.filter((x) => x.r < 3), 'plane under 3:1').toEqual([]);
      expect(c.dot.filter((x) => x.r < 3), 'dot under 3:1').toEqual([]);
      if (name === 'Compare') expect(c.dot.length, 'the chip has a dot').toBeGreaterThan(0);
    });
  }
}

// ── the iPad turns: the route line survives 1180x820 -> 820x1180 -> 1180x820, with the sort tab, the focused fare, the ticks and the traveler pick ──
test.describe('rotation', () => {
  test.use({ hasTouch: true });
  const turn = async (page, v) => { await page.setViewportSize({ width: v.w, height: v.h }); await page.waitForTimeout(450); };
  const planes = (page, sel) => page.evaluate((sel) => [...document.querySelectorAll(sel + ' [data-route-plane]')].map((p) => p.getAttribute('data-dir') + ':' + getComputedStyle(p).transform), sel);
  test('Compare: the sort tab, the focused fare, focus and the route lines stay put through a turn', async ({ page }) => {
    const fl = await boot(page, { ...IPAD_L, trip: withOptions(KEPT4) });
    const fare = fl.locator('[data-fare-row]');
    await page.evaluate(() => document.querySelectorAll('[data-fare-row]').forEach((e, i) => { e.__mark = 'r' + i; }));
    await fl.locator('[data-compare-sort-key="fastest"]').tap();
    await fare.nth(2).locator('[data-row-action]').focus();
    const was = await page.evaluate(() => document.activeElement.getAttribute('aria-label')); expect(was).toMatch(/^Use this one/);
    const planesAt = await planes(page, '[data-fare-row]'); expect(planesAt.length).toBe(8);
    for (const v of [IPAD_P, IPAD_L, IPAD_P]) {
      await turn(page, v);
      expect(await page.evaluate(() => [...document.querySelectorAll('[data-fare-row]')].every((e) => typeof e.__mark === 'string')), 'no row remounted at ' + v.w).toBe(true);
      await expect(fl.locator('[data-compare-sort-key="fastest"]')).toHaveAttribute('aria-pressed', 'true');
      await expect(fare.nth(2)).toHaveAttribute('data-focused', '');
      expect(await page.evaluate(() => document.activeElement.getAttribute('aria-label')), 'focus stays on the same button at ' + v.w).toBe(was);
      expect(await planes(page, '[data-fare-row]'), 'planes at ' + v.w).toEqual(planesAt);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
    }
  });
  test('Drafts: ticked fares, the traveler pick and the route lines stay put through a turn', async ({ page }) => {
    const fl = await boot(page, { ...IPAD_L }); await pasteDrafts(page, fl, NOCOUNT);
    await fl.locator('[data-paste-travelers] [data-travelers="2"]').tap();
    await rows(fl).nth(0).locator('input[type="checkbox"]').check(); await rows(fl).nth(1).locator('input[type="checkbox"]').check();
    const planesAt = await planes(page, '[data-paste-draft]'); expect(planesAt.length).toBeGreaterThan(0);
    for (const v of [IPAD_P, IPAD_L, IPAD_P]) {
      await turn(page, v);
      await expect(fl.locator('[data-keep-bar]')).toContainText('2 checked');
      await expect(fl.locator('[data-paste-travelers] [data-travelers="2"]')).toHaveAttribute('aria-pressed', 'true');
      expect(await planes(page, '[data-paste-draft]'), 'planes at ' + v.w).toEqual(planesAt);
      await expect(rows(fl).nth(0).locator('input[type="checkbox"]')).toBeChecked();
    }
  });
});

// ── round 2 (owner chose option 1, December 14, 2026): every leg reads in TIME ORDER, left to right ──
// departure code, departure time, plane, arrival time (with its +1 mark), arrival code. Expected values come from the seed data, never from the DOM.
const clockOf = (iso) => { const m = /T(\d{2}):(\d{2})/.exec(iso); const h = Number(m[1]); return (h % 12 || 12) + ':' + m[2] + (h < 12 ? 'a' : 'p'); };
const markOf = (n) => (n > 0 ? ' +' + n : '');
const expLeg = (l) => ({ dep: clockOf(l.departAt), arr: clockOf(l.arriveAt) + markOf(l.arriveDayOffset) });
const readOrder = (page, rowSel) => page.evaluate((rowSel) => [...document.querySelectorAll(rowSel)].flatMap((row) => [...row.querySelectorAll('[data-route-leg]')].map((leg) => {
  const parts = [...leg.querySelectorAll('[data-route-code], [data-route-time], [data-route-plane]')].map((e) => ({ k: e.hasAttribute('data-route-plane') ? 'plane' : e.hasAttribute('data-route-code') ? 'code' : 'time', t: e.textContent.trim().replace(/\s+/g, ' '), x: e.getBoundingClientRect().x }));
  return { air: (row.querySelector('.neu-fl-air') || {}).textContent, dir: leg.getAttribute('data-route-leg'), dom: parts.map((p) => p.k + ':' + p.t), visual: [...parts].sort((a, b) => a.x - b.x).map((p) => p.k + ':' + p.t) };
})), rowSel);
// The ten options of the owner's paste (REAL in flightsBuildKit.mjs), read off the pasted text itself: [out depart, out arrive, +days, back depart, back arrive, +days].
const SEED_DRAFTS = [['06:00', '12:19', 0, '17:15', '23:15', 0], ['21:25', '10:05', 1, '17:20', '23:50', 0], ['06:00', '12:57', 0, '17:15', '23:15', 0], ['06:00', '12:19', 0, '14:30', '22:44', 0], ['06:45', '12:55', 0, '13:20', '19:30', 0], ['06:00', '13:34', 0, '14:44', '22:30', 0], ['06:00', '12:19', 0, '16:07', '00:15', 1], ['06:00', '16:10', 0, '17:15', '23:15', 0], ['07:15', '13:55', 0, '09:40', '19:10', 0], ['08:00', '14:00', 0, '17:20', '23:50', 0]];
const expectedKinds = (l, from, to) => ['code:' + from, 'time:' + l.dep, 'plane:', 'time:' + l.arr, 'code:' + to];
for (const [tag, v, touch] of SIZES) {
  test.describe('reading order ' + tag, () => {
    test.use({ hasTouch: touch });
    test('Compare: every leg of every row reads departure code, time, plane, arrival time (+ mark), code, in the DOM and on screen', async ({ page }) => {
      await SCREENS.Compare.open(page, v); const L = await readOrder(page, SCREENS.Compare.row);
      if (v.w < 720) { expect(L, 'the phone keeps its text lines').toHaveLength(0); return; }
      expect(L.length, 'legs measured (four rows, two legs)').toBe(8);
      const bad = [];
      for (const o of KEPT4) for (const [dir, leg, from, to] of [['out', o, 'BWI', 'CUN'], ['back', o.back, 'CUN', 'BWI']]) {
        const got = L.find((x) => x.air === o.airline && x.dir === dir); const want = expectedKinds(expLeg(leg), from, to).join(' ');
        if (!got) { bad.push(o.airline + ' ' + dir + ': missing'); continue; }
        if (got.dom.join(' ') !== want) bad.push(o.airline + ' ' + dir + ' DOM reads ' + got.dom.join(' ') + ' / wants ' + want);
        if (got.visual.join(' ') !== want) bad.push(o.airline + ' ' + dir + ' screen reads ' + got.visual.join(' ') + ' / wants ' + want);
      }
      expect(bad, 'legs that do not read departure code, time, plane, arrival time, code').toEqual([]);
    });
    test('Drafts: every leg of the ten-option paste reads in time order, in the DOM and on screen', async ({ page }) => {
      await SCREENS.Drafts.open(page, v); const L = await readOrder(page, SCREENS.Drafts.row);
      if (v.w < 720) { expect(L).toHaveLength(0); return; }
      const parsed = SEED_DRAFTS.map(([a, b, off, c, d, boff]) => ({ from: 'BWI', to: 'CUN', departAt: 'T' + a, arriveAt: 'T' + b, arriveDayOffset: off, back: { departAt: 'T' + c, arriveAt: 'T' + d, arriveDayOffset: boff } }));
      expect(L.length, 'legs measured (ten rows, two legs)').toBe(20);
      const exp = (dir) => parsed.map((d) => (dir === 'out' ? expectedKinds(expLeg(d), d.from, d.to) : expectedKinds(expLeg(d.back), d.to, d.from)).join(' ')).sort();
      const bad = [];
      for (const dir of ['out', 'back']) {
        const mine = L.filter((x) => x.dir === dir);
        const want = exp(dir); const dom = mine.map((x) => x.dom.join(' ')); const vis = mine.map((x) => x.visual.join(' '));
        for (const w of want) { if (!dom.includes(w)) bad.push(dir + ' DOM has no leg reading ' + w); if (!vis.includes(w)) bad.push(dir + ' screen has no leg reading ' + w); }
      }
      expect(bad, 'pasted legs that do not read in time order').toEqual([]);
    });
  });
}

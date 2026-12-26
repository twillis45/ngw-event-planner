// ─── A PRESS ON A RAIL TILE KEEPS THE RAIL WHERE IT IS (?neu=1; owner, 12/15/2026) ────────────────────────────────────────────────
// Owner, with a screenshot of the rail scrolled to its More group: "some tiles when pressed scroll to top of panel". The rail's tiles are
// one list in a panel that scrolls on its own (.srail-g:has(.srail-prog), overflow-y:auto). Pressing a tile must change which tile is
// selected and what the page beside it shows, and NOTHING about where the list is scrolled: scrollTop within 1px, and the pressed tile
// still fully inside the panel. (When the panel's own content got shorter by the press, the legend's "This one" line comes and goes, the browser
// clamps the offset to the new end; that is the list ending sooner, not a jump, so the check is against min(before, the new end).) Every tile, pressed three ways (mouse, Enter and Space on the focused tile, touch tap), at 1440x900 and
// 1180x820, on a Couples Trip and a Brunch; 820x1180 is asserted to show no rail at rest (it waits, inert, in the side view; owner 12/26/2026, "Approve the quiet iPad version").
// The second test is the clipped label (owner: "Ask No / Guesswo" with a cut-off third line): no tile label overflows its box, measured as
// scrollHeight vs clientHeight and scrollWidth vs clientWidth on the label, at 1440, 1180, 820 and 390, Brunch / Couples Trip / Wedding.
// Numbers are printed as "RAILSCROLL {json}" and "RAILLABEL {json}" for docs/audits/2026-12-15_RAIL_SCROLL.md.
import { test, expect } from '@playwright/test';
import { settled, dateIn, openShellMenu } from './fixtures.mjs';

test.beforeEach(({}, ti) => { test.skip(ti.project.name !== 'desktop'); });

const mk = (type, id, extra = {}) => ({ id, name: type + ' rail', type, date: dateIn(90), endDate: dateIn(92),
  createdAt: new Date(Date.now() - 30 * 864e5).toISOString(), venueCity: 'Cancún', venueState: '', venueCountry: 'MX',
  guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', guests: [], vendors: [], budget: [], timeline: [], ...extra });
const EVENTS = { 'Couples Trip': mk('Couples Trip', 'c-rail-scroll', { guestEstimate: 2 }), Brunch: mk('Brunch', 'c-rail-brunch'), Wedding: mk('Wedding', 'c-rail-wed') };

const boot = async (browser, vp, touch, ev) => {
  const ctx = await browser.newContext({ viewport: vp, hasTouch: touch });
  const page = await ctx.newPage();
  await page.route('https://e2e-mock.invalid/**', (r) => r.fulfill({ status: 200, json: { ok: true } }));
  if (!ev) { // the sample event, as a first visit opens it
    await page.goto('./?neu=1&noanalytics=1&theme=dark'); await page.waitForTimeout(1500);
    await page.getByText('Explore a sample first').first().click(); await settled(page);
    if (await page.locator('[data-neu-calm]').count()) { await page.keyboard.press('Escape'); await page.waitForTimeout(400); }
    return { ctx, page };
  }
  await page.addInitScript((e) => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, ev);
  await page.goto('./?neu=1&noanalytics=1&theme=dark'); await settled(page);
  if (await page.locator('[data-neu-calm]').count()) { await page.keyboard.press('Escape'); await page.waitForTimeout(400); }
  return { ctx, page };
};

const PANEL = '.srail .srail-g:has(.srail-prog)';
const TILE = PANEL + ' > .srail-row';

// put tile i mid-panel (as far as the list allows), say where the panel and the tile are
const place = (page, i) => page.evaluate(([P, T, i]) => {
  const p = document.querySelector(P), t = document.querySelectorAll(T)[i];
  p.dataset.probe = '1'; t.dataset.probe = '1'; // survive a re-render only if the node is the same node
  const pr = p.getBoundingClientRect(), tr = t.getBoundingClientRect();
  p.scrollTop += (tr.top + tr.height / 2) - (pr.top + pr.height / 2); // centre it as far as the list allows
  return p.scrollTop;
}, [PANEL, TILE, i]);
const state = (page, i) => page.evaluate(([P, T, i]) => {
  const p = document.querySelector(P), t = document.querySelectorAll(T)[i];
  if (!p || !t) return null;
  const pr = p.getBoundingClientRect(), tr = t.getBoundingClientRect();
  return { top: p.scrollTop, max: p.scrollHeight - p.clientHeight, maxNow: p.scrollHeight - p.clientHeight, inView: tr.top >= pr.top - 1 && tr.bottom <= pr.bottom + 1, same: !!p.dataset.probe && !!t.dataset.probe, on: !!document.querySelector(T.replace('.srail-row','.srail-row.on')), id: t.dataset.sideSection || t.dataset.ypPart || t.dataset.shellPlace || t.getAttribute('aria-labelledby') || '' };
}, [PANEL, TILE, i]);
const press = async (page, how, i) => {
  const t = page.locator(TILE).nth(i);
  if (how === 'mouse') { const b = await t.boundingBox(); await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); }
  else if (how === 'touch') { const b = await t.boundingBox(); await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); }
  else { await t.evaluate((e) => e.focus({ preventScroll: true })); await page.keyboard.press(how === 'enter' ? 'Enter' : 'Space'); }
  await page.waitForTimeout(450);
};
const clear = async (page, chain) => { if (chain) return; for (let k = 0; k < 2; k++) { if (await page.locator('[role="dialog"]:visible').count()) { await page.keyboard.press('Escape'); await page.waitForTimeout(250); } } };

const CELLS = [
  { vp: { width: 1440, height: 900 }, hows: ['mouse', 'enter', 'space'], touch: false },
  { vp: { width: 1440, height: 900 }, hows: ['mouse'], touch: false, chain: true },
  { vp: { width: 1180, height: 820 }, hows: ['touch', 'enter'], touch: true },
];

for (const type of ['Couples Trip', 'Brunch', 'Sample']) for (const cell of CELLS) {
  test('pressing a rail tile keeps the rail scrolled: ' + type + ' ' + cell.vp.width + (cell.chain ? ' chained' : ''), async ({ browser }) => {
    test.setTimeout(240000);
    const { ctx, page } = await boot(browser, cell.vp, cell.touch, EVENTS[type] || null);
    const n = await page.locator(TILE).count();
    expect(n, 'the rail draws its tiles').toBeGreaterThan(10);
    const rows = [];
    for (const how of cell.hows) for (let i = 0; i < n; i++) {
      await clear(page, cell.chain);
      const before = await place(page, i);
      await page.waitForTimeout(80);
      const b = await state(page, i);
      await press(page, how, i);
      const a = await state(page, i);
      await page.waitForTimeout(1500);
      const late = await state(page, i); // a slow effect (a focus, a scroll into view, a data sync) gets its turn
      if (late && a && Math.abs(late.top - a.top) > 1) a.top = late.top;
      rows.push({ type, w: cell.vp.width, how, i, id: b.id.slice(0, 22), before: Math.round(before), after: a ? Math.round(a.top) : null, max: Math.round(b.max), maxAfter: a ? Math.round(a.maxNow) : null, inView: a ? a.inView : false, same: a ? a.same : false, on: a ? a.on : false, chain: !!cell.chain });
    }
    console.log('RAILSCROLL ' + JSON.stringify(rows));
    const bad = rows.filter((r) => r.after === null || Math.abs(r.after - Math.min(r.before, r.maxAfter)) > 1 || !r.inView || !r.same);
    expect(bad, 'tiles whose press moved the rail or left the tile out of view').toEqual([]);
    await ctx.close();
  });
}

test('820x1180 shows no rail to scroll at rest', async ({ browser }) => {
  const { ctx, page } = await boot(browser, { width: 820, height: 1180 }, true, EVENTS['Couples Trip']);
  expect(await page.locator(PANEL).evaluateAll((els) => els.filter((e) => !e.closest('[inert]')).length)).toBe(0);
  await ctx.close();
});

// ── the tile's label never overflows its box ──
const VPS = [{ width: 1440, height: 900 }, { width: 1180, height: 820 }, { width: 820, height: 1180 }, { width: 390, height: 844 }];
for (const type of ['Brunch', 'Couples Trip', 'Wedding']) {
  test('no plan tile label overflows its box: ' + type, async ({ browser }) => {
    test.setTimeout(420000);
    const out = [];
    for (const vp of VPS) {
      const { ctx, page } = await boot(browser, vp, vp.width < 1000, EVENTS[type]);
      await openShellMenu(page);   // upright, the tiles are in the side view, all of them, with no More to press (a no-op at the other sizes)
      if (vp.width < 1000 && !(await page.locator('[data-shell-menu]').count())) { const more = page.locator('[data-plan-more], button:has-text("More")').first(); if (await more.count()) { await more.click().catch(() => {}); await page.waitForTimeout(300); } }
      const r = await page.evaluate(() => [...document.querySelectorAll('.srail-g .srail-row .neu-yp-key, .yp-door .neu-yp-key, [data-yp-door] .neu-yp-key, .neu-yp-key')]
        .filter((e) => e.getClientRects().length).map((e) => ({ t: e.textContent.trim(), sh: e.scrollHeight, ch: e.clientHeight, sw: e.scrollWidth, cw: e.clientWidth,
          // the tile box too: the label must not spill the plate it sits on
          spill: (() => { const tile = e.closest('button, a, [role="button"]'); if (!tile) return 0; const a = e.getBoundingClientRect(), b = tile.getBoundingClientRect(); return Math.max(0, a.bottom - b.bottom, b.top - a.top, a.right - b.right, b.left - a.left); })() })));
      out.push({ w: vp.width, n: r.length, over: r.filter((x) => x.sh > x.ch + 1 || x.sw > x.cw + 1 || x.spill > 1) });
      await ctx.close();
    }
    console.log('RAILLABEL ' + JSON.stringify({ type, out }));
    expect(out.filter((o) => o.n === 0), 'every width finds tile labels').toEqual([]);
    expect(out.flatMap((o) => o.over.map((x) => ({ w: o.w, ...x }))), 'labels that overflow their box').toEqual([]);
  });
}

// ── side by side (owner rule): BOARD | BUILT before | BUILT after, the More group at 1440 (board YP1-D; before = the owner's own capture of 12/15 19:03) ──
test('the More group beside its board', async ({ browser }) => {
  const fs = await import('node:fs'); const dir = new URL('../review-artifacts/rail-scroll/', import.meta.url).pathname;
  const { ctx, page } = await boot(browser, { width: 1440, height: 900 }, false, EVENTS['Couples Trip']);
  await page.evaluate((P) => { const p = document.querySelector(P); p.scrollTop = p.scrollHeight; }, PANEL);
  await page.mouse.move(700, 500); await page.waitForTimeout(300);
  const box = await page.evaluate((P) => { const p = document.querySelector(P).getBoundingClientRect(); const g = [...document.querySelectorAll(P + ' [data-plan-group]')].pop().getBoundingClientRect(); return { x: p.x, y: g.top - 8, w: p.width, h: p.bottom - g.top + 8 }; }, PANEL);
  await page.screenshot({ path: dir + 'after-more.png', clip: { x: box.x, y: box.y, width: box.w, height: box.h } });
  await ctx.close();
  const b64 = (f) => 'data:image/png;base64,' + fs.readFileSync(dir + f).toString('base64');
  const cell = (cap, f, w) => `<figure style="margin:0;width:${w}px"><figcaption style="font:600 15px system-ui;color:#e7e9ee;margin-bottom:8px">${cap}</figcaption><img src="${b64(f)}" style="width:100%;display:block;border-radius:6px"></figure>`;
  const c = await browser.newContext({ viewport: { width: 1500, height: 520 } }); const p2 = await c.newPage();
  await p2.setContent(`<body style="margin:0;padding:20px;background:#15171c;display:flex;gap:24px;align-items:flex-start">${cell('BOARD (YP1-D, More group)', 'board-more.png', 460)}${cell('BUILT before (owner capture 12/15 19:03)', 'before-owner-report.png', 420)}${cell('BUILT after', 'after-more.png', 460)}</body>`);
  await p2.waitForTimeout(300); await p2.screenshot({ path: dir + 'sidebyside-more-1440.png' }); await c.close();
});

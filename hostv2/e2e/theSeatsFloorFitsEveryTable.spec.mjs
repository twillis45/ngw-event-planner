// ─── SEATS: THE FLOOR PLAN FITS EVERY TABLE, AND THE DOOR HAS ITS OWN PLACE (owner 12/19/2026, panel-tops rest) ───
// Owner: "Seats with more than 16 tables overlaps at every width", "'Mark the door' overlaps a table chip", "guest-table bubbles are never clipped by a hard edge at the middle plate".
// The floor plan lays its tables out on a grid and sizes them by ONE fit rule (neu-vp-bxb.css, "THE FLOOR'S FIT"): a table is the token size or what the floor's width and height
// leave for its grid, whichever is less; the floor grows a row's height per row of tables; the bottom strip is the door's (the "Mark the door" key, and the door once placed).
// Measured here with getBoundingClientRect on the rail stage at 1280, 1440 and 1920, dark and light, with 17, 24 and 40 tables (a plan of made-up people, nothing sent):
//   - no two tables overlap, every table is inside the floor, no table's text is cut,
//   - "Mark the door" overlaps no table; the door, once placed (the key's own default place), overlaps no table,
//   - the first plate's bottom edge fades (the middle plate's fade from slice 2 still holds: a scrolling pane wears it).
// SELF-PINNED (playwright.config.mjs).
import fs from 'node:fs';
import path from 'node:path';
import { test, expect, settled, openSectionByName, quietDateIn } from './fixtures.mjs';
import { newPage } from './focusLandingKit.mjs';

const SIZES = [[1280, 720], [1440, 900], [1920, 1080]];
const COUNTS = [17, 24, 40];
const g = (i) => ({ id: 'g' + i, name: 'Guest Number' + i, rsvp: 'Yes', table: i < 6 ? 1 + (i % 3) : null, email: 'g' + i + '@example.com' });
const plan = (tables, door) => ({ id: 'floor-fit', name: 'Game night', type: 'Watch Party', createdAt: '2026-11-20', date: quietDateIn(30), tables, guestMode: 'list',
  guests: Array.from({ length: 30 }, (_, i) => g(i)), budget: [], timeline: [], vendors: [], totalBudget: 300, venueZip: '20707', foodChoices: { service_style: 'Sit-down — everyone at the table' }, ...(door ? { doorPos: door } : {}) });

const read = (page) => page.evaluate(() => {
  const floor = document.querySelector('[data-bx-floor]'); if (!floor) return { none: true };
  const fb = floor.getBoundingClientRect();
  const pucks = [...floor.querySelectorAll('[data-bx-puck]')].map((e) => { const r = e.getBoundingClientRect(); const n = e.querySelector('.neu-bx-puck-n'); const s = e.querySelector('.neu-bx-puck-s');
    return { n: e.getAttribute('data-bx-puck'), l: r.left, t: r.top, r: r.right, b: r.bottom, cut: (n && n.scrollWidth > n.clientWidth + 1) || (s && s.scrollWidth > s.clientWidth + 1) || e.scrollWidth > e.clientWidth + 1 }; });
  const door = floor.querySelector('[data-bx-door], [data-bx-add-door]'); const dr = door && door.getBoundingClientRect();
  const hit = (a, b) => a.l < b.r - 1 && b.l < a.r - 1 && a.t < b.b - 1 && b.t < a.b - 1;
  const pairs = []; for (let i = 0; i < pucks.length; i++) for (let j = i + 1; j < pucks.length; j++) if (hit(pucks[i], pucks[j])) pairs.push(pucks[i].n + '/' + pucks[j].n);
  const outside = pucks.filter((p) => p.l < fb.left - 1 || p.r > fb.right + 1 || p.t < fb.top - 1 || p.b > fb.bottom + 1).map((p) => p.n);
  const doorBox = dr ? { l: dr.left, t: dr.top, r: dr.right, b: dr.bottom } : null;
  const doorHits = doorBox ? pucks.filter((p) => hit(p, doorBox)).map((p) => p.n) : [];
  const doorOut = doorBox ? (doorBox.l < fb.left - 1 || doorBox.r > fb.right + 1 || doorBox.t < fb.top - 1 || doorBox.b > fb.bottom + 1) : false;
  const w = pucks.length ? Math.round(pucks[0].r - pucks[0].l) : 0;
  const pane = floor.closest('.neu-bx-pane'); const pcs = pane && getComputedStyle(pane, '::after');
  const fade = !!pcs && pcs.position === 'sticky' && /gradient/.test(pcs.backgroundImage);
  return { count: pucks.length, puck: w, floor: [Math.round(fb.width), Math.round(fb.height)], pairs, outside, cut: pucks.filter((p) => p.cut).map((p) => p.n), door: door ? door.getAttribute('data-bx-door') !== null ? 'door' : 'key' : 'none', doorHits, doorOut, fade, scrolls: !!pane && pane.scrollHeight > pane.clientHeight + 2 };
});

for (const theme of ['dark', 'light']) for (const [w, h] of SIZES) for (const n of COUNTS)
  test(`${n} tables fit the floor, the door has its place — ${w}x${h} ${theme}`, async ({ browser }) => {
    test.setTimeout(180_000);
    const { ctx, page } = await newPage(browser, { w, h });
    try {
      const boot = async (ev) => {
        await page.addInitScript(([e, th]) => { localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id); localStorage.setItem('ngw-theme', th);
          localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1'); }, [ev, theme]);
        await page.goto('?elegant=1&neu=1&theme=' + theme + '&noanalytics=1'); await settled(page);
        const go = page.locator('[data-neu-calm-go]'); if (await go.count()) await go.first().click();
        await page.waitForTimeout(600);
        await page.locator('[data-shell-place]').first().click().then(() => page.waitForTimeout(300));
        await openSectionByName(page, 'Who sits', { timeout: 8000 }); await page.waitForTimeout(1800);
      };
      await boot(plan(n, null));
      await expect(page.locator('.stagewrap[data-shell="side"][data-rail="1"]'), 'premise: the side-rail stage').toHaveCount(1);
      const shot = async (tag) => { if (!process.env.SEATS_SHOTS) return; const dir = path.join(process.cwd(), 'review-artifacts', 'neu-panel-tops-rest'); fs.mkdirSync(dir, { recursive: true }); await page.screenshot({ path: path.join(dir, `${process.env.SEATS_SHOTS}-seats-${n}tables-${tag}-${w}-${theme}.png`) }); };
      const a = await read(page); await shot('key');
      console.log(`FLOOR ${n} ${w}x${h} ${theme} key ${JSON.stringify(a)}`);
      expect(a.none, 'the floor plan is drawn').toBeFalsy();
      expect(a.count, 'every table is drawn').toBe(n);
      expect(a.pairs, 'no two tables overlap').toEqual([]);
      expect(a.outside, 'every table is inside the floor').toEqual([]);
      expect(a.cut, 'no table cuts its text').toEqual([]);
      expect(a.door, 'the floor offers "Mark the door"').toBe('key');
      expect(a.doorHits, '"Mark the door" overlaps no table').toEqual([]);
      expect(a.doorOut, '"Mark the door" is inside the floor').toBe(false);
      if (a.scrolls) expect(a.fade, 'a scrolling plate fades its bottom edge (no hard cut under a table)').toBe(true);
      // the door placed by that key (its own default place, stored in the plan), then read again
      await page.locator('[data-bx-add-door]').click(); await page.waitForTimeout(700);
      const b = await read(page); await shot('door');
      console.log(`FLOOR ${n} ${w}x${h} ${theme} door ${JSON.stringify(b)}`);
      expect(b.door, 'the door is placed').toBe('door');
      expect(b.pairs, 'still no two tables overlap').toEqual([]);
      expect(b.doorHits, 'the door overlaps no table').toEqual([]);
      expect(b.doorOut, 'the door is inside the floor').toBe(false);
    } finally { await ctx.close(); }
  });

// ─── ONE TOP FOR EVERY PANEL (owner 12/18/2026: "inconsistent panel edges at the top of screens for desktop, landscape and wide") ───
// The rule (neu-panel-top.css): on the side-rail stage every content plate starts on the sidebar's own top line, the stage's top padding
// (--neu-panel-top). Measured here with getBoundingClientRect at three stage sizes, in dark: the sidebar's top, then the top of every
// top-level plate (a raised box 240x100 or bigger that is on screen and not inside another plate), on ten screens:
//   Next step, Your plan, Calendar, Guests, Venue, Space & helpers, Seats, Checklist, Money, Food.
// Two screens are measured and printed but not held to the line, each for a stated reason:
//   - Next step: the plan-parts bar sits over the question's card by the owner's 12/17/2026 ruling (oneProgressBarOnNextStep).
//   - Guests: the kit draws flat columns, not plates, at this size (the guests kit's own layout, guestsTablet).
// At 860x430 Your plan and the Calendar are drawn without raised plates (a window-wide sheet), so only the sidebar is measured there.
// Venue at 860x430 draws its own “step 3 of 4” line over the plate; measured and printed, not held.
// Where a sheet covers the whole stage and so the sidebar (Calendar at 860x430) there is no line to hold it to: printed, not asserted.
// The plan is the Wanda sample (made-up people, nothing sent). Table of every top: the test's output. Shots when PANEL_TOPS_SHOTS=<label>:
// review-artifacts/panel-tops/<label>-<screen>-<width>.png
// SELF-PINNED (playwright.config.mjs): it sets its own three sizes.
import fs from 'node:fs';
import path from 'node:path';
import { test, expect, settled, openSectionByName } from './fixtures.mjs';

const SIZES = [['desktop', 1440, 900], ['landscape', 860, 430], ['wide', 1920, 1080]];
const SCREENS = [
  { name: 'Next step', open: null, held: false, why: 'the plan-parts bar sits over the question card (owner 12/17/2026)' },
  { name: 'Your plan', place: 'Your plan', held: true },
  { name: 'Calendar', open: 'Calendar', held: true },
  { name: 'Guests', open: 'Guests', held: false, why: 'the guests kit draws flat columns, not plates, here' },
  { name: 'Venue', open: 'Venue', held: true, notAt: { landscape: 'the page’s own “step 3 of 4” line sits over its plate at this size' } },
  { name: 'Space', open: 'Space & seats', held: true },
  { name: 'Seats', open: 'Who sits', held: true },
  { name: 'Checklist', open: 'Your checklist', held: true },
  { name: 'Money', open: 'Your money', held: true },
  { name: 'Food', open: 'Food & supplies', held: true },
];
const OUT = path.join(process.cwd(), 'review-artifacts', 'panel-tops');

const measure = (page) => page.evaluate(() => {
  const rail = document.querySelector('.srail');
  const rb = rail ? rail.getBoundingClientRect() : null;
  let railShown = false;
  if (rb && rb.width) { const hit = document.elementFromPoint(rb.left + rb.width / 2, rb.top + 20); railShown = !!hit && rail.contains(hit); }
  const plates = []; const seen = [];
  for (const el of document.body.querySelectorAll('*')) {
    if (el.closest('.srail')) continue;
    const b = el.getBoundingClientRect(); if (b.width < 240 || b.height < 100) continue;
    if (b.width >= innerWidth * 0.95 && b.height >= innerHeight * 0.95) continue;   // a sheet that covers the window is not a plate
    const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || cs.display === 'none' || cs.boxShadow === 'none') continue;
    // a plate is RAISED: at least one outer shadow layer (a carved well has only inset ones)
    if (!cs.boxShadow.split(/,\s(?=rgba?\()/).some((l) => !/\binset\b/.test(l))) continue;
    const hit = document.elementFromPoint(b.left + b.width / 2, b.top + Math.min(b.height / 2, 90)); if (!hit || !el.contains(hit)) continue;
    if (seen.some((s) => s.contains(el))) continue; seen.push(el);
    plates.push({ id: el.tagName.toLowerCase() + '.' + String(el.className).trim().split(/\s+/).slice(0, 2).join('.'), top: b.top });
  }
  return { rail: rb ? rb.top : null, railShown, plates };
});

for (const [label, w, h] of SIZES)
  test(`every panel starts on the sidebar's top line — ${label} ${w}x${h}`, async ({ page }) => {
    test.setTimeout(240_000);
    await page.setViewportSize({ width: w, height: h });
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.addInitScript(() => {
      localStorage.setItem('ngw-theme', 'dark');
      if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
      localStorage.setItem('ngw-hostv2-last-event', 'ev-x-wanda'); localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
      localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
    });
    await page.clock.setFixedTime(new Date('2026-11-24T10:00:00'));
    await page.goto('?elegant=1&neu=1&theme=dark'); await settled(page);
    const go = page.locator('[data-neu-calm-go]'); if (await go.count()) await go.first().click();
    await page.waitForTimeout(800);
    await expect(page.locator('.stagewrap[data-shell="side"][data-rail="1"]'), 'premise: the side-rail stage').toHaveCount(1);
    const table = []; const failures = [];
    for (const s of SCREENS) {
      if (s.open || s.place) await page.locator('[data-shell-place]').first().click().then(() => page.waitForTimeout(400));
      if (s.place) await page.locator('[data-shell-place]').filter({ hasText: s.place }).first().click();
      else if (s.open) await openSectionByName(page, s.open, { timeout: 6000 });
      await page.waitForTimeout(1800);   // a plate can take ~1.3s to be drawn raised after its page opens
      const m = await measure(page);
      const held = s.held && !(s.notAt && s.notAt[label]);
      const tops = m.plates.map((p) => Math.round(p.top * 10) / 10);
      table.push(`${s.name.padEnd(10)} rail ${String(m.rail == null ? '-' : Math.round(m.rail)).padStart(4)}${m.railShown ? '    ' : ' (covered)'}  plates ${tops.join(', ') || 'none'}${held ? '' : '   [not held: ' + (s.why || s.notAt[label]) + ']'}`);
      if (process.env.PANEL_TOPS_SHOTS && ['Seats', 'Checklist', 'Calendar', 'Venue', 'Food', 'Money'].includes(s.name)) {
        fs.mkdirSync(OUT, { recursive: true });
        await page.screenshot({ path: path.join(OUT, `${process.env.PANEL_TOPS_SHOTS}-${s.name.toLowerCase()}-${w}.png`) });
      }
      if (!held || !m.railShown) continue;
      if (!tops.length && !(label === 'landscape' && ['Your plan', 'Calendar'].includes(s.name))) failures.push(`${s.name}: no plate found`);
      for (const t of tops) if (Math.abs(t - m.rail) > 1) failures.push(`${s.name}: a plate starts at ${t}, the sidebar at ${m.rail}`);
    }
    console.log(`TOPS ${label} ${w}x${h}\n` + table.map((r) => '  ' + r).join('\n'));
    expect(failures, 'every plate on the sidebar’s top line (within 1px)').toEqual([]);
  });

// A PHONE HELD SIDEWAYS (owner 12/27/2026): Money's two plates stand side by side only while each can have size.moneyPanelMin; with less room they
// stack, full width (src/neu-panel-top.css). Read from the words themselves, not their boxes, in both views: none broken inside a word, none past
// or cut at a side of its plate, none drawn over another. 932 and wider keeps two columns.
// A long cost name and a 4 or 5 digit price share a row only while both fit; else the price drops under the name (the phone included). Plan types read:
// the Wanda sample (Milestone Birthday), and made-up Wedding, The Cookout and Couples Trip plans with long categories and large costs.
const PANEL_MIN = JSON.parse(fs.readFileSync(new URL('../src/neuTokens.json', import.meta.url), 'utf8')).size.moneyPanelMin;
const TWO_FROM = 932;
const COSTS = [['Photographer', 11100], ['Entertainment', 4800], ['Transportation', 16300], ['Furniture rental and installation', 42500], ['Catering', 6300], ['Decorations', 1500]];
const longPlan = (id, type, extra = {}) => ({ id, name: `Long ${type}`, type, createdAt: '2026-10-01T10:00:00.000Z', date: '2027-03-20', guestMode: 'list', guestEstimate: 6, guestCountSource: 'host', guests: [], budget: [], timeline: [], venue: 'The Hall', venueAddress: '42 Elm Ct, Springfield, VA 22150', venueCity: 'Springfield, VA', totalBudget: 90000,
  vendors: COSTS.map(([category, cost], n) => ({ id: `v${n}`, name: `Example ${n}`, category, status: 'Booked', cost, depositPaid: true, depositAmt: 1000 })), ...extra });
const PLANS = [
  { id: 'ev-x-wanda', seen: 'Photoshoot' },
  { id: 'p-long-wed', seen: '$42,500', event: longPlan('p-long-wed', 'Wedding') },
  { id: 'p-long-cook', seen: '$42,500', event: longPlan('p-long-cook', 'The Cookout') },
  { id: 'p-long-trip', seen: '$42,500', event: longPlan('p-long-trip', 'Couples Trip', { endDate: '2027-03-25', isDestination: true }) },
];
const PHONE = [390, 844];
for (const plan of PLANS)
 for (const theme of ['dark', 'light'])
  for (const [w, h] of [[667, 375], [740, 360], [800, 360], [860, 430], [TWO_FROM, 430], PHONE])
    test(`Money's words stay whole in their plates — ${plan.id} ${theme} ${w}x${h}`, async ({ page }) => {
      const rail = w !== PHONE[0];
      test.setTimeout(240_000);
      await page.setViewportSize({ width: w, height: h });
      await page.emulateMedia({ colorScheme: theme });
      await page.addInitScript(([t, id, event]) => {
        localStorage.setItem('ngw-theme', t);
        if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
        if (event) localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([event]));
        localStorage.setItem('ngw-hostv2-last-event', id); localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
        localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
      }, [theme, plan.id, plan.event || null]);
      await page.clock.setFixedTime(new Date('2026-11-24T10:00:00'));
      await page.goto(`?elegant=1&neu=1&theme=${theme}`); await settled(page);
      const go = page.locator('[data-neu-calm-go]'); if (await go.count()) await go.first().click();
      await page.waitForTimeout(800);
      await expect(page.locator('.stagewrap[data-shell="side"][data-rail="1"]'), 'premise: the side-rail stage').toHaveCount(rail ? 1 : 0);
      await openSectionByName(page, 'Your money', { timeout: 6000 });
      const read = () => page.evaluate(() => {
        const cols = document.querySelector('.neu-vp-cols[data-vp="money"]');
        // the phone draws no columns: the whole page is read there
        const page = document.querySelector('.partpage[data-part="money"]');
        if (!page) return null;
        const plates = cols ? [...cols.querySelectorAll(':scope > .neu-vp-col')] : [page];
        const faults = []; let seen = '';
        for (const plate of plates) {
          const edge = plate.getBoundingClientRect(); const words = [];
          const walk = document.createTreeWalker(plate, NodeFilter.SHOW_TEXT);
          for (let t = walk.nextNode(); t; t = walk.nextNode()) {
            const el = t.parentElement; const box = el.getBoundingClientRect();
            if (getComputedStyle(el).visibility === 'hidden' || (box.width < 2 && getComputedStyle(el).overflowX !== 'visible')) continue;
            // a hyphen or a dash is a lawful place to break, so each side of one is its own word
            for (const m of t.data.matchAll(/[^\s\-\u2013\u2014]+/g)) {
              const range = document.createRange(); range.setStart(t, m.index); range.setEnd(t, m.index + m[0].length);
              const rects = [...range.getClientRects()].filter((r) => r.width > 0.5);
              if (!rects.length) continue;
              seen += ` ${m[0]}`;
              if (rects.length > 1) faults.push(`broken: "${m[0]}"`);
              let left = edge.left, right = edge.right;
              // a word past its own box is drawn into the space kept between it and its neighbor
              if (getComputedStyle(el).display !== 'inline') { left = Math.max(left, box.left); right = Math.min(right, box.right); }
              for (let p = el; p && p !== plate; p = p.parentElement) if (getComputedStyle(p).overflowX !== 'visible') { const q = p.getBoundingClientRect(); left = Math.max(left, q.left); right = Math.min(right, q.right); }
              for (const r of rects) { if (r.right > right + 1 || r.left < left - 1) faults.push(`out: "${m[0]}" ${Math.round(Math.max(r.right - right, left - r.left))}px`); words.push({ node: t, w: m[0], r }); }
            }
          }
          words.forEach((a, i) => words.slice(i + 1).forEach((b) => {
            if (a.node !== b.node && Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left) > 2 && Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top) > 4) faults.push(`over: "${a.w}" / "${b.w}"`);
          }));
        }
        if (!cols) return { faults, seen };
        const [a, b] = plates.map((e) => e.getBoundingClientRect());
        const all = cols.getBoundingClientRect().width; const gap = parseFloat(getComputedStyle(cols).columnGap) || 0;
        const name = document.querySelector('[data-screen-name]'); const rail = document.querySelector('.srail').getBoundingClientRect();
        return { faults, seen, all, gap, widths: [a.width, b.width], beside: b.left >= a.right - 1, under: b.top >= a.bottom - 1, firstTop: a.top - rail.top, named: !!name && plates[0].contains(name) };
      });
      await expect.poll(async () => !!(await read()), { message: 'premise: Money draws its page' }).toBe(true);
      if (rail) {
      await expect.poll(async () => { const m = await read(); return Math.abs(m.firstTop) <= 1 && m.named; }, { message: 'the first plate on the sidebar\u2019s top line, the screen\u2019s name inside it' }).toBe(true);
      const at = await read();
      const room = (at.all - at.gap) / 2 >= PANEL_MIN;
      if (w >= TWO_FROM) expect(at.beside, `two columns from ${TWO_FROM}`).toBe(true);
      expect({ beside: at.beside, under: at.under }, `side by side only while each plate can have ${PANEL_MIN}px (there are ${Math.round(at.all)})`).toEqual({ beside: room, under: !room });
      if (!room) for (const width of at.widths) expect(Math.abs(width - at.all), 'a stacked plate takes the full width').toBeLessThanOrEqual(1);
      }
      for (const view of ['The well', 'Line by line']) {
        const key = page.locator('[data-money-views] .neu-wv', { hasText: view });
        await key.click(); await expect(key).toHaveAttribute('aria-selected', 'true');
        await page.waitForTimeout(600);
        await expect.poll(async () => (await read()).faults, { message: `${view}: every word whole, inside its plate, over no other` }).toEqual([]);
        expect((await read()).seen, 'premise: the cost rows\u2019 words were read').toContain(plan.seen);
        if (process.env.PANEL_TOPS_SHOTS) await page.screenshot({ path: path.join(OUT, `${process.env.PANEL_TOPS_SHOTS}-money-${plan.id}-${theme}-${w}-${view.split(' ')[0]}.png`) });
      }
    });

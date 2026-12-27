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
  { name: 'Space', open: 'Space, seats', held: true },
  { name: 'Seats', open: 'Who sits', held: true },
  { name: 'Checklist', open: 'Your checklist', held: true },
  { name: 'Money', open: 'Your money', held: true },
  { name: 'Food', open: 'Food & supplies', held: true },
];
const OUT = path.join(process.cwd(), 'review-artifacts', 'panel-tops');

// Your money's two columns are plates by what they are, however narrow the screen held sideways makes them (129px at 667x375; 12/27/2026).
const MONEY_PLATES = '.neu-vp-cols[data-vp="money"] > .neu-vp-col';
const PAGE_EDGE_REACH = JSON.parse(fs.readFileSync(new URL('../src/neuTokens.json', import.meta.url), 'utf8')).size.pageEdgeReach;
const measure = (page) => page.evaluate((money) => {
  const rail = document.querySelector('.srail');
  const rb = rail ? rail.getBoundingClientRect() : null;
  let railShown = false;
  if (rb && rb.width) { const hit = document.elementFromPoint(rb.left + rb.width / 2, rb.top + 20); railShown = !!hit && rail.contains(hit); }
  const plates = []; const seen = [];
  for (const el of document.body.querySelectorAll('*')) {
    if (el.closest('.srail')) continue;
    const b = el.getBoundingClientRect(); if ((b.width < 240 && !el.matches(money)) || b.height < 100) continue;
    if (b.width >= innerWidth * 0.95 && b.height >= innerHeight * 0.95) continue;   // a sheet that covers the window is not a plate
    const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || cs.display === 'none' || cs.boxShadow === 'none') continue;
    // a plate is RAISED: at least one outer shadow layer (a carved well has only inset ones)
    if (!cs.boxShadow.split(/,\s(?=rgba?\()/).some((l) => !/\binset\b/.test(l))) continue;
    const hit = document.elementFromPoint(b.left + b.width / 2, b.top + Math.min(b.height / 2, 90)); if (!hit || !el.contains(hit)) continue;
    if (seen.some((s) => s.contains(el))) continue; seen.push(el);
    plates.push({ id: el.tagName.toLowerCase() + '.' + String(el.className).trim().split(/\s+/).slice(0, 2).join('.'), top: b.top });
  }
  return { rail: rb ? rb.top : null, railShown, plates };
}, MONEY_PLATES);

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

// A SMALL SCREEN HELD SIDEWAYS (12/27/2026): Money's plates on the sidebar's top line, the screen's name inside the first one; and the name of Your
// plan stays at the page's left edge at 960x540 (a narrower idea of "plate" had sent it to the right-hand column).
for (const [w, h] of [[667, 375], [740, 360], [800, 360], [860, 430], [960, 540]])
  test(`held sideways, the first plate and the screen's name — ${w}x${h}`, async ({ page }) => {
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
    const read = () => page.evaluate((money) => {
      const box = (e) => e && e.getBoundingClientRect(); const n = document.querySelector('[data-screen-name]'); const a = document.querySelector('.neu-vp-cols[data-vp="money"] > .neu-vp-a');
      const rail = box(document.querySelector('.srail'));
      // what each column draws past its own sides (a part clipped by a box inside the column is not drawn there): it lies over the other plate
      const spill = [];
      for (const col of document.querySelectorAll(money)) {
        const c = box(col);
        for (const e of col.querySelectorAll('*')) {
          const r = box(e); const cs = getComputedStyle(e);
          if (r.width < 2 || r.height < 2 || cs.visibility === 'hidden' || e.closest('svg') !== null && e.tagName !== 'svg') continue;
          let l = r.left, rr = r.right;
          for (let p = e.parentElement; p && p !== col; p = p.parentElement) if (getComputedStyle(p).overflowX !== 'visible') { const q = box(p); l = Math.max(l, q.left); rr = Math.min(rr, q.right); }
          if (rr > l && (rr > c.right + 1 || l < c.left - 1)) spill.push(`${e.tagName.toLowerCase()}.${String(e.getAttribute('class') || '').split(' ')[0]} "${(e.textContent || '').trim().slice(0, 24)}" ${Math.round(Math.max(rr - c.right, c.left - l))}px`);
        }
      }
      // two lines of words drawn over each other inside a plate (a row too narrow for its name beside its figure)
      const over = [];
      for (const col of document.querySelectorAll(money)) {
        const lines = []; const walk = document.createTreeWalker(col, NodeFilter.SHOW_TEXT);
        for (let t = walk.nextNode(); t; t = walk.nextNode()) {
          const cs = getComputedStyle(t.parentElement);
          if (!t.data.trim() || cs.visibility === 'hidden' || t.parentElement.closest('svg') || (box(t.parentElement).width < 2 && cs.overflowX !== 'visible')) continue;
          const range = document.createRange(); range.selectNodeContents(t);
          for (const r of range.getClientRects()) if (r.width > 1) lines.push({ n: t, t: t.data.trim().slice(0, 20), r });
        }
        lines.forEach((a, i) => lines.slice(i + 1).forEach((b) => {
          if (a.n !== b.n && Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left) > 2 && Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top) > 4) over.push(`"${a.t}" over "${b.t}"`);
        }));
      }
      return { over, spill, railTop: rail.top, railRight: rail.right, tops: [...document.querySelectorAll(money)].map((e) => box(e).top), name: n && box(n).left, inFirst: !!(n && a && a.contains(n)), whole: !!n && n.scrollWidth <= n.clientWidth + 1 };
    }, MONEY_PLATES);
    await openSectionByName(page, 'Your money', { timeout: 6000 });
    await expect.poll(async () => (await read()).tops.length, { message: 'premise: Money draws its two plates' }).toBe(2);
    await expect.poll(async () => { const m = await read(); return m.tops.every((t) => Math.abs(t - m.railTop) <= 1) && m.inFirst && m.whole; }, { message: 'both plates on the sidebar\u2019s top line, the whole name inside the first' }).toBe(true);
    await expect.poll(async () => (await read()).spill, { message: 'each column draws inside its own plate' }).toEqual([]);
    await expect.poll(async () => (await read()).over, { message: 'no words drawn over words' }).toEqual([]);
    if (process.env.PANEL_TOPS_SHOTS) await page.screenshot({ path: path.join(OUT, `${process.env.PANEL_TOPS_SHOTS}-money-${w}.png`) });
    if (w === 960) {
      await page.locator('[data-shell-place]').filter({ hasText: 'Your plan' }).first().click();
      await page.waitForTimeout(1800);
      await expect.poll(async () => { const m = await read(); return m.name != null && m.name - m.railRight < PAGE_EDGE_REACH; }, { message: 'Your plan\u2019s name is at the page\u2019s left edge' }).toBe(true);
    }
  });

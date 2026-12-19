// ─── ONE TOP FOR EVERY PANEL (owner 12/18/2026: "inconsistent panel edges at the top of screens for desktop, landscape and wide") ───
// The rule (neu-panel-top.css): on the side-rail stage every content plate starts on the sidebar's own top line, the stage's top padding
// (--neu-panel-top). Measured here with getBoundingClientRect at three stage sizes, in dark: the sidebar's top, then the top of every
// top-level plate (a raised box 240x100 or bigger that is on screen and not inside another plate), on ten screens:
//   Next step, Your plan, Calendar, Guests, Venue, Space & helpers, Seats, Checklist, Money, Food.
// Every screen is held to the line, Next step and Guests included (owner 12/19/2026, "the top panels did not all land"): Next step's plan-parts bar is the first row of
// its question's plate (the owner's 12/17/2026 "the bar sits over the card" is reversed), and the guests kit's "Planning for N" line follows its question's plate instead of leading it.
// Dark at three sizes, and light at 1440 and 1920 (the three width and gutter specs and this one all forced dark before).
// At 860x430 Your plan and the Calendar are drawn without raised plates (a window-wide sheet), so only the sidebar is measured there.
// Venue at 860x430 draws its own “step 3 of 4” line over the plate; measured and printed, not held.
// Where a sheet covers the whole stage and so the sidebar (Calendar at 860x430) there is no line to hold it to: printed, not asserted.
// The plan is the Wanda sample (made-up people, nothing sent). Table of every top: the test's output. Shots when PANEL_TOPS_SHOTS=<label>:
// review-artifacts/panel-tops/<label>-<screen>-<width>.png
// SELF-PINNED (playwright.config.mjs): it sets its own three sizes.
import fs from 'node:fs';
import path from 'node:path';
import { test, expect, settled, openSectionByName } from './fixtures.mjs';

const SIZES = [['desktop', 1440, 900, 'dark'], ['landscape', 860, 430, 'dark'], ['wide', 1920, 1080, 'dark'], ['desktop-light', 1440, 900, 'light'], ['wide-light', 1920, 1080, 'light']];
const SCREENS = [
  { name: 'Next step', open: null, held: true },
  { name: 'Your plan', place: 'Your plan', held: true },
  { name: 'Calendar', open: 'Calendar', held: true },
  { name: 'Guests', open: 'Guests', held: true },
  { name: 'Venue', open: 'Venue', held: true, notAt: { landscape: 'the page’s own “step 3 of 4” line sits over its plate at this size' } },
  { name: 'Space', open: 'Space, seats', held: true },
  { name: 'Seats', open: 'Who sits', held: true },
  { name: 'Checklist', open: 'Your checklist', held: true },
  { name: 'Money', open: 'Your money', held: true },
  { name: 'Food', open: 'Food, drinks', held: true },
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

for (const [label, w, h, theme] of SIZES)
  test(`every panel starts on the sidebar's top line — ${label} ${w}x${h} ${theme}`, async ({ page }) => {
    test.setTimeout(240_000);
    await page.setViewportSize({ width: w, height: h });
    await page.emulateMedia({ colorScheme: theme });
    await page.addInitScript((th) => {
      localStorage.setItem('ngw-theme', th);
      if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
      localStorage.setItem('ngw-hostv2-last-event', 'ev-x-wanda'); localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
      localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
    }, theme);
    await page.clock.setFixedTime(new Date('2026-11-24T10:00:00'));
    await page.goto('?elegant=1&neu=1&theme=' + theme); await settled(page);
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
      if (process.env.PANEL_TOPS_SHOTS && ['Seats', 'Checklist', 'Calendar', 'Venue', 'Food', 'Money', 'Next step', 'Guests'].includes(s.name)) {
        fs.mkdirSync(OUT, { recursive: true });
        await page.screenshot({ path: path.join(OUT, `${process.env.PANEL_TOPS_SHOTS}-${s.name.toLowerCase().replace(/\W+/g, '')}-${w}-${theme}.png`) });
      }
      if (!held || !m.railShown) continue;
      if (!tops.length && !(label === 'landscape' && ['Your plan', 'Calendar'].includes(s.name))) failures.push(`${s.name}: no plate found`);
      for (const t of tops) if (Math.abs(t - m.rail) > 1) failures.push(`${s.name}: a plate starts at ${t}, the sidebar at ${m.rail}`);
    }
    console.log(`TOPS ${label} ${w}x${h} ${theme}\n` + table.map((r) => '  ' + r).join('\n'));
    expect(failures, 'every plate on the sidebar’s top line (within 1px)').toEqual([]);
  });

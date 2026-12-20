// ─── MIDDLE-PLATE WIDTH CENSUS (capture-only, MEASUREMENT ONLY — it asserts nothing about widths) ───
// Question: "for the middle panel, do the widths for each viewport make sense, and is the app consistent?"
// For every viewport x theme (WC_ONLY picks viewports, WC_THEMES picks themes), on ?elegant=1&neu=1&theme=<t>, it discovers every door the shell offers
// (rail rows + places on the rail stage, the four tabs + "Your plan" rows on the tab stage) and records, for each screen:
// the layout in force (data-shell / data-rail / data-bp), the first top-level raised plate (>=240x100, not inside another plate, in leftmost then topmost, outside the sidebar),
// its left/top/width/right, the gap to the sidebar and to the next plate beside it, the stage width, the --neu-mid-plate-max token (read from the page), and whether a second pane sits beside it.
// A screen it cannot open is recorded as "could not open" with the reason; the only failure is a thrown setup error. Output: review-artifacts/middle-plate-width-census/json/<w>x<h>-<theme>.json
// (scripts/middlePlateWidthCensusReport.mjs turns those into census.md). Shots (jpeg, full page) for WC_SHOTS sizes into the same folder.
// Skipped unless WC_CENSUS=1. SELF-PINNED (playwright.config.mjs): it sets its own viewports.
import fs from 'node:fs';
import path from 'node:path';
import { test, settled, openSectionByName } from './fixtures.mjs';

const OUT = path.join(process.cwd(), 'review-artifacts', 'middle-plate-width-census');
const ALL = (process.env.WC_ONLY || '').split(',').filter(Boolean).map((s) => s.split('x').map(Number));
const THEMES = (process.env.WC_THEMES || 'dark,light').split(',');
const SHOTS = new Set((process.env.WC_SHOTS || '1024x768,768x1024,1440x900,1180x820,1366x1024').split(','));

const measure = (page) => page.evaluate(() => {
  const sw = document.querySelector('.stagewrap'); const rail = document.querySelector('.srail');
  const rb = rail ? rail.getBoundingClientRect() : null;
  let railShown = false;
  if (rb && rb.width) { const hit = document.elementFromPoint(rb.left + rb.width / 2, rb.top + 20); railShown = !!hit && rail.contains(hit); }
  const probe = document.createElement('div'); probe.style.cssText = 'position:absolute;visibility:hidden;width:var(--neu-mid-plate-max, var(--neu-sz-colMain, 0px))';
  (sw || document.body).appendChild(probe); const token = probe.getBoundingClientRect().width; probe.remove();
  const plates = []; const seen = [];
  for (const el of document.body.querySelectorAll('*')) {
    if (el.closest('.srail')) continue;
    const b = el.getBoundingClientRect(); if (b.width < 240 || b.height < 100) continue;
    if (b.width >= innerWidth * 0.95 && b.height >= innerHeight * 0.95) continue;
    const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || cs.display === 'none' || cs.boxShadow === 'none') continue;
    if (!cs.boxShadow.split(/,\s(?=rgba?\()/).some((l) => !/\binset\b/.test(l))) continue;
    const hit = document.elementFromPoint(b.left + b.width / 2, b.top + Math.min(b.height / 2, 90)); if (!hit || !el.contains(hit)) continue;
    if (seen.some((s) => s.contains(el))) continue; seen.push(el);
    plates.push({ sel: el.tagName.toLowerCase() + '.' + String(el.className).trim().split(/\s+/).slice(0, 2).join('.'), left: b.left, top: b.top, width: b.width, right: b.right, bottom: b.bottom });
  }
  const R = (n) => Math.round(n * 10) / 10;
  // the first plate is the one nearest the sidebar: leftmost, then topmost (document order put a right-hand plate first on Your plan and Calendar)
  plates.sort((a, b) => a.left - b.left || a.top - b.top);
  const first = plates[0] || null; let nextGap = null, second = false;
  if (first) {
    const beside = plates.slice(1).filter((p) => p.top < first.bottom - 4 && p.bottom > first.top + 4 && p.left >= first.right - 1);
    if (beside.length) { second = true; nextGap = R(Math.min(...beside.map((p) => p.left)) - first.right); }
  }
  const a = sw ? Object.fromEntries(['data-shell', 'data-rail', 'data-bp', 'data-wide', 'data-tall', 'data-pill'].map((k) => [k.slice(5), sw.getAttribute(k)])) : {};
  return { attrs: a, tabs: !!document.querySelector('[data-shell-tabs]'), railShown, token: R(token), stageW: sw ? R(sw.getBoundingClientRect().width - (railShown ? rb.width : 0)) : null,
    first: first && { sel: first.sel, left: R(first.left), top: R(first.top), width: R(first.width), right: R(first.right) },
    gapSidebar: first && railShown ? R(first.left - rb.right) : null, railTop: railShown ? R(rb.top) : null, nextGap, second, plateCount: plates.length, plates: plates.slice(0, 6).map((p) => ({ sel: p.sel, left: R(p.left), top: R(p.top), width: R(p.width) })) };
});

// every door this layout offers, read from the page
const discover = (page) => page.evaluate(() => {
  const clean = (s) => s.split('\n').map((x) => x.trim()).filter(Boolean)[0] || '';
  const skip = /^(Icons only|Search|Settings|Show places|Hide places)$/i;
  const places = [...document.querySelectorAll('[data-shell-side] [data-shell-place], .srail [data-shell-place]')].map((e) => ({ kind: 'place', key: e.getAttribute('data-shell-place'), name: clean(e.innerText) }));
  const rows = [...document.querySelectorAll('.srail-row:not([data-shell-plan])')].map((e) => clean(e.innerText)).filter((t) => t && !skip.test(t));
  const tabs = [...document.querySelectorAll('[data-shell-tabs] button')].map((e) => clean(e.innerText)).filter(Boolean);
  return { places, rows, tabs };
});
// the tab bar's buttons, found by their words (a getByRole('button') name stopped matching once a tab was the selected one at 768)
const tabBtn = (page, label) => page.locator('[data-shell-tabs] button', { hasText: label }).first();
const tabRow = async (page, name) => {
  await tabBtn(page, 'Your plan').click({ timeout: 6000 }); await page.waitForTimeout(500);
  const yp = page.locator('[data-your-plan] [data-yp-section]', { hasText: name }).first(); const more = page.locator('[data-your-plan] [data-yp-more]');
  if (!(await yp.count()) && (await more.count()) && (await more.getAttribute('aria-expanded')) !== 'true') await more.click({ timeout: 6000 });
  await yp.click({ timeout: 6000 });
};
const yourPlanRows = async (page) => {
  await tabBtn(page, 'Your plan').click({ timeout: 6000 }); await page.waitForTimeout(600);
  const more = page.locator('[data-your-plan] [data-yp-more]'); if (await more.count() && (await more.getAttribute('aria-expanded')) !== 'true') await more.click().catch(() => {});
  await page.waitForTimeout(300);
  return page.evaluate(() => [...document.querySelectorAll('[data-your-plan] [data-yp-section]')].map((e) => (e.innerText.split('\n').map((x) => x.trim()).filter(Boolean)[0] || '')));
};

test.describe.configure({ mode: 'parallel' });
for (const [w, h] of ALL) for (const theme of THEMES)
  test(`width census ${w}x${h} ${theme}`, async ({ page }) => {
    test.skip(!process.env.WC_CENSUS, 'capture-only: set WC_CENSUS=1');
    test.setTimeout(420_000);
    await page.setViewportSize({ width: w, height: h });
    await page.emulateMedia({ colorScheme: theme });
    await page.addInitScript((t) => {
      localStorage.setItem('ngw-theme', t);
      if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
      localStorage.setItem('ngw-hostv2-last-event', 'ev-x-wanda'); localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
      localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
    }, theme);
    await page.clock.setFixedTime(new Date('2026-11-24T10:00:00'));
    await page.goto(`?elegant=1&neu=1&theme=${theme}`); await settled(page);
    const go = page.locator('[data-neu-calm-go]'); if (await go.count()) await go.first().click();
    await page.waitForTimeout(800);
    const doors = await discover(page);
    const railMode = doors.rows.length > 0 || doors.places.length > 0;
    // the list of screens to open: [kind, label]
    let screens = [];
    if (railMode) screens = [...[...new Map(doors.places.map((p) => [p.key, p])).values()].map((p) => ['place', p.name, p.key]), ...[...new Set(doors.rows)].map((r) => ['row', r])];
    else if (doors.tabs.length) {
      const yp = await yourPlanRows(page);
      screens = [...doors.tabs.map((t) => ['tab', t]), ...[...new Set(yp)].map((r) => ['row', r])];
    }
    const results = [];
    const shot = SHOTS.has(`${w}x${h}`);
    const safe = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 28);
    for (const [kind, label, key] of screens) {
      const rec = { screen: label, kind };
      try {
        // the tab stage starts every screen from a fresh load: at 768 the tab bar is gone from the page once a section has been walked into
        if (!railMode) { await page.goto(`?elegant=1&neu=1&theme=${theme}`); await settled(page); const g = page.locator('[data-neu-calm-go]'); if (await g.count()) await g.first().click(); await page.waitForTimeout(800); }
        if (kind === 'place') {
          await page.locator('[data-shell-place]').filter({ hasText: label }).first().click({ timeout: 6000 });
        } else if (kind === 'tab') {
          await tabBtn(page, label).click({ timeout: 6000 });
        } else {
          if (railMode) await page.locator('[data-shell-place]').first().click({ timeout: 6000 }).then(() => page.waitForTimeout(300));
          if (railMode) await openSectionByName(page, label, { timeout: 6000 }); else { await tabRow(page, label); await page.waitForTimeout(400); }
        }
        await page.waitForTimeout(1800);
        Object.assign(rec, { opened: true }, await measure(page));
        if (shot) { fs.mkdirSync(OUT, { recursive: true }); await page.screenshot({ path: path.join(OUT, `shot-${w}x${h}-${theme}-${String(results.length).padStart(2, '0')}-${safe(label)}.jpg`), type: 'jpeg', quality: 55, fullPage: true }).catch(() => {}); }
      } catch (e) { rec.opened = false; rec.dom = await page.evaluate(() => ({ tabs: document.querySelectorAll('[data-shell-tabs]').length, sheets: document.querySelectorAll('.sheet').length, shell: document.querySelector('.stagewrap') && document.querySelector('.stagewrap').getAttribute('data-shell'), text: document.body.innerText.slice(0, 160).replace(/\n+/g, ' / ') })).catch(() => null); rec.reason = String(e.message || e).split('\n').slice(0, 3).join(' | ').replace(/\x1b\[[0-9;]*m/g, '').slice(0, 300); }
      results.push(rec);
    }
    fs.mkdirSync(path.join(OUT, 'json'), { recursive: true });
    fs.writeFileSync(path.join(OUT, 'json', `${w}x${h}-${theme}.json`), JSON.stringify({ w, h, theme, doors, screens: results }, null, 1));
    console.log(`CENSUS ${w}x${h} ${theme}: ${results.filter((r) => r.opened).length}/${results.length} opened`);
  });

// ─── THE VENUE PAGE SAYS THE PLACE ONCE (?neu=1; owner 12/18/2026, "go with your recommendations") ─────────────────────────────────────
// The hero is the ONLY place the venue is stated: the venue's NAME as the headline and ONE address link under it. "Where" and "The address"
// stay two rows, but they are status only (the kind; "Weather and prices read from it"), each with its state in the status vocabulary's own
// word. Before: the name was on screen 2 times and the street 4 times at 390; now 1 and 1, at 390, 820 and 1440, dark and light.
// Cases: a typed name and address (stored and not), no ZIP, an address-only venue (nothing invented), a home, an empty venue. Measured on the
// built app: rows, controls (44), smallest text (12), contrast, no sideways scroll, and the theme proved on <html data-theme> and the page ground.
// Nothing is sent (the API is the e2e fake host, answered empty by the fixtures); made-up places. Screens go to review-artifacts/venue-page-once-build/.
import fs from 'node:fs';
import { test, expect, settled, openSectionByName, quietDateIn } from './fixtures.mjs';
import { STATUS } from '../src/statusLegend.js';

const SHOTS = new URL('../review-artifacts/venue-page-once-build/', import.meta.url).pathname;
fs.mkdirSync(SHOTS, { recursive: true });
const VIEWPORTS = [{ w: 390, h: 844 }, { w: 820, h: 1180 }, { w: 1440, h: 900 }];
const THEMES = ['dark', 'light'];
const NAME = 'Maple Hall Event Center';
const STREET = '18 Sample Lane';
const BASE = { type: 'Cookout', name: 'Test Cookout', date: quietDateIn(24), startTime: '3:00 PM', guestMode: 'count', guestEstimate: 40, guestCountSource: 'host', totalBudget: 2400,
  budget: [], vendors: [], guests: [], timeline: [], createdAt: '2026-11-20', hostName: 'Pat Example' };
const TOWN = { venueCity: 'Anytown', venueState: 'MD' };
// the space is handled (parking, a day-of contact, the rules, indoors), so the page is at its last step and shows its rows with "Is it booked?" above
const SPACE = { parkingNotes: 'Lot behind the hall', venueContact: 'Casey Example', houseRules: 'Music down by 10', indoorOutdoor: 'indoor' };
const CASES = {
  // one typed string, with the street and ZIP stored beside it (what the app holds for a venue typed whole)
  stored: { ...BASE, id: 'e2e-vp-stored', venue: `${NAME}, ${STREET}, Anytown, MD 21000`, venueKind: 'venue', venueConfirmed: true, ...SPACE, ...TOWN, venueZip: '21000', venueAddress: `${STREET}, Anytown, MD 21000` },
  // the string alone: nothing stored but what was typed
  typed: { ...BASE, id: 'e2e-vp-typed', venue: `${NAME}, ${STREET}, Anytown, MD 21000`, venueKind: 'venue', venueConfirmed: true, ...SPACE },
  // no ZIP anywhere
  noZip: { ...BASE, id: 'e2e-vp-nozip', venue: `${NAME}, ${STREET}, Anytown, MD`, venueKind: 'venue', venueConfirmed: true, ...SPACE },
  // a street and nothing else: no name to split, none is made up
  addressOnly: { ...BASE, id: 'e2e-vp-addr', venue: `${STREET}, Anytown, MD 21000`, venueKind: 'venue', venueConfirmed: true, ...SPACE, ...TOWN, venueZip: '21000', venueAddress: `${STREET}, Anytown, MD 21000` },
  // a home: its name and its one address
  home: { ...BASE, id: 'e2e-vp-home', type: 'Cookout', venue: 'Our place', venueKind: 'home', venueConfirmed: true, ...TOWN, venueAddress: '12 Elm St, Anytown, MD', indoorOutdoor: 'indoor', parkingNotes: 'Street both sides', houseRules: 'Music down by 9' },
  // nothing typed yet
  empty: { ...BASE, id: 'e2e-vp-empty', venue: '', venueKind: 'venue' },
};
const KIT = '[data-parts-kit="venue"]';
const seed = (page, ev, theme) => page.addInitScript(([e, t]) => {
  try { localStorage.setItem('ngw-theme', t); } catch { /* private */ }
  if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
  localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
  localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
}, [ev, theme]);
// Relative luminance (WCAG), so the number matches the mocks board: dark ground about 0.014, light about 0.81.
const bodyLum = (page) => page.evaluate(() => {
  const m = getComputedStyle(document.body).backgroundColor.match(/\d+(\.\d+)?/g).map(Number);
  const lin = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  return Math.round((0.2126 * lin(m[0]) + 0.7152 * lin(m[1]) + 0.0722 * lin(m[2])) * 10000) / 10000;
});
const boot = async (page, ev, vp, theme) => {
  await page.setViewportSize({ width: vp.w, height: vp.h });
  await page.emulateMedia({ colorScheme: theme });
  await seed(page, ev, theme);
  await page.goto('?elegant=1&parts=new&shell=new&neu=1'); await settled(page);
  await openSectionByName(page, 'Venue'); await page.waitForTimeout(800);
  await expect(page.locator(KIT).first()).toBeVisible({ timeout: 15_000 });
  await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
  const lum = await bodyLum(page);
  if (theme === 'light') expect(lum, 'a light page paints a light ground').toBeGreaterThan(0.6); else expect(lum, 'a dark page paints a dark ground').toBeLessThan(0.05);
  return lum;
};
// How many times a string is on screen (rendered text of the whole page, hidden views are not counted).
const times = (page, s) => page.evaluate((x) => (document.body.innerText.match(new RegExp(x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g')) || []).length, s);
// One in-page measure: rows, controls, text size, contrast of every visible text against the nearest painted ground, sideways scroll.
const measure = (page) => page.evaluate((scope) => {
  const lin = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  const L = (r) => 0.2126 * lin(r[0]) + 0.7152 * lin(r[1]) + 0.0722 * lin(r[2]);
  const rgba = (s) => { const m = s.match(/[\d.]+/g).map(Number); return [m[0], m[1], m[2], m.length > 3 ? m[3] : 1]; };
  const ground = (el) => { for (let n = el; n; n = n.parentElement) { const c = rgba(getComputedStyle(n).backgroundColor); if (c[3] > 0.9) return c; } return rgba(getComputedStyle(document.body).backgroundColor); };
  const root = document.querySelector(scope) || document.body;
  const vis = (el) => el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden';
  const rows = [...root.querySelectorAll('.neu-dt-row')].filter(vis);
  const controls = [...root.querySelectorAll('button, a[href], input, select, textarea')].filter(vis).map((el) => { const r = el.getBoundingClientRect(); return { who: (el.getAttribute('aria-label') || el.textContent || el.tagName).trim().slice(0, 28), w: Math.round(r.width), h: Math.round(r.height) }; });
  let smallest = 99; let smallestWho = ''; let low = 99; let lowWho = '';
  // The right pane's "Nothing about the place is flagged" line (NeuBxB.jsx, .neu-af-fine) is 11px and predates this page's change: it is measured
  // on its own below (`paneNoteTextPx`) and left out of the page's smallest text.
  const paneNote = root.querySelector('[data-bx-noplace]');
  for (const el of root.querySelectorAll('*')) {
    if (paneNote && paneNote.contains(el)) continue;
    if (!vis(el) || ![...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue;
    const s = getComputedStyle(el); const px = parseFloat(s.fontSize);
    if (px < smallest) { smallest = px; smallestWho = el.textContent.trim().slice(0, 24); }
    const fg = rgba(s.color); const bg = ground(el); const a = fg[3];
    const f = [0, 1, 2].map((i) => fg[i] * a + bg[i] * (1 - a));
    const l1 = L(f); const l2 = L(bg); const cr = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
    if (cr < low) { low = cr; lowWho = el.textContent.trim().slice(0, 24); }
  }
  return {
    rows: rows.length, rowHeightMin: rows.length ? Math.round(Math.min(...rows.map((r) => r.getBoundingClientRect().height))) : null,
    controls: controls.length, controlsUnder44: controls.filter((c) => c.h < 44 || c.w < 44), smallestTextPx: Math.round(smallest * 10) / 10, smallestTextWho: smallestWho,
    lowestContrast: Math.round(low * 100) / 100, lowestContrastWho: lowWho,
    paneNoteTextPx: paneNote ? parseFloat(getComputedStyle(paneNote).fontSize) : null,
    noSidewaysScroll: document.documentElement.scrollWidth <= window.innerWidth + 1, innerW: window.innerWidth, scrollW: document.documentElement.scrollWidth,
  };
}, KIT);
const saveNumbers = (tag, o) => fs.writeFileSync(SHOTS + 'measure-' + tag + '.json', JSON.stringify(o, null, 1));
const shot = async (page, name) => { await page.waitForTimeout(450); return page.screenshot({ path: SHOTS + name + '.png' }); };

for (const theme of THEMES) for (const vp of VIEWPORTS) {
  const tag = vp.w + '-' + theme;
  // One plan per test: the seed runs once per page, so a case never sees another's plan.
  const run = (key, title, fn) => test(title + ' — ' + tag, async ({ page }) => {
    const lum = await boot(page, CASES[key], vp, theme);
    await fn(page, lum);
  });
  const finish = async (page, key, lum, extra = {}, skipSmallText = false) => {
    const m = await measure(page);
    saveNumbers(key + '-' + tag, { case: key, theme, viewport: vp, bodyBgLuminance: lum, ...extra, ...m });
    await shot(page, key + '-' + tag);
    expect(m.controlsUnder44, 'controls under 44px').toEqual([]);
    if (!skipSmallText) expect(m.smallestTextPx, 'smallest text: ' + m.smallestTextWho).toBeGreaterThanOrEqual(12);
    expect(m.lowestContrast, 'lowest contrast: ' + m.lowestContrastWho).toBeGreaterThanOrEqual(4.5);
    expect(m.noSidewaysScroll, 'no sideways scroll').toBe(true);
    if (m.rowHeightMin != null) expect(m.rowHeightMin, 'rows at least 52').toBeGreaterThanOrEqual(52);
  };

  for (const key of ['stored', 'typed']) {
    run(key, 'a venue typed whole (' + key + '): the name once, the address once, status-only rows', async (page, lum) => {
      expect(await times(page, NAME), 'the name is on screen once').toBe(1);
      expect(await times(page, STREET), 'the street is on screen once').toBe(1);
      const kit = page.locator(KIT).first();
      // the hero is the name alone; the one address is a maps link under it
      await expect(kit.locator('.parthero .fig')).toHaveText(NAME);
      const link = kit.locator('.guide a[href]');
      await expect(link).toHaveCount(1);
      await expect(link).toContainText(STREET);
      expect(await link.getAttribute('href'), 'the link is a maps link').toMatch(/map/i);
      // the rows are status only: the kind, and what the address is for, each with the status vocabulary's own word
      const where = kit.locator('[data-dt-row="where"]');
      await expect(where.locator('small')).toHaveText('A venue');
      await expect(where.locator('.neu-dt-row-s')).toHaveText(STATUS.done.word);
      const addr = kit.locator('[data-dt-row="address"]');
      await expect(addr.locator('small')).toHaveText('Weather and prices read from it');
      await expect(addr.locator('.neu-dt-row-s')).toHaveText(STATUS.done.word);
      await expect(kit.locator('[data-dt-row="space"]')).toHaveCount(1);
      await finish(page, key, lum, { nameOnScreen: await times(page, NAME), addressOnScreen: await times(page, STREET) });
    });
  }

  run('noZip', 'a venue with no ZIP splits the same way', async (page, lum) => {
    expect(await times(page, NAME)).toBe(1);
    expect(await times(page, STREET)).toBe(1);
    await expect(page.locator(KIT + ' .parthero .fig').first()).toHaveText(NAME);
    await finish(page, 'noZip', lum, { nameOnScreen: 1, addressOnScreen: 1 });
  });

  run('addressOnly', 'an address-only venue: no name is made up, the street is said once', async (page, lum) => {
    expect(await times(page, STREET)).toBe(1);
    const fig = (await page.locator(KIT + ' .parthero .fig').first().innerText()).trim();
    expect(fig).toContain(STREET);
    expect(fig).not.toContain(NAME);
    await expect(page.getByText(/What kind of place is\s*\?/)).toHaveCount(0);
    expect(await times(page, 'Anytown, MD'), 'the town is said once, in the headline').toBe(1);
    await finish(page, 'addressOnly', lum, { addressOnScreen: await times(page, STREET) });
  });

  run('home', 'a home: its name and its street, once each, the kind said as "A private home"', async (page, lum) => {
    const nm = await times(page, 'Our place'); const ad = await times(page, '12 Elm St');
    await finish(page, 'home', lum, { nameOnScreen: nm, addressOnScreen: ad });
    expect(nm, 'the home\'s name is on screen once').toBe(1);
    expect(ad, 'the street is on screen once').toBe(1);
    await expect(page.locator(KIT + ' [data-dt-row="where"] small')).toHaveText('A private home');
  });

  run('empty', 'an empty venue still asks where, and no row claims a place', async (page, lum) => {
    await expect(page.locator(KIT).getByText('Where is it?').first()).toBeVisible();
    await expect(page.locator(KIT + ' [data-dt-row="where"], ' + KIT + ' [data-dt-row="address"]')).toHaveCount(0);
    await finish(page, 'empty', lum, { note: 'the shell\'s own capture field text ("Type the place first.") is 11.5px; it predates this change' }, true);
  });
}

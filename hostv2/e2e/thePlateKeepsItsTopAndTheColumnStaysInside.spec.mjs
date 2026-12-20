// ─── THE FIRST PLATE KEEPS ITS TOP, THE CALENDAR COLUMN STAYS ON THE SCREEN (owner 12/19/2026, review of the tops slice) ───
// Moving Next step's plate and Guests' first card up to the sidebar's line must not cost them their shape:
//  - the plate's top is the sidebar's top, all four corners are rounded, and nothing covers or clips its top (the column that scrolls it starts at least a glow above it,
//    and no opaque page-colored band lies over it: the guest list's own 60px cover was one);
//  - Next step's Calendar column (and its + key) ends one stage inset (--neu-sp-stageY) inside the window and none of its text or keys is cut by a clipping box.
// 1280, 1440 and 1920, dark and light, the Wanda sample (made-up people). SELF-PINNED (playwright.config.mjs): it sets its own sizes.
import { test, expect, settled, openSectionByName } from './fixtures.mjs';
import fs from 'node:fs';
const TOK = JSON.parse(fs.readFileSync(new URL('../src/neuTokens.json', import.meta.url), 'utf8'));

const SIZES = [[1280, 720], [1440, 900], [1920, 1080]];
const SCREENS = [
  { name: 'Next step', open: null, plate: '.board[data-shell-view="next"] > .hero > .escreen' },
  { name: 'Guests', open: 'Guests', plate: '.gk[data-guests-kit] .view[data-view="guests"] .gk-card' },
];
const GLOW = 20;   // the raised plate's outer light shadow reaches this far (-10px -10px 20px in the depth look): the clip box must start at least this far above the plate

const read = (page, sel, calendar) => page.evaluate(({ sel, calendar }) => {
  const plate = document.querySelector(sel); if (!plate) return { error: 'no plate ' + sel };
  const pb = plate.getBoundingClientRect(); const cs = getComputedStyle(plate);
  const side = document.querySelector('.srail').getBoundingClientRect();
  const clips = []; for (let n = plate.parentElement; n && n !== document.body; n = n.parentElement) { const c = getComputedStyle(n); if (c.overflowY !== 'visible' || c.overflowX !== 'visible') { const b = n.getBoundingClientRect(); clips.push({ who: n.tagName + '.' + String(n.className).slice(0, 20), top: b.top, right: b.right, x: c.overflowX !== 'visible', y: c.overflowY !== 'visible' }); } }
  const covers = [];
  for (let n = plate; n && n !== document.body; n = n.parentElement) for (const ps of ['::before', '::after']) {
    const c = getComputedStyle(n, ps); if (c.content === 'none' || c.display === 'none' || !/absolute|fixed|sticky/.test(c.position)) continue;
    const a = (c.backgroundColor.match(/[\d.]+/g) || []).map(Number); if (!(a.length === 3 || a[3] > 0.5)) continue;
    const b = n.getBoundingClientRect(); const top = b.top + (parseFloat(c.top) || 0); const h = parseFloat(c.height) || 0;
    if (top <= pb.top + 1 && top + h > pb.top + 4) covers.push(String(n.className).slice(0, 20) + ps + ' ' + Math.round(top) + '-' + Math.round(top + h));
  }
  const q = plate.querySelector('.gk-q'); const nm = document.querySelector('.neu-screen-name');
  const out = { plateW: pb.width, plateL: pb.left, sideRight: side.right, qLeft: q ? q.getBoundingClientRect().left : null, nameLeft: nm ? nm.getBoundingClientRect().left : null, nameBottom: nm ? nm.getBoundingClientRect().bottom : null, qTop: q ? q.getBoundingClientRect().top : null, plateTop: pb.top, sideTop: side.top, radii: [cs.borderTopLeftRadius, cs.borderTopRightRadius, cs.borderBottomLeftRadius, cs.borderBottomRightRadius].map(parseFloat), clips, covers };
  if (calendar) {
    const rail = document.querySelector('#neu-vp-rail'); const rb = rail.getBoundingClientRect(); out.railRight = rb.right; out.vw = innerWidth;
    const add = rail.querySelector('.neu-vp-rail-add'); const ab = add.getBoundingClientRect(); out.addRight = ab.right;
    const hit = document.elementFromPoint(ab.right - 3, ab.top + ab.height / 2); out.addHit = !!hit && add.contains(hit);
    const cut = [];
    for (const el of rail.querySelectorAll('button, p, span, div, h2, h3')) {
      if (el.children.length && el.tagName !== 'BUTTON') continue;
      const b = el.getBoundingClientRect(); if (b.width < 4 || b.height < 4 || b.top > innerHeight) continue;
      for (let n = el.parentElement; n && n !== document.body; n = n.parentElement) { const c = getComputedStyle(n); if (c.overflowX !== 'visible') { const nb = n.getBoundingClientRect(); if (b.right > nb.right + 0.5) cut.push((el.textContent || el.className).trim().slice(0, 24) + ' ' + Math.round(b.right) + '>' + Math.round(nb.right)); break; } }
    }
    out.cut = cut.slice(0, 6);
  }
  return out;
}, { sel, calendar });

for (const [w, h] of SIZES) for (const theme of ['dark', 'light'])
  test(`the first plate keeps its top, the Calendar column stays inside — ${w}x${h} ${theme}`, async ({ page }) => {
    test.setTimeout(240_000);
    await page.setViewportSize({ width: w, height: h });
    await page.emulateMedia({ colorScheme: theme });
    await page.addInitScript((th) => { localStorage.setItem('ngw-theme', th);
      if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
      localStorage.setItem('ngw-hostv2-last-event', 'ev-x-wanda'); localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
      localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, theme);
    await page.clock.setFixedTime(new Date('2026-11-24T10:00:00'));
    await page.goto('?elegant=1&neu=1&theme=' + theme); await settled(page);
    const go = page.locator('[data-neu-calm-go]'); if (await go.count()) await go.first().click();
    await page.waitForTimeout(800);
    await expect(page.locator('.stagewrap[data-shell="side"][data-rail="1"]'), 'premise: the side-rail stage').toHaveCount(1);
    const bad = [];
    for (const s of SCREENS) {
      if (s.open) { await page.locator('[data-shell-place]').first().click().then(() => page.waitForTimeout(400)); await openSectionByName(page, s.open, { timeout: 6000 }); }
      await page.waitForTimeout(1800);
      const m = await read(page, s.plate, s.name === 'Next step');
      console.log(`SHAPE ${w}x${h} ${theme} ${s.name} ` + JSON.stringify(m));
      if (m.error) { bad.push(`${s.name}: ${m.error}`); continue; }
      if (Math.abs(m.plateTop - m.sideTop) > 1) bad.push(`${s.name}: the plate starts at ${m.plateTop}, the sidebar at ${m.sideTop}`);
      if (m.radii.some((r) => !(r > 0))) bad.push(`${s.name}: a corner is square ${JSON.stringify(m.radii)}`);
      for (const c of m.clips) if (c.y && m.plateTop - c.top < GLOW) bad.push(`${s.name}: ${c.who} clips ${Math.round(m.plateTop - c.top)}px above the plate (needs ${GLOW})`);
      if (m.covers.length) bad.push(`${s.name}: a page-colored band covers the plate's top ${JSON.stringify(m.covers)}`);
      if (s.name === 'Guests') {   // the one middle-plate rule (from 1280) and the one plate gutter
        if (Math.abs(m.plateW - TOK.size.colMain) > 1) bad.push(`Guests: the first plate is ${m.plateW} wide, the middle plate is ${TOK.size.colMain}`);
        if (Math.abs(m.plateL - m.sideRight - TOK.space.stageY) > 1) bad.push(`Guests: the plate is ${m.plateL - m.sideRight}px from the sidebar, the stage inset is ${TOK.space.stageY}`);
        if (m.qLeft - m.plateL < TOK.space.panePad - 1) bad.push(`Guests: the headline is ${m.qLeft - m.plateL}px inside the plate (plate padding ${TOK.space.panePad})`);
        if (Math.abs(m.nameLeft - m.qLeft) > 1) bad.push(`Guests: the name starts at ${m.nameLeft}, the headline at ${m.qLeft}`);
        if (m.qTop - m.nameBottom < TOK.space.gapRow - 1) bad.push(`Guests: the headline is ${m.qTop - m.nameBottom}px under the name (needs ${TOK.space.gapRow})`);
      }
      if (s.name === 'Next step') {
        const inset = TOK.space ? TOK.space.stageY : 32;
        if (m.vw - m.railRight < inset - 0.5) bad.push(`Calendar column ends ${m.vw - m.railRight}px from the window's edge (needs ${inset})`);
        if (!m.addHit) bad.push('the Calendar + key is cut at its right edge');
        if (m.cut.length) bad.push('Calendar text cut by a clipping box: ' + JSON.stringify(m.cut));
      }
    }
    expect(bad, 'plate top and Calendar column intact').toEqual([]);
  });

// ─── ON THE SIDE-RAIL STAGE: ONE SCREEN NAME, ON THE FIRST PLATE; NO "< Your plan"; NO TITLE OVER THE PLATES (owner 12/18/2026, option B) ───
// The sidebar is the way back and its lit key names where she is. So each screen opens its first plate with its own name (src/neuScreenName.js,
// ONE reader and ONE style, .neu-screen-name; a screen that is one sheet names itself in its #sheet-title, which wears the same type). The page's
// own title stays in the page, clipped, for a screen reader. The ⋯ menu sits in that first plate's top right, inside it, never on its edge.
// The rail is MEASURED at every size (the sidebar drawn on the page), not assumed. With a rail: exactly one visible screen name (no zero, no
// two), no Back, no visible page title, the ⋯ at least 6px inside its plate. With no rail (the phone, the tall iPad): Back and the title stay.
// YOUR PLAN (owner 12/29/2026): its name is its own title at the top of the column of keys (.yp-title), not a name on the first plate, and it is
// not said again in the right panel.
// SELF-PINNED (playwright.config.mjs). INVENTORY=1 prints the table and the problems and asserts nothing. Made-up plan (the Renna sample).
import { test, expect, settled, openSectionByName } from './fixtures.mjs';

// Every size is visited and the rail is MEASURED (the sidebar is on the page and drawn), not assumed.
const SIZES = [[1440, 900], [1920, 1080], [2560, 1440], [1366, 768], [1280, 720], [1180, 820], [1024, 768], [860, 430], [820, 1180], [768, 1024], [390, 844]];
const SCREENS = [
  ['Next step', 'place'], ['Your plan', 'place'], ['The Day', 'place'], ['After', 'place'],
  ['Date', 'Date & time'], ['Venue', 'Venue'], ['Guests', 'Guests & invite'], ['Food', 'Food & supplies'], ['Money', 'Your money'], ['Hiring', 'People you’re hiring'],
  ['Space', 'Space, seats'], ['Seats', 'Who sits'], ['Checklist', 'Your checklist'], ['Calendar', 'Calendar'], ['Calls', 'Calls to make'], ['Risks', 'What could go wrong'],
  ['Messages', 'Messages'], ['Split', 'Split the costs'], ['Make it yours', 'Make it yours'], ['Family', 'Share with family'], ['Co-hosts', 'Co-hosts'], ['Ask', 'Ask No'],
  ['Stuck', 'Feeling stuck?'], ['Settings', 'You & settings'],
];
const read = (page) => page.evaluate(() => {
  const shown = (el) => { if (el.closest('.srail')) return false; const r = el.getBoundingClientRect(); if (r.width < 4 || r.height < 4) return false; const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || cs.display === 'none' || parseFloat(cs.opacity) < 0.05) return false; for (let n = el; n; n = n.parentElement) { if (n.hasAttribute && (n.hasAttribute('inert') || n.getAttribute('aria-hidden') === 'true')) return false; } return r.bottom > 0 && r.top < innerHeight; };
  const backs = [...document.querySelectorAll('.backbtn, .sheet-back, .navbar button')].filter(shown).filter((e) => /^[‹<\s]*(Your plan|Back|Sections|Plan)/i.test((e.innerText || '').trim()) || e.classList.contains('backbtn') || e.classList.contains('sheet-back')).map((e) => (e.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 24));
  const titles = [...document.querySelectorAll('.view > .ltrow .lt, .view > h1.lt, .view > .lt')].filter(shown).map((e) => ({ t: (e.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 30), top: Math.round(e.getBoundingClientRect().top) }));
  const sheetTitles = [...document.querySelectorAll('#sheet-title')].filter(shown).map((e) => (e.innerText || '').trim().slice(0, 30));
  const rail = document.querySelector('.srail'); const rb = rail && rail.getBoundingClientRect();
  const plates = []; const plateBoxes = []; const seen = [];
  for (const el of document.body.querySelectorAll('*')) {
    if (el.closest('.srail')) continue; const b = el.getBoundingClientRect(); if (b.width < 240 || b.height < 100) continue;
    if (b.width >= innerWidth * 0.95 && b.height >= innerHeight * 0.95) continue;
    const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || cs.display === 'none' || cs.boxShadow === 'none') continue;
    if (!cs.boxShadow.split(/,\s(?=rgba?\()/).some((l) => !/\binset\b/.test(l))) continue;
    const hit = document.elementFromPoint(b.left + b.width / 2, b.top + Math.min(b.height / 2, 90)); if (!hit || !el.contains(hit)) continue;
    if (seen.some((s) => s.contains(el))) continue; seen.push(el); plates.push(Math.round(b.top)); plateBoxes.push({ l: b.left, t: b.top, r: b.right, b: b.bottom });
  }
  const names = [...document.querySelectorAll('[data-screen-name]')].filter(shown).map((e) => (e.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 30));
  // Your plan's own title is its screen name, on the side-rail plan board only, and only when a hit test finds it on top (it stays measurable behind a part page)
  let planTitle = false;
  for (const t of document.querySelectorAll('.stagewrap[data-shell="side"][data-rail="1"] .board[data-shell-view="plan"] .yp-title')) {
    if (!shown(t)) continue; const b = t.getBoundingClientRect(); const hit = document.elementFromPoint(b.left + Math.min(b.width / 2, 20), b.top + b.height / 2);
    if (hit && t.contains(hit)) { planTitle = true; names.push((t.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 30)); }
  }
  // the right panel does not say it again (the repeat check below skips a page with no named plate)
  const again = planTitle ? [...document.querySelectorAll('[data-dp-plate] *')].filter(shown).filter((e) => !e.children.length && /^your plan$/i.test((e.textContent || '').trim())).length : 0;
  const dots = [...document.querySelectorAll('.view > .ltrow :is(.ic, button)')].filter(shown).map((e) => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom }; });
  for (const h of document.querySelectorAll('[data-sn-host]')) { const b = h.getBoundingClientRect(); plateBoxes.push({ l: b.left, t: b.top, r: b.right, b: b.bottom }); }
  // the name once: no other visible text in the first plate's heading area is the name again, or starts "name ·"
  const dupes = []; const nm = (names[0] || '').toLowerCase();
  const host = document.querySelector('[data-sn-host]');
  if (nm && host) { const wk = document.createTreeWalker(host, NodeFilter.SHOW_TEXT); let k = 0; for (let n = wk.nextNode(); n && k < 8; n = wk.nextNode()) { const el = n.parentElement; const t = (n.nodeValue || '').replace(/\s+/g, ' ').trim().toLowerCase(); if (!el || !t || el.closest('[data-screen-name]') || !shown(el)) continue; k += 1; if (t === nm || t.startsWith(nm + ' ·')) dupes.push(t.slice(0, 40)); } }
  // the part's progress line is never above the first plate (it is the row under the screen's name inside it): the plate's top is the sidebar's top
  const above = [];
  if (rb && rb.width && plateBoxes.length) {
    const top = Math.min(...plateBoxes.map((q) => q.t));
    for (const el of document.body.querySelectorAll('*')) {
      if (el.closest('.srail') || el.children.length || !el.closest('.neu-dt-kick')) continue;   // the part's progress line (dots, the part's name, "3 of 4"): the one thing that sat over the plate
      const t = (el.textContent || '').replace(/\s+/g, ' ').trim(); if (!t) continue;
      const r = el.getBoundingClientRect(); if (r.width < 4 || r.height < 4 || r.left < rb.right - 1 || r.bottom > top + 1) continue;
      const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || cs.display === 'none' || parseFloat(cs.opacity) === 0) continue;
      above.push(t.slice(0, 40) + ' @' + Math.round(r.top));
    }
  }
  return { again, above, dupes, backs, titles, sheetTitles, names, dots, plateBoxes, plates, rail: rb && rb.width ? Math.round(rb.top) : null };
});
const boot = async (page, w, h) => {
  await page.setViewportSize({ width: w, height: h });
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.addInitScript(() => { localStorage.setItem('ngw-theme', 'dark'); if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
    localStorage.setItem('ngw-hostv2-last-event', 'ev-x-wanda'); localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); });
  await page.clock.setFixedTime(new Date('2026-11-24T10:00:00'));
  await page.goto('?elegant=1&neu=1&theme=dark'); await settled(page);
  const go = page.locator('[data-neu-calm-go]'); if (await go.count()) await go.first().click();
  await page.waitForTimeout(800);
};
// owner 12/26/2026 ("Approve the quiet iPad version"): upright there is no dock; a place is chosen from the side view the menu button slides in
const toPlace = async (page, name) => {
  const menu = page.locator('[data-shell-menu]');
  if (await menu.count()) { await menu.click({ timeout: 4000 }); await page.locator('[data-shell-place]').filter({ hasText: name }).first().click({ timeout: 4000 }); await page.waitForTimeout(350); return; }
  await page.locator('[data-shell-tabs]').getByRole('button', { name, exact: true }).click({ timeout: 4000 });
};
const visit = async (page, [name, how]) => {
  const pl = page.locator('[data-shell-place]');
  const rail = (await pl.count()) > 0 && await pl.first().isVisible();
  if (rail) { await pl.first().click(); await page.waitForTimeout(300); }
  if (how === 'place') {
    if (rail) await pl.filter({ hasText: name }).first().click({ timeout: 4000 });
    else await toPlace(page, name);
  } else if (rail) await openSectionByName(page, how, { timeout: 4000 });
  else {
    // no visible rail (the phone and the tall iPad): the way a host gets there is the tab, then the row on Your plan
    if (await page.locator('.sheet').count()) { await page.keyboard.press('Escape'); await page.waitForTimeout(250); }
    await toPlace(page, 'Your plan');
    const more = page.locator('[data-your-plan] [data-yp-more]');
    const row = page.locator('[data-your-plan] :is([data-yp-section], [data-yp-part])', { hasText: how }).first();
    if (!(await row.count()) && await more.count()) { await more.first().click(); await page.waitForTimeout(300); }
    await row.click({ timeout: 4000 });
  }
  await page.waitForTimeout(900);
};

for (const [w, h] of SIZES)
  test(`one screen name, Back only where there is no rail, the ⋯ inside its plate — ${w}x${h}`, async ({ page }) => {
    test.setTimeout(500_000);
    await boot(page, w, h);
    const railed = (await page.locator('.stagewrap[data-shell="side"][data-rail="1"] .srail').count()) > 0 && await page.locator('.srail').first().isVisible();
    const rows = []; const bad = []; let backs = 0; let titles = 0;
    for (const s of SCREENS) {
      let m;
      try { await visit(page, s); m = await read(page); } catch (e) { rows.push(`${s[0].padEnd(14)} not reachable here`); continue; }
      const seen = [...m.names, ...m.sheetTitles];
      rows.push(`${s[0].padEnd(14)} back ${m.backs.length ? JSON.stringify(m.backs) : '-'}  title ${m.titles.length ? JSON.stringify(m.titles) : '-'}  name ${JSON.stringify(seen)}  plates ${m.plates.join(',') || '-'}  rail ${m.rail}`);
      backs += m.backs.length; titles += m.titles.length;
      if (railed) {
        if (m.above.length) bad.push(`${s[0]}: visible above the first plate ${JSON.stringify(m.above)}`);
        if (m.backs.length) bad.push(`${s[0]}: Back visible ${JSON.stringify(m.backs)}`);
        if (m.titles.length) bad.push(`${s[0]}: page title visible over the plates ${JSON.stringify(m.titles)}`);
        if (seen.length === 0) bad.push(`${s[0]}: NO screen name visible`);
        if (m.dupes.length) bad.push(`${s[0]}: the name is said twice in the first plate ${JSON.stringify(m.dupes)}`);
        if (m.again) bad.push(`${s[0]}: "Your plan" said again in the right panel`);
        if (seen.length > 1) bad.push(`${s[0]}: screen name twice ${JSON.stringify(seen)}`);
        for (const d of m.dots) {
          const p = m.plateBoxes.find((q) => d.l >= q.l - 1 && d.r <= q.r + 1 && d.t >= q.t - 1 && d.b <= q.b + 1);
          if (!p) bad.push(`${s[0]}: the ⋯ is not inside a plate`);
          else if (d.l - p.l < 6 || p.r - d.r < 6 || d.t - p.t < 6) bad.push(`${s[0]}: the ⋯ is ${Math.round(d.l - p.l)}/${Math.round(p.r - d.r)}/${Math.round(d.t - p.t)}px from the plate's left/right/top edge (needs 6)`);
        }
      }
    }
    console.log(`INVENTORY ${w}x${h} rail=${railed}\n` + rows.map((r) => '  ' + r).join('\n'));
    console.log(`PROBLEMS ${w}x${h}: ` + (bad.length ? '\n  ' + bad.join('\n  ') : 'none'));
    if (process.env.INVENTORY) return;
    if (railed) expect(bad, 'the rail stage: exactly one screen name, no Back, no page title, the ⋯ inside its plate').toEqual([]);
    else { expect(backs, 'no rail: the phone and the tall iPad keep their Back').toBeGreaterThan(0); expect(titles, 'no rail: ... and their page titles').toBeGreaterThan(0); }
  });

// D5: Who sits where → "Open seating" sheet (List view), 18 confirmed fake guests. (a) mouse-drag Casey onto Table 1; (b) Playwright dragTo; (c) tap Robin, then tap Table 2.
// Reads each guest's stored .table (local plan only) and the table rows' text after each try.
const { open, section, state, build } = require('./lib.cjs'); const fs = require('fs');
(async () => { const theme = process.argv[2] || 'dark'; const w = +(process.argv[3] || 1194); const h = w < 600 ? 844 : 834;
  const ev = JSON.parse(fs.readFileSync(__dirname + '/plans/d4.json', 'utf8')); const { b, p } = await open({ ev, theme, w, h }); await section(p, 'seating');
  await p.locator('[data-parts-kit="seating"] [data-part-action]').click(); await p.waitForTimeout(1500);
  const sh = p.locator('.sheet[role=dialog]').last();
  const listOn = await sh.locator('button.chip', { hasText: 'List' }).evaluate((e) => e.className + ' aria-pressed=' + e.getAttribute('aria-pressed'));
  const tbl = (n) => sh.locator('button.frow', { hasText: 'Table ' + n }).first(); const guest = (nm) => sh.locator('.seat-tray .frow', { hasText: nm }).first();
  const stored = () => p.evaluate(() => Object.fromEntries(JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0].guests.filter((g) => g.table).map((g) => [g.name, g.table])));
  const tRows = () => sh.locator('button.frow', { hasText: /^Table/ }).evaluateAll((els) => els.map((e) => e.innerText.replace(/\s+/g, ' ')));
  const r = { listOn };
  // (a) mouse drag (pointer events with intermediate moves) from the lowest name still on screen to Table 1, both visible
  { await tbl(1).scrollIntoViewIfNeeded(); await p.waitForTimeout(300); const t = await tbl(1).boundingBox();
    const cand = await sh.locator('.seat-tray .frow').evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); return { n: e.innerText.trim().split('\n')[0], y: r.y, x: r.x, h: r.height }; }).filter((c) => c.y > 0 && c.y + c.h < innerHeight).pop());
    const g2 = cand; r.dragName = cand && cand.n;
    await p.mouse.move(g2.x + 40, g2.y + g2.h / 2); await p.mouse.down(); for (let i = 1; i <= 20; i++) { await p.mouse.move(g2.x + 40 + (t.x + 60 - g2.x - 40) * i / 20, g2.y + g2.h / 2 + (t.y + t.height / 2 - g2.y - g2.h / 2) * i / 20); await p.waitForTimeout(25); }
    r.ghostDuringDrag = await p.evaluate(() => !!document.querySelector('.seat-ghost')); await p.mouse.up(); await p.waitForTimeout(900);
    r.mouseDrag = { stored: await stored(), tables: await tRows(), from: [Math.round(g2.x), Math.round(g2.y)], to: [Math.round(t.x), Math.round(t.y)] }; }
  // (b) HTML5 dragTo
  { await guest('Avery Test').dragTo(tbl(1)).catch((e) => (r.dragToErr = e.message.slice(0, 80))); await p.waitForTimeout(900); r.dragTo = { stored: await stored(), tables: await tRows() }; }
  // (c) tap a name, then a table
  { await guest('Robin Test').click(); await p.waitForTimeout(600); const mid = await p.evaluate(() => { const s = [...document.querySelectorAll('.sheet[role=dialog]')].pop(); return s.innerText.replace(/\n+/g, ' | ').slice(0, 300); });
    await tbl(2).click(); await p.waitForTimeout(900); r.tapThenTable = { afterNameTap: mid, stored: await stored(), tables: await tRows(), top: await p.evaluate(() => { const s = [...document.querySelectorAll('.sheet[role=dialog]')].pop(); return s.innerText.replace(/\n+/g, ' | ').slice(0, 400); }) }; }
  await tbl(1).scrollIntoViewIfNeeded().catch(() => {}); const tb = await sh.boundingBox();
  await p.screenshot({ path: `D5-${theme}-${w}.png`, clip: { x: tb.x, y: Math.max(0, tb.y), width: tb.width, height: Math.min(h, tb.height) } });
  console.log(JSON.stringify({ build: (await build(p)).slice(0, 8), theme, w, ...r, errs: state.errs, sends: state.sends }, null, 1)); await b.close(); })();

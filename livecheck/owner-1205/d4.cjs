// D4: Space, seats & helpers (seed plan: 12 guests, 3 said yes). Read Tables row + Start to finish; follow Tables to Who sits where and look for a way to accept the estimate.
const { open, section, state, build } = require('./lib.cjs'); const fs = require('fs');
(async () => { const theme = process.argv[2] || 'dark'; const w = +(process.argv[3] || 1194); const h = w < 600 ? 844 : 834; const ev = JSON.parse(fs.readFileSync(__dirname + '/plans/d4.json', 'utf8')); const { b, p } = await open({ ev, theme, w, h }); await section(p, 'space');
  const kit = p.locator('[data-parts-kit="space"]');
  const fold = (await kit.locator('[data-path-fold] button').innerText().catch(() => '')).replace(/\s+/g, ' ');
  const trow = kit.locator('[data-part-rows="links"] > *', { hasText: 'Tables' }).first(); await trow.scrollIntoViewIfNeeded().catch(() => {});
  const tr = await trow.evaluate((el) => ({ text: el.innerText.replace(/\s+/g, ' '), html: el.outerHTML.slice(0, 300) })).catch((e) => ({ err: e.message.slice(0, 80) }));
  await kit.locator('[data-path-fold] button').click().catch(() => {}); await p.waitForTimeout(500);
  const steps = await kit.locator('[data-path] > *').evaluateAll((els) => els.map((el) => ({ t: el.innerText.replace(/\s+/g, ' '), cls: el.className, mark: (el.querySelector('.mark') || {}).className })));
  await kit.locator('[data-path] > *').last().scrollIntoViewIfNeeded().catch(() => {}); await p.waitForTimeout(300);
  { const pb = await kit.locator('[data-path]').boundingBox(); const fb = await kit.locator('[data-path-fold]').boundingBox();
    if (pb && fb) { const y0 = Math.max(0, fb.y - 10); const y1 = Math.min(h, pb.y + pb.height + 10); await p.screenshot({ path: `D4-${theme}-${w}.png`, clip: { x: Math.max(0, fb.x - 10), y: y0, width: Math.min(fb.width + 20, w - fb.x + 10), height: y1 - y0 } }); } }
  // follow Tables step → Who sits where; list every button there that mentions tables/estimate
  await kit.locator('[data-path] > [data-step="tables"]').click().catch(() => trow.click()); await p.waitForTimeout(1500);
  const seat = await p.evaluate(() => { const k = document.querySelector('[data-parts-kit="seating"]') || [...document.querySelectorAll('.sheet')].pop() || document.querySelector('main'); return { kit: k && (k.getAttribute('data-parts-kit') || k.className), text: k ? k.innerText.replace(/\n+/g, ' | ').slice(0, 900) : '', buttons: k ? [...k.querySelectorAll('button')].map((x) => x.innerText.replace(/\s+/g, ' ').trim()).filter(Boolean).slice(0, 40) : [] }; });
  // Tap the page's own 'Set the tables' (a local-only write) and re-read whether the step is done, without changing the count.
  const setBtn = p.locator('[data-parts-kit="seating"] [data-part-action]'); let afterSet = null;
  if (await setBtn.isVisible().catch(() => false)) { const lbl = await setBtn.innerText(); await setBtn.click(); await p.waitForTimeout(1200);
    afterSet = { tapped: lbl, after: await p.evaluate(() => { const k = document.querySelector('[data-parts-kit="seating"]') || [...document.querySelectorAll('.sheet')].pop(); return k ? k.innerText.replace(/\n+/g, ' | ').slice(0, 600) : 'none'; }), stored: await p.evaluate(() => { const e = JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0]; return { tables: e.tables, tableCountSource: e.tableCountSource }; }) }; }
  console.log(JSON.stringify({ afterSet, build: (await build(p)).slice(0, 8), theme, w, fold, tablesRow: tr, steps, seat, errs: state.errs, sends: state.sends }, null, 1));
  await b.close(); })();

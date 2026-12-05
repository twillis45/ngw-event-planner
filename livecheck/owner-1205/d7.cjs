// D7: What to bring — a helper covers an item (capacityHelpers[key], fake "Lee Test"), "you have" 0. Does the row read covered?
// Pass 1 reads the item keys from the live page; pass 2 seeds the helper on the first item and reads that row + the hero.
const { open, section, state, build } = require('./lib.cjs'); const fs = require('fs');
(async () => { const theme = process.argv[2] || 'dark'; const w = +(process.argv[3] || 1194); const h = w < 600 ? 844 : 834;
  const ev = JSON.parse(fs.readFileSync(__dirname + '/plan.json', 'utf8'));
  let { b, p } = await open({ ev, theme, w, h }); await section(p, 'space');
  const rows0 = await p.locator('[data-parts-kit="space"] [data-part-rows="bring"] [data-row]').evaluateAll((els) => els.map((e) => [e.getAttribute('data-row'), e.innerText.replace(/\s+/g, ' ')]));
  await b.close(); const key = rows0[0][0].replace(/^bring-/, '');
  ev.capacityHelpers = { [key]: 'Lee Test' }; ev.capacityHave = { [key]: 0 };
  ({ b, p } = await open({ ev, theme, w, h })); await section(p, 'space');
  const kit = p.locator('[data-parts-kit="space"]'); const row = kit.locator(`[data-row="bring-${key}"]`); await row.scrollIntoViewIfNeeded();
  const rr = await row.evaluate((e) => ({ text: e.innerText.replace(/\s+/g, ' '), valColor: getComputedStyle(e.querySelector('.val') || e).color, cls: e.className, valCls: (e.querySelector('.val') || {}).className }));
  const hero = (await kit.locator('[data-part-hero]').innerText()).replace(/\s+/g, ' ');
  const box = await kit.locator('[data-part-rows="bring"]').boundingBox(); const hb = await kit.locator('[data-part-hero]').boundingBox();
  const y0 = Math.max(0, Math.min(hb.y, box.y) - 10); await p.screenshot({ path: `D7-${theme}-${w}.png`, clip: { x: Math.max(0, box.x - 10), y: y0, width: Math.min(box.width + 20, w - box.x + 10), height: Math.min(h - y0, box.y + box.height + 40 - y0) } });
  console.log(JSON.stringify({ build: (await build(p)).slice(0, 8), theme, w, before: rows0, seeded: { capacityHelpers: ev.capacityHelpers, capacityHave: ev.capacityHave }, hero, row: rr, errs: state.errs, sends: state.sends }, null, 1)); await b.close(); })();

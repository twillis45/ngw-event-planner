// D1 (seeded): Game Night 4 days out with every call made → Calls to make "All settled". Measure the fold row vs a done step row inside it.
const { open, section, state, build } = require('./lib.cjs'); const fs = require('fs');
(async () => { const theme = process.argv[2] || 'dark'; const w = +(process.argv[3] || 1194); const ev = JSON.parse(fs.readFileSync(__dirname + '/plans/d1.json', 'utf8'));
  const { b, p } = await open({ ev, theme, w, h: w < 600 ? 844 : 834 }); await section(p, 'decisions');
  const kit = p.locator('[data-parts-kit="calls"]'); const row = kit.locator('[data-path-fold] button').first(); await row.scrollIntoViewIfNeeded();
  const look = (el) => { const v = el.querySelector('.val') || el; return { text: el.innerText.replace(/\s+/g, ' ').trim(), cls: el.className, valColor: getComputedStyle(v).color, hasCheck: /✓/.test(el.innerText) || !!el.querySelector('.ck,.tick,[data-done],svg:not(.gk-chev)') }; };
  const fold = await row.evaluate(look); const hero = (await kit.locator('[data-part-hero]').innerText()).replace(/\s+/g, ' ');
  const box = await kit.locator('[data-part-hero]').boundingBox(); const rb = await row.boundingBox();
  const y0 = Math.max(0, box.y - 10); await p.screenshot({ path: `D1-${theme}-${w}.png`, clip: { x: Math.max(0, rb.x - 10), y: y0, width: Math.min(rb.width + 20, w - rb.x + 10), height: rb.y + rb.height + 10 - y0 } });
  await row.click(); await p.waitForTimeout(600);
  const steps = await kit.locator('[data-path] > *').evaluateAll((els) => els.map((el) => { const v = el.querySelector('.val') || el; return { text: el.innerText.replace(/\s+/g, ' ').trim(), cls: el.className, color: getComputedStyle(v).color, html: el.innerHTML.slice(0, 160) }; }));
  console.log(JSON.stringify({ build: (await build(p)).slice(0, 8), theme, w, hero, fold, steps, errs: state.errs, sends: state.sends }));
  await b.close(); })();

// D12: Food → "Your choices". Seed: 5 guests not declined, 3 with a meal (2 open), two needs (Vegetarian, Gluten-free); sourcing "grocery".
// Reads each choice row's value text, data-status and computed color; compares with the theme's done/settled color.
const { open, section, state, build } = require('./lib.cjs'); const fs = require('fs');
(async () => { const theme = process.argv[2] || 'dark'; const w = +(process.argv[3] || 1194); const h = w < 600 ? 844 : 834;
  const ev = JSON.parse(fs.readFileSync(__dirname + '/plans/d12.json', 'utf8')); const { b, p } = await open({ ev, theme, w, h }); await section(p, 'food');
  const kit = p.locator('[data-parts-kit="food"]'); const page = (await kit.innerText()).replace(/\n+/g, ' | ').slice(0, 700);
  // the page's own "Your choices" rows, else open the list sheet where the fstat rows live
  let rows = await p.locator('.fstat:visible').evaluateAll((els) => els.map((e) => { const v = e.querySelector('.fstat-v'); return { label: (e.querySelector('.fstat-l') || {}).innerText, val: v && v.innerText.replace(/›/g, '').trim(), status: v && v.getAttribute('data-status'), color: v && getComputedStyle(v).color }; }));
  if (!rows.length) { const fr = kit.locator('button.row:visible', { hasText: /^Food/ }).first(); console.error('opening via row:', (await fr.innerText().catch(() => '?')).replace(/\s+/g, ' ')); await fr.click().catch(() => {}); await p.waitForTimeout(1500);
    rows = await p.locator('.fstat:visible').evaluateAll((els) => els.map((e) => { const v = e.querySelector('.fstat-v'); return { label: (e.querySelector('.fstat-l') || {}).innerText, val: v && v.innerText.replace(/›/g, '').trim(), status: v && v.getAttribute('data-status'), color: v && getComputedStyle(v).color }; })); }
  const tokens = await p.evaluate(() => { const cs = getComputedStyle(document.documentElement); return Object.fromEntries(['--ok', '--good', '--done', '--success', '--green', '--warn', '--accent'].map((k) => [k, cs.getPropertyValue(k).trim()]).filter(([, v]) => v)); });
  const fl = p.locator('.fstat-list:visible').first(); await fl.scrollIntoViewIfNeeded().catch(() => {}); const bx = await fl.boundingBox().catch(() => null);
  if (bx) await p.screenshot({ path: `D12-${theme}-${w}.png`, clip: { x: Math.max(0, bx.x - 10), y: Math.max(0, bx.y - 40), width: Math.min(bx.width + 20, w - bx.x + 10), height: Math.min(h - Math.max(0, bx.y - 40), bx.height + 50) } });
  console.log(JSON.stringify({ build: (await build(p)).slice(0, 8), theme, w, page, rows, tokens, errs: state.errs, sends: state.sends }, null, 1)); await b.close(); })();

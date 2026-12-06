// Item 5 follow-up: at 390, does the one-line price overlap the item name? Measures name vs price boxes per Food row.
const fs = require('fs'); const L = require('./lib.cjs'); const P = require('./seeds/plans.cjs');
(async () => { const b = await L.launch(); const out = { build: null, rows: {} };
  for (const w of [390, 1194]) { const { ctx, p } = await L.open(b, { w, h: w < 600 ? 844 : 834, ev: P.turkey }); out.build = await L.build(p);
    await L.section(p, 'food'); await L.partMore(p, 'food', 'Everything on one page'); const sh = p.locator('.sheet').last();
    const g = sh.locator('.fgroup', { has: p.locator('.fg-label', { hasText: /^Food/ }) }).first(); if (!(await g.locator('[data-food-row]').count())) { await g.locator('.fg-head').first().click(); await p.waitForTimeout(700); }
    out.rows[w] = await g.locator('.frow[data-food-row]').evaluateAll((rows) => rows.slice(0, 6).map((r) => { const a = r.querySelector('.f-price .amt') || r.querySelector('.f-price');
      const nm = [...r.querySelectorAll('*')].find((e) => e.children.length === 0 && e.textContent.trim() && !e.closest('.f-price') && e.getBoundingClientRect().width > 0);
      const A = a.getBoundingClientRect(), N = nm.getBoundingClientRect(); const ox = Math.max(0, Math.min(A.right, N.right) - Math.max(A.left, N.left)), oy = Math.max(0, Math.min(A.bottom, N.bottom) - Math.max(A.top, N.top));
      return { name: nm.textContent.trim(), price: a.textContent.trim(), nameBox: [Math.round(N.left), Math.round(N.right)], priceBox: [Math.round(A.left), Math.round(A.right)], overlapPx: Math.round(ox * oy) }; }));
    await ctx.close(); }
  fs.writeFileSync(__dirname + '/after/overlap390.json', JSON.stringify(out, null, 1)); console.log(JSON.stringify(out)); console.log(JSON.stringify(L.state)); await b.close(); })();

// #508 (fix for the .17 findings: per-head count, Turkey row at 390; v2026.12.05.20) recorder + check, read-only on
// hostv2, signed out (every non-GET aborted; Sentry/Turnstile listed). Uses the b500 harness and seeds (local E2E_TEST_
// plans). At 390 and 1194 (dark):
//  H  per-head lines for hostCount, rosterSilent, rosterPartial, rosterReplied: the FOOD PAGE line, the FOOD SHEET line
//     and the MONEY SHEET line — the guest count each divides by (expect, after the fix, one count per plan)
//  R  the turkey plan's Food row "Turkey": name box width, price box, overlap of name over price, line count of the
//     "18 lbs · Not pescatarian" sub-line
//  E  0 page errors, 0 app sends
// Usage: node livecheck/b508/b508.cjs <outdir>
const fs = require('fs'); const path = require('path');
const L = require('../b500/lib.cjs'); const P = require('../b500/seeds/plans.cjs');
const OUT = process.argv[2] || 'out-b508';
const flat = (s) => String(s || '').replace(/\s+/g, ' ').trim();
const T = async (loc) => ((await loc.count().catch(() => 0)) ? flat(await loc.first().innerText().catch(() => '')) : null);
const head = (t) => ((t || '').match(/[^.›]*a head[^.›]*/) || [null])[0];
const guests = (s) => ((s || '').match(/(\d+(?:–\d+)?) guests/) || [null, null])[1];
(async () => {
  fs.mkdirSync(OUT, { recursive: true }); const b = await L.launch(); const out = { build: null, plans: {}, turkey: {} };
  for (const [w, h] of [[390, 844], [1194, 834]]) {
    for (const key of ['hostCount', 'rosterSilent', 'rosterPartial', 'rosterReplied']) {
      const { ctx, p } = await L.open(b, { w, h, ev: P[key] }); out.build = await L.build(p); const r = {};
      try { await L.section(p, 'food'); const kit = p.locator('[data-parts-kit="food"]').first(); r.page = head(await T(kit));
        await L.partMore(p, 'food', 'Everything on one page'); const sh = p.locator('.sheet').last(); const st = await T(sh);
        r.foodSheet = ((st || '').match(/\$[\d,]+–\$[\d,]+ estimate, all in[^A-Z]*/) || [null])[0] || head(st);
        await p.keyboard.press('Escape'); await p.waitForTimeout(300);
        await L.section(p, 'budget'); await L.partMore(p, 'money', 'Everything on one page'); const ms = p.locator('.sheet').last(); r.moneySheet = head(await T(ms));
        await p.screenshot({ path: path.join(OUT, `H-${key}-${w}.png`) });
      } catch (e) { r.err = e.message.split('\n')[0].slice(0, 160); }
      r.counts = { page: guests(r.page), foodSheet: guests(r.foodSheet), moneySheet: guests(r.moneySheet) };
      out.plans[`${key}@${w}`] = r; console.log(key + '@' + w, JSON.stringify(r)); await ctx.close();
    }
    { const { ctx, p } = await L.open(b, { w, h, ev: P.turkey }); let r = {};
      try { await L.section(p, 'food'); await L.partMore(p, 'food', 'Everything on one page'); const sh = p.locator('.sheet').last();
        const g = sh.locator('.fgroup', { has: p.locator('.fg-label', { hasText: /^Food/ }) }).first();
        if (!(await g.locator('[data-food-row]').count())) { await g.locator('.fg-head').first().click().catch(() => {}); await p.waitForTimeout(700); }
        const row = sh.locator('.frow[data-food-row="p_turkey"]').first(); await row.scrollIntoViewIfNeeded().catch(() => {});
        r = await row.evaluate((rw) => { const a = rw.querySelector('.f-price .amt') || rw.querySelector('.f-price');
          const nm = [...rw.querySelectorAll('*')].find((e) => e.children.length === 0 && /^Turkey$/.test(e.textContent.trim()));
          const A = a.getBoundingClientRect(), N = nm.getBoundingClientRect(); const range = document.createRange(); range.selectNodeContents(nm); const TR = range.getBoundingClientRect();
          const sub = [...rw.querySelectorAll('*')].find((e) => e.children.length === 0 && /lbs/.test(e.textContent)); const sr = sub && sub.getBoundingClientRect(); const lh = sub ? parseFloat(getComputedStyle(sub).lineHeight) || 18 : 18;
          return { name: nm.textContent.trim(), price: a.textContent.trim().replace(/\s+/g, ' '), nameBoxW: Math.round(N.width), nameTextRight: Math.round(TR.right), priceLeft: Math.round(A.left),
            textOverPricePx: Math.max(0, Math.round(TR.right - A.left)), subLine: sub ? sub.textContent.trim() : null, subLines: sr ? Math.round(sr.height / lh) : null }; });
        const bb = await row.boundingBox(); if (bb) await p.screenshot({ path: path.join(OUT, `R-turkey-${w}.png`), clip: { x: Math.max(0, bb.x - 8), y: Math.max(0, bb.y - 8), width: Math.min(w - Math.max(0, bb.x - 8), bb.width + 16), height: bb.height + 16 } });
      } catch (e) { r.err = e.message.split('\n')[0].slice(0, 160); }
      out.turkey[w] = r; console.log('turkey@' + w, JSON.stringify(r)); await ctx.close(); }
  }
  out.state = L.state; fs.writeFileSync(path.join(OUT, 'record.json'), JSON.stringify(out, null, 1)); console.log('state', JSON.stringify(L.state)); await b.close();
})();

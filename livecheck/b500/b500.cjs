// #500 "Your money adds up on every screen" live check. Read-only, signed out, local E2E_TEST_ plans only.
//   node b500.cjs <before|after> [vps]   vps e.g. "390:dark,1194:dark,1194:light"
// Writes <phase>/results.json and cropped screenshots <item>-<phase>-<width>[-light].png.
const fs = require('fs'); const path = require('path');
const L = require('./lib.cjs'); const P = require('./seeds/plans.cjs');
const PHASE = process.argv[2] || 'before'; const OUT = path.join(__dirname, PHASE); fs.mkdirSync(OUT, { recursive: true });
const VPS = (process.argv[3] || '390:dark,1194:dark,1194:light').split(',').map((s) => { const [w, t] = s.split(':'); return { w: +w, h: +w < 600 ? 844 : 834, theme: t }; });
const ASK = { ...P.fresh, id: 'e2e-test-b500-f30', name: 'E2E_TEST_ Friendsgiving for 30', guestEstimate: 30 };
const { flat, money } = L;
const T = async (loc) => ((await loc.count().catch(() => 0)) ? flat(await loc.first().innerText().catch(() => '')) : null);
const ALL = async (loc) => (await loc.allInnerTexts().catch(() => [])).map(flat);
const res = { phase: PHASE, build: null, runs: [] };
const shot = async (p, loc, name, pad = 8) => { try { const el = loc.first(); await el.scrollIntoViewIfNeeded({ timeout: 3000 }).catch(() => {}); const bb = await el.boundingBox(); if (!bb) return null;
  const vp = p.viewportSize(); const x = Math.max(0, bb.x - pad), y = Math.max(0, bb.y - pad); const clip = { x, y, width: Math.min(vp.width - x, bb.width + 2 * pad), height: Math.min(vp.height - y, bb.height + 2 * pad) };
  if (clip.width < 4 || clip.height < 4) return null; await p.screenshot({ path: path.join(OUT, name), clip }); return name; } catch (e) { return null; } };
// A display:contents element (the 1194 hero) has no box: clip to the union of its children's boxes.
const shotUnion = async (p, sel, name) => { try { const bb = await p.evaluate((q) => { const e = [...document.querySelectorAll(q)].find((x) => x.getClientRects().length || x.children.length); if (!e) return null;
    const rs = [...e.querySelectorAll('*')].map((c) => c.getBoundingClientRect()).filter((r) => r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight); if (!rs.length) return null;
    const x = Math.min(...rs.map((r) => r.left)), y = Math.min(...rs.map((r) => r.top)); return { x, y, width: Math.max(...rs.map((r) => r.right)) - x, height: Math.max(...rs.map((r) => r.bottom)) - y }; }, sel);
  if (!bb) return null; const vp = p.viewportSize(); const x = Math.max(0, bb.x - 8), y = Math.max(0, bb.y - 8);
  await p.screenshot({ path: path.join(OUT, name), clip: { x, y, width: Math.min(vp.width - x, bb.width + 16), height: Math.min(vp.height - y, bb.height + 16) } }); return name; } catch (e) { return null; } };
const tag = (v) => `${PHASE}-${v.w}${v.theme === 'light' ? '-light' : ''}.png`;

async function homeHero(p) { const h = p.locator('.hero:visible').first(); return { text: await T(h), figures: money(await T(h)) }; }
async function openPath(p, part) { const kit = p.locator(`[data-parts-kit="${part}"]:not([data-under])`); const fold = kit.locator('[data-path-fold] button');
  if (await fold.count().catch(() => 0) && (await fold.first().getAttribute('aria-expanded')) !== 'true') { await fold.first().click().catch(() => {}); await p.waitForTimeout(500); } }
async function readMoney(p, v, key, shots) {
  await L.section(p, 'budget'); const kit = p.locator('[data-parts-kit="money"]').first();
  const part = { hero: await T(kit.locator('[data-part-hero]')), lead: await T(kit.locator('[data-part-lead]')), rows: await ALL(kit.locator('[data-part-rows="costs"] [data-row]')), budgetFig: await T(kit.locator('[data-budget-fig]')) };
  if (shots) part.shot = await shot(p, kit, `1-part-${key}-${tag(v)}`);
  await openPath(p, 'money');
  part.steps = await ALL(kit.locator('[data-path] [data-step]'));
  part.text = await T(kit); part.figures = money(part.text);
  let sheet = null;
  try { await L.partMore(p, 'money', 'Everything on one page'); const sh = p.locator('.sheet').last();
    sheet = { text: await T(sh), keyParts: await ALL(sh.locator('.mbar-key > span:not(.mbar-cap)')), cap: await T(sh.locator('.mbar-cap')), rows: await ALL(sh.locator('button[aria-label^="Open "]')) };
    sheet.rowNames = await sh.locator('button[aria-label^="Open "]').evaluateAll((els) => els.map((e) => e.getAttribute('aria-label'))).catch(() => []);
    sheet.figures = money(sheet.text);
    if (shots) sheet.shot = await shot(p, sh.locator('.mbar-key').first().locator('xpath=..'), `1-sheet-${key}-${tag(v)}`);
    await p.keyboard.press('Escape'); await p.waitForTimeout(300);
  } catch (e) { sheet = { err: e.message.split('\n')[0].slice(0, 160) }; }
  return { part, sheet };
}
async function readFood(p, v, key, opts = {}) {
  await L.section(p, 'food'); const kit = p.locator('[data-parts-kit="food"]').first();
  const partText = await T(kit); const r = { partPerHead: ((partText || '').match(/[^.]*a head[^.]*/) || [null])[0], partFigures: money(partText) };
  try { await L.partMore(p, 'food', 'Everything on one page'); const sh = p.locator('.sheet').last(); const st = await T(sh);
    r.sheetPerHead = ((st || '').match(/\$[\d,]+–\$[\d,]+ estimate, all in[^A-Z]*/) || (st || '').match(/[^.›]*a head[^.›]*/) || [null])[0];
    r.sheetText = (st || '').slice(0, 1600); r.sheetFigures = money(st);
    const line = sh.locator(':text("a head")').first(); r.perHeadShot = await shot(p, line, `2-${key}-${tag(v)}`);
    r.groups = await ALL(sh.locator('.fgroup .fg-label'));
    r.hasBarBeverage = /Bar \/ Beverage/.test(st || ''); r.hasDrinks = /\bDrinks\b/.test(st || '');
    if (opts.store) { const g = sh.locator('.fgroup', { has: p.locator('.fg-label', { hasText: /^Food/ }) }).first();
      if (!(await g.locator('[data-food-row]').count())) { await g.locator('.fg-head').first().click().catch(() => {}); await p.waitForTimeout(700); }
      const row = sh.locator('.frow[data-food-row="p_turkey"]').first(); const amt = row.locator('.f-price .amt').first(); const fp = row.locator('.f-price').first();
      r.store = { fprice: await T(fp), amt: await T(amt), estTag: await T(row.locator('.f-price-s')),
        measure: await (await amt.count() ? amt : fp).evaluate((e) => { const cs = getComputedStyle(e); const lh = cs.lineHeight === 'normal' ? parseFloat(cs.fontSize) * 1.2 : parseFloat(cs.lineHeight);
          const rg = document.createRange(); rg.selectNodeContents(e); const tops = new Set([...rg.getClientRects()].filter((x) => x.width > 0).map((x) => Math.round(x.top)));
          return { height: Math.round(e.getBoundingClientRect().height * 10) / 10, lineHeight: Math.round(lh * 10) / 10, fontSize: cs.fontSize, textLines: tops.size, whiteSpace: cs.whiteSpace }; }).catch((e) => ({ err: e.message.slice(0, 100) })),
        fpMeasure: await fp.evaluate((e) => { const rg = document.createRange(); rg.selectNodeContents(e); return { height: Math.round(e.getBoundingClientRect().height), textLines: new Set([...rg.getClientRects()].filter((x) => x.width > 0).map((x) => Math.round(x.top))).size }; }).catch(() => null) };
      r.store.shot = await shot(p, row, `5-turkey-${tag(v)}`);
      // other estimated rows in the Food group
      r.store.others = (await ALL(g.locator('.frow .f-price'))).slice(0, 6); }
    if (opts.drinks) { const dg = sh.locator('.fgroup', { has: p.locator('.fg-label', { hasText: /^Drinks|Bar/ }) }).first(); r.drinksGroupShot = await shot(p, dg, `4-foodsheet-${tag(v)}`); r.drinksGroup = await T(dg.locator('.fg-head')); }
    await p.keyboard.press('Escape'); await p.waitForTimeout(300);
  } catch (e) { r.err = e.message.split('\n')[0].slice(0, 160); }
  return r;
}
async function whatsNew(p, v) {
  const tab = p.locator('[data-shell-tabs]').getByRole('button', { name: 'Your plan', exact: true });
  if (await tab.isVisible().catch(() => false)) { await tab.click(); await p.locator('[data-your-plan] [data-yp-section="settings"]').first().click(); }
  else await p.locator('[data-shell-side] [data-side-section="settings"]').first().click();
  await p.waitForTimeout(1200); const t = p.locator('[data-whats-new]').first(); await t.scrollIntoViewIfNeeded(); const line = await T(t); await t.click(); await p.waitForTimeout(800);
  const ents = await p.evaluate(() => [...document.querySelectorAll('.sheet section')].filter((s) => s.querySelector('h3')).map((s) => ({ h: s.querySelector('h3').innerText.trim(), pre: (s.innerText.split('\n')[0] || '').trim(), bullets: [...s.querySelectorAll('li')].map((l) => l.innerText.trim()) })));
  const sec = p.locator('.sheet section').first(); const sh = await shot(p, sec, `6-whatsnew-${tag(v)}`);
  return { versionLine: line, first: ents[0] || null, heads: ents.slice(0, 3).map((e) => e.h), shot: sh };
}

(async () => { const b = await L.launch();
  for (const v of VPS) { const run = { vp: `${v.w}x${v.h}`, theme: v.theme, plans: {} }; res.runs.push(run); const full = v.theme === 'dark';
    const go = async (name, ev, fn) => { const t0 = Date.now(); const { ctx, p } = await L.open(b, { ...v, ev }); if (!res.build) res.build = await L.build(p);
      try { run.plans[name] = await fn(p); } catch (e) { run.plans[name] = { err: e.message.split('\n')[0].slice(0, 200) }; }
      run.plans[name].caught = await p.evaluate(() => window.__caught || []).catch(() => []); await ctx.close(); console.log(PHASE, v.w, v.theme, name, Math.round((Date.now() - t0) / 1000) + 's'); };
    for (const key of ['mid', 'over', 'fresh']) await go(key, P[key], async (p) => { const home = await homeHero(p); home.shot = await shotUnion(p, '.hero', `1-home-${key}-${tag(v)}`);
      const m = await readMoney(p, v, key, true); const food = full || key === 'mid' ? await readFood(p, v, key, { drinks: key === 'mid' }) : null; return { home, ...m, food }; });
    await go('ask', ASK, async (p) => { const h = p.locator('.hero:visible').first(); const before = await T(h);
      const opts = await ALL(h.locator('.optrow')); const why = h.locator('[data-budget-why] summary').first(); if (await why.count()) { await why.click().catch(() => {}); await p.waitForTimeout(400); }
      const s = await shotUnion(p, '.hero', `3-ask-${tag(v)}`); const after = await T(h);
      const m = await readMoney(p, v, 'ask', false); return { closed: before, optrows: opts, openedWhy: after, shot: s, money: m }; });
    await go('askFresh', P.fresh, async (p) => { const h = p.locator('.hero:visible').first(); const opts = await ALL(h.locator('.optrow')); const s = await shotUnion(p, '.hero', `3-askfresh-${tag(v)}`); return { closed: await T(h), optrows: opts, shot: s }; });
    if (full) for (const key of ['rosterSilent', 'rosterPartial', 'rosterReplied', 'hostCount']) await go(key, P[key], async (p) => ({ home: await homeHero(p), food: await readFood(p, v, key) }));
    await go('turkey', P.turkey, async (p) => { const home = await homeHero(p); const food = await readFood(p, v, 'turkey', { store: true, drinks: true });
      const m = await readMoney(p, v, 'turkey', false);
      const kit = p.locator('[data-parts-kit="money"]').first(); await L.section(p, 'budget'); const drow = kit.locator('[data-part-rows="costs"] [data-row]').filter({ hasText: /Drinks|Bar \/ Beverage/ }).first();
      const ds = await shot(p, drow, `4-money-${tag(v)}`); return { home, food, ...m, drinksRowShot: ds }; });
    await go('whatsNew', P.mid, async (p) => whatsNew(p, v));
  }
  res.errs = L.state.errs; res.sends = L.state.sends; res.writes = L.state.writes;
  fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify(res, null, 1)); console.log('DONE', JSON.stringify({ build: res.build, errs: res.errs, sends: res.sends, writes: res.writes }));
  await b.close(); })();

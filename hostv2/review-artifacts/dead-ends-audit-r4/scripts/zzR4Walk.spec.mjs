// Round-4 walker: drives the BUILT app along named routes and writes what it finds at each step (headings, top-layer title, the control names).
// Nothing here presses a send, pay, delete or sign-out control (the kit's SKIP refuses them). Local e2e build only; made-up plans.
//   WALKS=<file.json>  [{ id, seed:'wedding:mid'|'seed:<name>'|'bare', vp:'d1440', look:'neu'|'default', theme:'dark', calm:false, steps:[ '<control name regex>' | {sel:'css'} | {key:'Escape'} | {wait:ms} | {to:'tab:day'} ], date?:iso }]
import fs from 'node:fs';
import { test } from '@playwright/test';
import { VP, SKIP, newCtx, seed, snap, controls, press, inject } from './zzR4CrawlKit.mjs';
import { SEEDS, TODAY, addDays } from './zzR4Seeds.mjs';
const ROOT = process.env.DE_ROOT || '/private/tmp/claude-501/s/510490168880/scratchpad/deadends-r4/hostv2/review-artifacts/dead-ends-audit-r4/';
const PORT = Number(process.env.PW_BASE_PORT || 5233);
const base = `http://127.0.0.1:${PORT}/ngw-event-planner/hostv2/`;
const WALKS = JSON.parse(fs.readFileSync(process.env.WALKS, 'utf8'));
const OUT = process.env.WALK_OUT || '/private/tmp/claude-501/s/510490168880/scratchpad/r4data/walk/'; fs.mkdirSync(OUT, { recursive: true });
const eventFor = (plan, state) => {
  const f = ROOT + 'data/events/event-' + plan + '.json'; if (!fs.existsSync(f)) return null;
  const ev = JSON.parse(fs.readFileSync(f, 'utf8')); const tl = ev.timeline || []; const n = tl.length;
  const k = { new: 0, mid: Math.floor(n / 2), nearly: Math.max(0, n - 2), done: n }[state] ?? 0;
  return { ...ev, timeline: tl.map((t, i) => ({ ...t, done: i < k })) };
};
for (const w of WALKS) {
  test('walk ' + w.id, async ({ browser }) => {
    test.setTimeout(150_000);
    const vp = VP[w.vp || 'd1440'];
    const { ctx, page, rec } = await newCtx(browser, vp, { base });
    let ev = null; let clock;
    if (w.seed && w.seed.startsWith('seed:')) { ev = SEEDS[w.seed.slice(5)].ev(); if (w.date != null) ev.date = w.date; clock = TODAY + 'T10:00:00'; }
    else if (w.seed && w.seed !== 'bare') { const [p, s] = w.seed.split(':'); ev = eventFor(p, s || 'mid'); clock = (ev && ev.__clock) || undefined; }
    await seed(page, ev, { theme: w.theme || 'dark', calm: !!w.calm, clock });
    await page.goto('./?elegant=1' + ((w.look || 'neu') === 'neu' ? '&neu=1' : '') + '&theme=' + (w.theme || 'dark') + (w.q || ''));
    await page.waitForTimeout(1300); await inject(page);
    const out = { id: w.id, steps: [] };
    const RD = ROOT + 'data/reach/'; fs.mkdirSync(RD, { recursive: true });
    const claimed = new Set();
    // A walk may claim inventory screens: { id: 'sheet:nav', head: 'regex over the title, pane and every visible heading' | sel: 'css that must be visible' | text: 'regex over the top layer text' }.
    const claim = async (s, label) => {
      for (const r of w.reaches || []) {
        if (claimed.has(r.id)) continue;
        let ok = false;
        if (r.head) ok = [s.title, s.pane, ...(s.allHeads || [])].some((h) => new RegExp(r.head, 'i').test(h || ''));
        if (!ok && r.sel) ok = await page.locator(r.sel).first().isVisible().catch(() => false);
        if (!ok && r.text) ok = new RegExp(r.text, 'i').test(await page.evaluate(() => { const z = window.__zz; const t = z.topLayer(); return z.txt(t || document.body); }).catch(() => ''));
        if (ok) { claimed.add(r.id); fs.writeFileSync(RD + r.id.replace(/[^a-z0-9]+/gi, '_') + '.json', JSON.stringify({ id: r.id, ok: true, walk: w.id, seed: w.seed, vp: w.vp || 'd1440', look: w.look || 'neu', theme: w.theme || 'dark', matched: label, title: s.title, heads: (s.allHeads || []).slice(0, 6) }, null, 1)); }
      }
    };
    const read = async (label) => { const s = await snap(page); const cs = await controls(page); out.steps.push({ label, layerKind: s.layerKind, title: s.title, pane: s.pane, place: s.place, heads: s.allHeads, n: cs.length, controls: cs.map((c) => c.name + (c.disabled ? ' [off]' : '')).slice(0, 70) }); await claim(s, label); };
    await read('start');
    for (const st of w.steps || []) {
      if (typeof st === 'object' && st.key) { await page.keyboard.press(st.key); await page.waitForTimeout(500); await read('key ' + st.key); continue; }
      if (typeof st === 'object' && st.wait) { await page.waitForTimeout(st.wait); continue; }
      if (typeof st === 'object' && st.sel) { const l = page.locator(st.sel).first(); if (!(await l.count())) { out.steps.push({ label: 'sel ' + st.sel, missing: true }); break; } if (vp.touch) await l.tap({ timeout: 3000 }).catch(() => {}); else await l.click({ timeout: 3000 }).catch(() => {}); await page.waitForTimeout(700); await read('sel ' + st.sel); continue; }
      const re = new RegExp(typeof st === 'string' ? st : st.name, 'i');
      const cs = await controls(page); const c = cs.find((x) => re.test(x.name) && !x.disabled);
      if (!c) { out.steps.push({ label: 'click ' + re, missing: true }); break; }
      if (SKIP.test(c.name + ' ' + c.href)) { out.steps.push({ label: 'click ' + re, refused: c.name }); break; }
      const r = await press(page, c, vp); await page.waitForTimeout(800); await read('click ' + c.name + (r.ok ? '' : ' (' + r.why + ')'));
    }
    out.errors = rec.errors.slice(0, 5); out.claimed = [...claimed];
    if (w.shot) await page.screenshot({ path: ROOT + 'shots/walk-' + w.id + '.png' }).catch(() => {});
    fs.writeFileSync(OUT + w.id + '.json', JSON.stringify(out, null, 1));
    await ctx.close();
  });
}

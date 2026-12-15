// ROUND 2, TIER 2: the screens one hop past a door, by their own address or row. Settings sections (neu keys), the guests-kit rows, and the
// deep links (?open=, ?demo=, ?rsvp=, ?helper=, ?family=, ?vendor=, ?invite-preview=). Each is recorded with identity, clipping, controls, exit.
import { test } from '@playwright/test';
import { writeFileSync } from 'node:fs';
import { VP, newCtx, seed, snap, controls, inject } from './zzDeadEndsKit.mjs';
import { eventFor } from './zzDeadEndsEvents.mjs';
test.describe.configure({ mode: 'parallel' });
const ROOT = '/private/tmp/claude-501/s/510490168880/scratchpad/dead-ends-audit/hostv2/review-artifacts/dead-ends-audit/';
const base = 'http://127.0.0.1:5233/ngw-event-planner/hostv2/';
const GEO = () => { const z = window.__zz; const top = z.topLayer(); const e = top || document.body; const r = e.getBoundingClientRect(); return { vw: innerWidth, vh: innerHeight, bottom: Math.round(r.bottom), right: Math.round(r.right), sw: document.documentElement.scrollWidth, layers: z.layers().length, text: (document.body.innerText || '').replace(/\s+/g, ' ').slice(0, 140) }; };
const SET = ['account', 'plan', 'area', 'alerts', 'look', 'data', 'help', 'improve'];
const LINKS = [['open=settings', 'settings'], ['open=invite', 'invite'], ['open=pass', 'pass'], ['open=air', 'air'], ['open=trim', 'trim'], ['demo=lodging', 'lodging'], ['rsvp=ZZTEST1', 'rsvp'], ['helper=ZZTEST1', 'helper'], ['family=ZZTEST1', 'family'], ['vendor=ZZTEST1', 'vendor'], ['invite-preview=zz-couples&edit=1', 'invite-preview-edit'], ['invite-preview=zz-couples&edit=card', 'invite-preview-card']];
const CELLS = (process.env.DE_T2 || 'd1440~neu,d1440~default').split(',').map((s) => s.split('~'));
for (const [vpk, look] of CELLS) test(`tier2 ${vpk} ${look}`, async ({ browser }) => {
  test.setTimeout(9 * 60_000);
  const out = { vpk, look, pages: [] }; const ev = eventFor('couples-trip', 'mid');
  const rec = async (page, name, extra = {}) => { const s = await snap(page); await inject(page); const g = await page.evaluate(GEO); const l = await controls(page); const ex = l.filter((c) => !c.disabled && /^[‹<]?\s*(back|done|close|sections|your plan|all sections|cancel|not now|dismiss|got it|✕|×|x)$/i.test(c.name.trim()));
    await page.screenshot({ path: ROOT + `shots/tier2/${vpk}-${look}-${name.replace(/\W+/g, '_')}.png` }).catch(() => {});
    out.pages.push({ name, title: s.title || s.pane || s.heads[0] || '', h1: s.h1, heads: s.heads.slice(0, 3), layers: g.layers, clipped: g.bottom > g.vh + 2 || g.right > g.vw + 2, hOverflow: g.sw > g.vw + 1, controls: l.filter((c) => !c.chrome).length, disabled: l.filter((c) => c.disabled).map((c) => c.name.slice(0, 40)), exits: ex.map((c) => c.name).slice(0, 3), text: g.text, ...extra }); };
  // 1) Settings sections (neu keys)
  { const { ctx, page } = await newCtx(browser, VP[vpk], { base }); await seed(page, ev, { theme: 'dark' }); await page.goto('./?elegant=1' + (look === 'neu' ? '&neu=1' : '') + '&theme=dark&open=settings'); await page.waitForTimeout(2200); await inject(page);
    for (const k of SET) { const b = page.locator(`[data-set-key="${k}"]`).first(); if (!(await b.count())) { out.pages.push({ name: 'settings:' + k, reached: false, why: 'no such key button in this look/size' }); continue; } await (VP[vpk].touch ? b.tap() : b.click()).catch(() => {}); await page.waitForTimeout(700); await rec(page, 'settings-' + k, { reached: true }); }
    await ctx.close(); }
  // 2) Deep links, each in a fresh context
  for (const [q, nm] of LINKS) { const { ctx, page } = await newCtx(browser, VP[vpk], { base }); await seed(page, { ...ev, id: 'zz-couples' }, { theme: 'dark' });
    try { await page.goto('./?elegant=1' + (look === 'neu' ? '&neu=1' : '') + '&theme=dark&' + q); await page.waitForTimeout(2500); await inject(page); await rec(page, 'link-' + nm, { reached: true, q }); } catch (e) { out.pages.push({ name: 'link-' + nm, reached: false, why: String(e.message).split('\n')[0].slice(0, 100) }); }
    await ctx.close(); }
  writeFileSync(ROOT + `data/tier2-${vpk}-${look}.json`, JSON.stringify(out, null, 1));
  console.log('TIER2', vpk, look, out.pages.length, out.pages.filter((p) => p.reached).length);
});

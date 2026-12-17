// Survey tool (not the gate): the DYNAMIC half of hostv2/scripts/shouldClick.mjs. Walks every screen (e2e/fieldWalk.mjs: Next step, Your plan, every part, the
// buttons on each, the sheets those open, The Day, After), runs PROBE on each, and click-tests a sample of what it flags. Skips unless SHOULD_CLICK_OUT is set.
// Output: one JSON per cell in $SHOULD_CLICK_OUT (a directory). Made-up plans, the mock API; a click is only ever aimed at plain text, never a control.
import fs from 'node:fs';
import path from 'node:path';
import { test } from './fixtures.mjs';
import { boot } from './fieldKit.mjs';
import { BRUNCH, TODAY } from './shouldClickKit.mjs';
import { walk, walkAfter, PAST_PLAN } from './fieldWalk.mjs';
import { nouns, PROBE, SNAP, changed } from '../scripts/shouldClick.mjs';

const OUT = process.env.SHOULD_CLICK_OUT;
test.describe.configure({ mode: 'parallel' });
const SHALLOW = !!process.env.SHOULD_CLICK_SHALLOW;   // 3 buttons per part, no second sheet: the survey of the other plans and widths
test.skip(!OUT, 'survey: set SHOULD_CLICK_OUT=<dir>');
const NOUN_SRC = nouns().map((w) => w.replace(/[-]/g, '[- ]')).join('|');
const PLANS = JSON.parse(fs.existsSync(new URL('./heroTruthPlans.json', import.meta.url)) ? fs.readFileSync(new URL('./heroTruthPlans.json', import.meta.url), 'utf8') : '{}');
const CELLS = [
  { plan: 'brunch', vp: { w: 390, h: 844, touch: true, mobile: true }, theme: 'dark', shots: true },
  { plan: 'brunch', vp: { w: 1440, h: 900 }, theme: 'dark', shots: true },
  { plan: 'brunch', vp: { w: 820, h: 1180, touch: true }, theme: 'dark' },
  { plan: 'brunch', vp: { w: 390, h: 844, touch: true, mobile: true }, theme: 'light' },
  { plan: 'brunch', vp: { w: 1440, h: 900 }, theme: 'light' },
  ...['couples', 'group', 'wedding'].flatMap((plan) => [{ plan, vp: { w: 390, h: 844, touch: true, mobile: true }, theme: 'dark' }, { plan, vp: { w: 1440, h: 900 }, theme: 'dark' }]),
];
const DANGER = /delete|remove|send|pay\b|paid|confirm|sign|reset|clear|log ?out|upgrade|buy|order|publish|undo|decline|cancel|erase|record|save|done|skip|mark/i;
const norm = (t) => t.replace(/\d+/g, '#').replace(/\s+/g, ' ').toLowerCase().slice(0, 60);

const ONLY = process.env.SHOULD_CLICK_ONLY ? new RegExp(process.env.SHOULD_CLICK_ONLY) : null;
for (const cell of CELLS) {
  if (ONLY && !ONLY.test(cell.plan + '-' + cell.vp.w + '-' + cell.theme)) continue;
  const tag = cell.plan + '-' + cell.vp.w + '-' + cell.theme;
  test('should-click scan ' + tag, async ({ browser }, ti) => {
    test.skip(ti.project.name !== 'desktop', 'self-pinned: runs in the desktop project only');
    test.setTimeout(900_000);
    const ctx = await browser.newContext({ viewport: { width: cell.vp.w, height: cell.vp.h }, hasTouch: !!cell.vp.touch, isMobile: !!cell.vp.mobile, baseURL: ti.project.use.baseURL });
    await ctx.route('https://e2e-mock.invalid/**', (r) => r.fulfill({ status: 200, json: { ok: true } }));
    const page = await ctx.newPage();
    await page.clock.setFixedTime(new Date(TODAY + 'T10:00:00'));
    const plan = cell.plan === 'brunch' ? BRUNCH() : PLANS[cell.plan];
    const rows = []; const tested = new Set(); let shots = 0;
    fs.mkdirSync(path.join(OUT, 'shots'), { recursive: true });
    const at = async (screen) => {
      const p = await page.evaluate(PROBE, { nounSrc: NOUN_SRC }).catch(() => null);
      if (!p) return;
      const depth = screen.split(' > ').length - 1;
      const row = (o) => rows.push({ cell: tag, screen, layer: p.layer, ...o });
      const dead = p.refs.filter((r) => r.holder !== 'control' && !r.editable);
      for (const r of p.refs) row({ type: 'ref', kind: r.kind, text: r.text, holder: r.holder, path: r.path, mouse: r.mouse, w: r.w, h: r.h, click: 'not-tested' });
      for (const i of (p.icons || [])) row({ type: 'icon', aria: i.aria, title: i.title, glyph: i.glyph, path: i.path, w: i.w, h: i.h });
      for (const l of p.looks) row({ type: 'look', kind: l.why, text: l.text, holder: 'looks', path: l.path, w: l.w, h: l.h, click: 'not-tested', role: l.role, tabindex: l.tabindex });
      if (depth > 1) return;
      const vh = cell.vp.h;
      const cands = [...dead.map((r) => ({ ...r, type: 'ref' })), ...p.looks.map((l) => ({ ...l, kind: l.why, holder: 'looks', type: 'look' }))]
        .filter((c) => c.y > 60 && c.y < vh - 90 && c.x > 0 && c.x < cell.vp.w && !DANGER.test(c.text) && !tested.has(c.type + norm(c.text) + c.path)).slice(0, 4);
      for (const c of cands) {
        tested.add(c.type + norm(c.text) + c.path);
        const hitControl = await page.evaluate(([x, y]) => { const e = document.elementFromPoint(x, y); return !!(e && e.closest('a[href], button, input, select, textarea, summary, label, [role="button"], [role="link"], [role="tab"], [tabindex]:not([tabindex="-1"])')); }, [c.x, c.y]);
        let res = 'covered-by-control';
        if (!hitControl) {
          const before = await page.evaluate(SNAP);
          await page.mouse.click(c.x, c.y).catch(() => {}); await page.waitForTimeout(450);
          const after = await page.evaluate(SNAP);
          res = changed(before, after) ? 'changed' : 'nothing';
          for (let k = 0; k < Math.max(0, after.dlg - before.dlg); k++) { await page.keyboard.press('Escape'); await page.waitForTimeout(300); }
        }
        const hit = rows.find((x) => x.screen === screen && x.type === c.type && x.text === c.text && x.path === c.path);
        if (hit) hit.click = res;
      }
      if (cell.shots && shots < 30 && (dead.length || p.looks.length) && depth === 0) {
        const f = path.join(OUT, 'shots', tag + '-' + screen.replace(/[^a-z0-9]+/gi, '-') + '.png');
        await page.screenshot({ path: f }).catch(() => {}); shots++;
      }
    };
    try {
      await boot(page, cell.vp, cell.theme, plan);
      await walk(page, cell.vp, at, (m) => rows.push({ cell: tag, screen: m, type: 'unreached' }), SHALLOW ? { maxButtons: 3, maxInner: 0 } : undefined);
      // The extras (Make it yours, Share with family, Co-hosts, Ask, Feeling stuck, You & settings, the Pass) sit behind the plan's "More" tile on a narrow layout.
      for (const k of ['meaning', 'family', 'cohosts', 'ask', 'help', 'settings', 'pass']) {
        if (!rows.some((r) => r.type === 'unreached' && r.screen.includes('part-' + k))) continue;
        await page.keyboard.press('Escape').catch(() => {});
        await (cell.vp.w >= 1024 ? page.locator('[data-shell-place="plan"]') : page.locator('[data-shell-tab="plan"]')).click({ timeout: 3000 }).catch(() => {});
        const more = page.locator('[data-yp-more][aria-expanded="false"]'); if (await more.count()) await more.click().catch(() => {});
        await page.waitForTimeout(300);
        const row = page.locator('[data-yp-section="' + k + '"]').first();
        if (!(await row.count())) continue;
        await row.scrollIntoViewIfNeeded().catch(() => {}); await row.click({ timeout: 4000 }).catch(() => {}); await page.waitForTimeout(900);
        if (await page.locator('.sheet, [role="dialog"][aria-modal="true"], [data-part-surface]').count()) { rows.splice(rows.findIndex((r) => r.type === 'unreached' && r.screen.includes('part-' + k)), 1); await at('part-' + k); await page.keyboard.press('Escape'); await page.waitForTimeout(350); }
      }
      if (cell.plan === 'brunch' && cell.vp.w !== 820 && cell.theme === 'dark') { await walkAfter(page, cell.vp, cell.theme, at, (m) => rows.push({ cell: tag, screen: m, type: 'unreached' })); }
    } finally {
      fs.writeFileSync(path.join(OUT, 'scan-' + tag + '.json'), JSON.stringify(rows, null, 0));
      console.log('SCAN ' + tag + ': ' + rows.length + ' rows, ' + rows.filter((r) => r.type === 'unreached').length + ' unreached');
      await ctx.close();
    }
  });
}

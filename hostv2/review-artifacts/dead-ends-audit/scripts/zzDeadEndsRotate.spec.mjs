// ─── DEAD-ENDS: ROTATION AND DOOR CENSUS (independent audit 12/14/2026; read-only on product code) ───
// ROTATE: open a screen at 820x1180 (touch), turn the device to 1180x820 and back, and measure: the same screen, the same focus, typed text kept,
// the layer inside the viewport (no vh clipping), an exit control in view or the layer scrolling to one, Escape still closing it (no trap).
// DOORS: at each size, which of the plan's sections have a door in the rail / tab bar / All sections / search, and which have none.
import { test } from '@playwright/test';
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { VP, newCtx, seed, snap, keyOf, inject } from './zzDeadEndsKit.mjs';
test.describe.configure({ mode: 'parallel' });

const ROOT = '/private/tmp/claude-501/s/510490168880/scratchpad/dead-ends-audit/hostv2/review-artifacts/dead-ends-audit/';
const DATA = ROOT + 'data/';
const base = 'http://127.0.0.1:5233/ngw-event-planner/hostv2/';
const ev = (k) => { const e = JSON.parse(readFileSync(DATA + 'event-' + k + '.json', 'utf8')); const n = (e.timeline || []).length; return { ...e, timeline: (e.timeline || []).map((t, i) => ({ ...t, done: i < Math.floor(n / 2) })) }; };
const URLQ = (look) => './?elegant=1' + (look === 'neu' ? '&neu=1' : '') + '&theme=dark';

// The doors a host uses, by name. A side-rail section where the rail is up; else the menu drawer, then the section.
const openMenu = async (page) => { const m = page.locator('[data-shell-menu]').first(); if (await m.count() && await m.isVisible().catch(() => false)) { await m.click({ timeout: 3000 }).catch(() => {}); await page.waitForTimeout(500); } };
const door = async (page, spec) => {
  if (spec.kind === 'place') { const w = page.locator(`[data-shell-place="${spec.k}"]`).first(); if (!(await w.count()) || !(await w.isVisible().catch(() => false))) await openMenu(page); const w2 = page.locator(`[data-shell-place="${spec.k}"]`).first(); if (await w2.count() && await w2.isVisible().catch(() => false)) await w2.click(); else await page.locator(`[data-shell-tab="${spec.k}"]`).first().click(); }
  else if (spec.kind === 'section') {
    const LBL = { tasks: /^Your checklist/, decisions: /^Calls to make/, budget: /^Your money/, calendar: /^Calendar/, guests: /^(Who’s going|Guests)/, family: /^Share with family/, pass: /^The One-Event Pass/, settings: /^(You & settings|Settings)/ };
    let s0 = page.locator(`[data-side-section="${spec.k}"]`).first();
    if (!(await s0.count()) || !(await s0.isVisible().catch(() => false))) {
      const tab = page.locator('[data-shell-tab="plan"]').first(); if (await tab.count() && await tab.isVisible().catch(() => false)) { await tab.click(); await page.waitForTimeout(900); }
      s0 = page.locator(`[data-side-section="${spec.k}"]`).first();
      if (!(await s0.count()) || !(await s0.isVisible().catch(() => false))) { s0 = page.getByRole('button', { name: LBL[spec.k] }).first(); }
    }
    if (await s0.count() && await s0.isVisible().catch(() => false)) { await s0.click({ timeout: 4000 }); await page.waitForTimeout(1100); return; }
  }
  else if (spec.kind === 'section-old') { let s = page.locator(`[data-side-section="${spec.k}"]`).first(); if (!(await s.count()) || !(await s.isVisible().catch(() => false))) { await openMenu(page); s = page.locator(`[data-side-section="${spec.k}"]`).first(); } await s.click({ timeout: 4000 }); }
  else if (spec.kind === 'part') { let s = page.locator(`[data-yp-part="${spec.k}"]`).first(); if (!(await s.count()) || !(await s.isVisible().catch(() => false))) { await openMenu(page); s = page.locator(`[data-yp-part="${spec.k}"]`).first(); } await s.click({ timeout: 4000 }); }
  else if (spec.kind === 'search') { let s = page.locator('[data-shell-search]').first(); if (!(await s.count()) || !(await s.isVisible().catch(() => false))) { const tab = page.locator('[data-shell-tab="plan"]').first(); if (await tab.count()) { await tab.click(); await page.waitForTimeout(800); } s = page.getByRole('button', { name: /^Search/ }).first(); } if (!(await s.count()) || !(await s.isVisible().catch(() => false))) { await openMenu(page); s = page.locator('[data-shell-search]').first(); } await s.click({ timeout: 4000 }); }
  await page.waitForTimeout(1100);
};

const SCREENS = [
  { id: 'next-step', spec: { kind: 'place', k: 'next' } },
  { id: 'your-plan', spec: { kind: 'place', k: 'plan' } },
  { id: 'the-day', spec: { kind: 'place', k: 'day' } },
  { id: 'checklist', spec: { kind: 'section', k: 'tasks' } },
  { id: 'calls', spec: { kind: 'section', k: 'decisions' } },
  { id: 'money', spec: { kind: 'section', k: 'budget' } },
  { id: 'calendar', spec: { kind: 'section', k: 'calendar' } },
  { id: 'whos-going', spec: { kind: 'section', k: 'guests' } },
  { id: 'search', spec: { kind: 'search' }, type: 'ho' },
  { id: 'share-family', spec: { kind: 'section', k: 'family' } },
  { id: 'the-pass', spec: { kind: 'section', k: 'pass' } },
  { id: 'settings', spec: { kind: 'section', k: 'settings' } },
];

const layerMetrics = (page) => page.evaluate(() => {
  const z = window.__zz; const top = z.topLayer(); const root = top || document.body; const r = root.getBoundingClientRect();
  const exits = [...root.querySelectorAll('button, [role="button"], a[href]')].filter(z.seen).filter((b) => /^(‹ )?(back|done|close|‹ sections|‹ your plan|cancel|not now|dismiss|got it|✕|×|x)\b/i.test(z.nameOf(b)));
  const exitInView = exits.some((b) => { const q = b.getBoundingClientRect(); return q.top >= 0 && q.bottom <= innerHeight && q.left >= 0 && q.right <= innerWidth; });
  const sc = [root, ...root.querySelectorAll('*')].find((e) => e.scrollHeight > e.clientHeight + 4 && /(auto|scroll)/.test(getComputedStyle(e).overflowY));
  const inp = [...root.querySelectorAll('input[type="text"], input:not([type]), input[type="search"], textarea')].filter(z.seen)[0];
  return { layer: !!top, bottom: Math.round(r.bottom), top: Math.round(r.top), vh: innerHeight, vw: innerWidth, overflowY: top ? r.bottom > innerHeight + 1 : false, exits: exits.length, exitInView, scrolls: !!sc, hasInput: !!inp, inputValue: inp ? inp.value : null, focusInside: !!document.activeElement && document.activeElement !== document.body && root.contains(document.activeElement), sw: document.documentElement.scrollWidth };
});

for (const look of ['default', 'neu']) for (const sc of SCREENS) {
  test(`rotate ${sc.id} ${look}`, async ({ browser }) => {
    test.setTimeout(120_000);
    const { ctx, page } = await newCtx(browser, VP.t820, { base });
    await seed(page, ev('couples'), {});
    await page.goto(URLQ(look)); await page.waitForTimeout(1400); await inject(page);
    const out = { id: sc.id, look, steps: [] };
    try { await door(page, sc.spec); } catch (e) { out.openError = String(e.message).slice(0, 200); }
    await inject(page);
    if (sc.type) { await page.keyboard.type(sc.type); await page.waitForTimeout(400); }
    const rec = async (label) => { await inject(page); const s = await snap(page); const m = await layerMetrics(page); out.steps.push({ label, key: keyOf(s), url: s.url, scroll: s.scroll, focus: s.focus, layers: s.layers, ...m }); };
    mkdirSync(ROOT + 'shots/rotate/', { recursive: true });
    await rec('820x1180 open'); await page.screenshot({ path: ROOT + `shots/rotate/${sc.id}-${look}-1-portrait.png` });
    await page.setViewportSize({ width: 1180, height: 820 }); await page.waitForTimeout(1200);
    await rec('1180x820 after turn'); await page.screenshot({ path: ROOT + `shots/rotate/${sc.id}-${look}-2-landscape.png` });
    await page.setViewportSize({ width: 820, height: 1180 }); await page.waitForTimeout(1200);
    await rec('820x1180 back'); await page.screenshot({ path: ROOT + `shots/rotate/${sc.id}-${look}-3-portrait-again.png` });
    // Trap test in the rotated state: can the host leave?
    await page.setViewportSize({ width: 1180, height: 820 }); await page.waitForTimeout(900);
    const before = await snap(page); await page.keyboard.press('Escape'); await page.waitForTimeout(600); const after = await snap(page);
    out.escapeAfterTurn = before.layers > after.layers || keyOf(before) !== keyOf(after);
    writeFileSync(DATA + `rotate-${sc.id}-${look}.json`, JSON.stringify(out, null, 1));
    await ctx.close();
  });
}

// DOOR CENSUS: sections reachable by a rail row / menu row at each size, versus the full list the app itself offers in All sections.
for (const vpk of ['d1440', 't1180', 't820', 'p390']) for (const plan of ['couples', 'wedding', 'group']) {
  test(`doors ${plan} ${vpk}`, async ({ browser }) => {
    test.setTimeout(120_000);
    const vp = VP[vpk];
    const { ctx, page } = await newCtx(browser, vp, { base });
    await seed(page, ev(plan), {});
    await page.goto(URLQ('neu')); await page.waitForTimeout(1500); await inject(page);
    const grab = () => page.evaluate(() => { const z = window.__zz; return { rail: [...document.querySelectorAll('[data-side-section]')].map((e) => e.getAttribute('data-side-section') + '|' + (e.offsetParent !== null && z.seen(e) ? 'shown' : 'hidden')), parts: [...document.querySelectorAll('[data-yp-part]')].map((e) => e.getAttribute('data-yp-part') + '|' + (z.seen(e) ? 'shown' : 'hidden')), places: [...document.querySelectorAll('[data-shell-place],[data-shell-tab]')].map((e) => (e.getAttribute('data-shell-place') || e.getAttribute('data-shell-tab')) + '|' + (z.seen(e) ? 'shown' : 'hidden')) }; });
    const out = { vp: vp.name, plan, first: await grab() };
    await openMenu(page); out.afterMenu = await grab();
    await page.screenshot({ path: ROOT + `shots/doors-${plan}-${vpk}.png` });
    // The app's own full list: Your plan -> All sections (a button named so), read every row
    for (const label of ['All sections', 'Sections']) { const b = page.getByRole('button', { name: new RegExp('^' + label, 'i') }).first(); if (await b.count() && await b.isVisible().catch(() => false)) { await b.click({ timeout: 3000 }).catch(() => {}); await page.waitForTimeout(900); break; } }
    out.allSections = await page.evaluate(() => { const z = window.__zz; const t = z.topLayer(); return t ? [...t.querySelectorAll('button, a')].filter(z.seen).map((b) => z.nameOf(b)) : []; });
    out.allSectionsTitle = (await snap(page)).title;
    writeFileSync(DATA + `doors-${plan}-${vpk}.json`, JSON.stringify(out, null, 1));
    await ctx.close();
  });
}

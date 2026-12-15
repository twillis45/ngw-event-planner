// ─── ROUND 2: THE DOOR SWEEP. One cell = plan type x state x viewport x look x theme (x rotation). Opens EVERY door the shell offers in that cell ───
// (the four places, every Your plan row, the date part, Search, Settings, Feeling stuck), and for each records: what opened (identity), whether it
// opened at all, clipping, controls and disabled controls, exits (Escape, Back/Done, outside tap), where focus went, and (rot=1) what a turn does.
// Env DE_SWEEP = comma list of  type~state~vp~look~theme~rot   (type = slug; state in new,mid,nearly,done,late,over,under,nodate,noguests)
import { test } from '@playwright/test';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { VP, newCtx, seed, snap, keyOf, controls, inject, explained } from './zzDeadEndsKit.mjs';
test.describe.configure({ mode: 'parallel' });
const ROOT = '/private/tmp/claude-501/s/510490168880/scratchpad/dead-ends-audit/hostv2/review-artifacts/dead-ends-audit/';
const DATA = ROOT + 'data/';
const base = 'http://127.0.0.1:5233/ngw-event-planner/hostv2/';
const slug = (t) => String(t).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export const TYPES = ['Anniversary', 'Baby Shower', 'Bachelorette Party', 'Bachelor Party', 'Get-Together', 'Birthday', 'Board Meeting', 'Bridal Shower', 'Brunch', 'Card Party', 'Client Dinner', 'Conference', 'Couples Trip', 'Crab Feast', 'Crawfish Boil', 'Day Party', 'Dinner Party', 'Elopement', 'Engagement Party', 'Ethiopian Coffee Ceremony', 'Fish Fry', 'Friendsgiving', 'Fundraiser / Gala', 'Game Night', 'Gender Reveal', 'Graduation', 'Group Trip', 'Halloween Party', 'Holiday Party', 'Housewarming', 'Juneteenth Cookout', 'Kwanzaa Gathering', 'Low Country Boil', "New Year's Eve Party", 'PTA / Booster Fundraiser', 'Pupusa Gathering', 'Quinceañera', 'Repast', 'Retirement Party', 'Reunion', 'Sunday Dinner', 'Surprise Proposal', 'Sweet 16', 'Team Retreat', 'Thanksgiving Hosting', 'The Cookout', 'Vow Renewal', 'Watch Party', 'Wedding'];
const TRIP = /trip/i;
const withTimeline = { couples: 'couples-trip', wedding: 'wedding', birthday: 'birthday', elopement: 'elopement', group: 'group-trip' };
const FILE = { 'couples-trip': 'couples', wedding: 'wedding', birthday: 'birthday', elopement: 'elopement', 'group-trip': 'group' };
export const eventFor = (ts, state) => {
  const type = TYPES.find((t) => slug(t) === ts) || ts;
  const f = FILE[ts] && DATA + 'event-' + FILE[ts] + '.json';
  let ev = f && existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : { id: 'zz-' + ts, name: type, type, date: '2027-06-10', endDate: TRIP.test(type) ? '2027-06-14' : undefined, venueCity: TRIP.test(type) ? 'Cancun' : 'Asheville, NC', venueCountry: TRIP.test(type) ? 'Mexico' : undefined, isDestination: TRIP.test(type) || undefined, guestMode: 'count', guestEstimate: 20, guestCount: 20, totalBudget: 8000, budget: [], vendors: [], guests: [], timeline: [] };
  const tl = ev.timeline || []; const n = tl.length;
  const k = { new: 0, mid: Math.floor(n / 2), nearly: Math.max(0, n - 2), done: n, late: 0, over: Math.floor(n / 2), under: Math.floor(n / 2), nodate: Math.floor(n / 2), noguests: Math.floor(n / 2) }[state] ?? Math.floor(n / 2);
  ev = { ...ev, timeline: tl.map((t, i) => ({ ...t, done: i < k })) };
  if (state === 'over') ev = { ...ev, totalBudget: 1000, budget: [{ id: 'lodging', category: 'Lodging', budgeted: 2500, actual: 2400 }] };
  if (state === 'under') ev = { ...ev, totalBudget: 40000, budget: [{ id: 'lodging', category: 'Lodging', budgeted: 2500, actual: 300 }] };
  if (state === 'nodate') { ev = { ...ev, date: '', endDate: '' }; }
  if (state === 'noguests') ev = { ...ev, guestEstimate: 0, guestCount: 0, guests: [] };
  return ev;
};
const CLOCK = { late: '2027-06-08T10:00:00', new: '2026-12-14T10:00:00', done: '2027-06-20T10:00:00' };
const CELLS = (process.env.DE_SWEEP || 'couples-trip~mid~d1440~default~dark~0').split(',').filter(Boolean).map((s) => { const [type, state, vp, look, theme, rot, calm] = s.split('~'); return { type, state, vpk: vp, vp: VP[vp], look, theme, rot: rot === '1', calm: calm === 'calm' }; });
const TURN = (vp) => ({ w: vp.h, h: vp.w });

const GEO = () => { const z = window.__zz; const top = z.topLayer(); const e = top || document.body; const r = e.getBoundingClientRect(); const a = document.activeElement;
  return { vw: innerWidth, vh: innerHeight, top: Math.round(r.top), bottom: Math.round(r.bottom), left: Math.round(r.left), right: Math.round(r.right), sw: document.documentElement.scrollWidth, layers: z.layers().length, modal: !!(top && (top.getAttribute('aria-modal') === 'true')), focusIn: !!a && a !== document.body && !!top && top.contains(a), focus: z.sig(a).slice(0, 60), textLen: z.txt(e).length }; };
const exitsIn = (list) => list.filter((c) => !c.disabled && /^(‹ )?(back|done|close|‹ sections|‹ your plan|cancel|not now|dismiss|got it|✕|×|x|back to all sections|your plan|sections)$/i.test(c.name.trim()) || /^(close|back|done)\b/i.test(c.name.trim()));

for (const cell of CELLS) {
  const id = [cell.type, cell.state, cell.vpk, cell.look, cell.theme, cell.rot ? 'rot' : '', cell.calm ? 'calm' : ''].filter(Boolean).join('-');
  test('sweep ' + id, async ({ browser }) => {
    test.setTimeout(9 * 60_000);
    const t0 = Date.now();
    const ev = eventFor(cell.type, cell.state);
    const { ctx, page, rec } = await newCtx(browser, cell.vp, { base });
    await seed(page, ev, { theme: cell.theme, calm: cell.calm, clock: CLOCK[cell.state] || '2027-04-20T10:00:00' });
    await page.goto('./?elegant=1' + (cell.look === 'neu' ? '&neu=1' : '') + '&theme=' + cell.theme); await page.waitForTimeout(1500); await inject(page);
    const out = { id, cell: { ...cell, vp: cell.vp.name }, planType: ev.type, steps: (ev.timeline || []).length, boot: await snap(page), doors: [], errors: [], expected401: [] };
    const goPlan = async () => { const t = page.locator('[data-shell-tab="plan"],[data-shell-place="plan"]').first(); if (await t.count()) { await t.click({ timeout: 3000 }).catch(() => {}); await page.waitForTimeout(500); } };
    const tap = async (loc) => (cell.vp.touch ? loc.tap({ timeout: 3500 }) : loc.click({ timeout: 3500 }));
    const url0 = './?elegant=1' + (cell.look === 'neu' ? '&neu=1' : '') + '&theme=' + cell.theme;
    const shellUp = async () => (await page.locator('[data-shell-tab],[data-shell-place]').count()) > 0;
    const settleHome = async () => { const ok = await settleHome0(); if (ok && (await shellUp())) return true; out.reloads = (out.reloads || 0) + 1; await page.goto(url0); await page.waitForTimeout(1500); await inject(page); return (await page.evaluate(GEO)).layers === 0; };
    const settleHome0 = async () => { for (let i = 0; i < 4; i++) { const g = await page.evaluate(GEO); if (g.layers === 0) return true; await page.keyboard.press('Escape'); await page.waitForTimeout(350); const g2 = await page.evaluate(GEO); if (g2.layers < g.layers) continue; const b = page.getByRole('button', { name: /^(‹ )?(back|done|close|‹ sections|‹ your plan|cancel|not now|dismiss|got it|back to all sections)$/i }).last(); if (await b.count() && await b.isVisible().catch(() => false)) { await b.click({ timeout: 2000 }).catch(() => {}); await page.waitForTimeout(350); } else { await page.mouse.click(4, 4).catch(() => {}); await page.waitForTimeout(300); } } return (await page.evaluate(GEO)).layers === 0; };

    // The door list for THIS cell: the four places, every Your plan row and part, and the three buttons that sit beside them.
    await goPlan();
    const keys = await page.evaluate(() => [...document.querySelectorAll('[data-yp-section], [data-side-section]')].map((e) => 'sec:' + (e.getAttribute('data-yp-section') || e.getAttribute('data-side-section'))).concat([...document.querySelectorAll('[data-yp-part]')].map((e) => 'part:' + e.getAttribute('data-yp-part'))));
    const doors = [...['next', 'plan', 'day', 'after'].map((k) => 'tab:' + k), ...[...new Set(keys)], 'btn:Search', 'btn:Settings', 'btn:Feeling stuck?'];
    out.doorKeys = doors;
    const locFor = (k) => { const [t, v] = [k.split(':')[0], k.slice(k.indexOf(':') + 1)];
      if (t === 'tab') return page.locator(`[data-shell-tab="${v}"],[data-shell-place="${v}"]`).first();
      if (t === 'sec') return page.locator(`[data-yp-section="${v}"]:visible, [data-side-section="${v}"]:visible`).first();
      if (t === 'part') return page.locator(`[data-yp-part="${v}"]`).first();
      return page.getByRole('button', { name: new RegExp('^' + v.replace(/[?]/g, '\\?') + '$', 'i') }).first(); };
    for (const k of doors) {
      if (Date.now() - t0 > 8 * 60_000) { out.doors.push({ key: k, skipped: 'cell time budget' }); continue; }
      const d = { key: k };
      try {
        await settleHome(); if (!k.startsWith('tab:') && !k.startsWith('btn:')) await goPlan(); else if (k === 'btn:Settings' || k === 'btn:Search' || k === 'btn:Feeling stuck?') { /* from the current place */ }
        const loc = locFor(k); d.found = (await loc.count()) > 0; d.visible = d.found && (await loc.isVisible().catch(() => false));
        if (!d.visible) { d.reached = false; d.why = d.found ? 'present, not visible at this size' : 'no such door in this cell'; out.doors.push(d); continue; }
        const before = await snap(page);
        const m0 = rec.errors.length;
        await tap(loc).catch((e) => { d.tapErr = String(e.message).split('\n')[0].slice(0, 90); });
        await page.waitForTimeout(950);
        const after = await snap(page); await inject(page);
        const g1 = await page.evaluate(GEO);
        d.moved = keyOf(before) !== keyOf(after) || after.layers !== before.layers || after.url !== before.url;
        d.title = after.title || after.pane || after.heads[0] || ''; d.layerKind = after.layerKind; d.layers = after.layers; d.key2 = keyOf(after); d.h1 = after.h1; d.heads = after.heads.slice(0, 2);
        d.geo = g1; d.clipped = g1.bottom > g1.vh + 2 || g1.right > g1.vw + 2; d.hOverflow = g1.sw > g1.vw + 1;
        const list = await controls(page); d.controls = list.filter((c) => !c.chrome).length; d.disabled = list.filter((c) => c.disabled).map((c) => ({ name: c.name.slice(0, 50), explained: !!explained(c), title: c.title, near: c.near.slice(0, 90) }));
        const ex = exitsIn(list); d.exitControls = ex.map((c) => c.name).slice(0, 4); d.exitInView = ex.some((c) => c.onScreen);
        d.errors = rec.errors.slice(m0);
        if (!d.moved) { d.reached = false; d.why = 'pressed, nothing changed'; await page.screenshot({ path: ROOT + `shots/sweep/${id}-${slug(k)}-nochange.png` }).catch(() => {}); out.doors.push(d); continue; }
        d.reached = true;
        // ROTATION (iPad and phone): turn, look, turn back, look.
        if (cell.rot) {
          const r = { }; const tv = TURN(cell.vp);
          await page.setViewportSize({ width: tv.w, height: tv.h }); await page.waitForTimeout(900); await inject(page);
          const s2 = await snap(page); const g2 = await page.evaluate(GEO); const l2 = await controls(page); const e2 = exitsIn(l2);
          await page.setViewportSize({ width: cell.vp.w, height: cell.vp.h }); await page.waitForTimeout(900); await inject(page);
          const s3 = await snap(page); const g3 = await page.evaluate(GEO); const l3 = await controls(page); const e3 = exitsIn(l3);
          r.key = [keyOf(after), keyOf(s2), keyOf(s3)]; r.layers = [g1.layers, g2.layers, g3.layers]; r.stacked = g2.layers > g1.layers || g3.layers > g1.layers; r.stackTitle = r.stacked ? (s2.layers > after.layers ? s2.title || s2.heads[0] : s3.title || s3.heads[0]) : '';
          const ident = (x) => [x.title, x.pane, ...x.heads].filter(Boolean).map((t) => String(t).toLowerCase().slice(0, 40)); const sameId = (a, b) => ident(a).some((t) => ident(b).includes(t)); r.sameScreen = sameId(after, s2) && sameId(after, s3); r.id2 = ident(s2).slice(0, 2); r.id3 = ident(s3).slice(0, 2); r.focusIn = [g1.focusIn, g2.focusIn, g3.focusIn]; r.focus = [g1.focus, g2.focus, g3.focus];
          r.clip = [d.clipped, g2.bottom > g2.vh + 2 || g2.right > g2.vw + 2, g3.bottom > g3.vh + 2 || g3.right > g3.vw + 2]; r.hOverflow = [g1.sw > g1.vw + 1, g2.sw > g2.vw + 1, g3.sw > g3.vw + 1];
          r.exitInView = [d.exitInView, e2.some((c) => c.onScreen), e3.some((c) => c.onScreen)]; r.exits = [ex.length, e2.length, e3.length]; r.textLen = [g1.textLen, g2.textLen, g3.textLen]; r.scroll = [after.scroll, s2.scroll, s3.scroll];
          r.lostExit = (d.exitInView || ex.length > 0) && (!r.exitInView[1] && e2.length === 0);
          r.stateLost = Math.abs(g1.textLen - g3.textLen) > Math.max(60, g1.textLen * 0.25);
          if (r.stacked || !r.sameScreen || r.clip[1] || r.hOverflow[1] || r.lostExit) await page.screenshot({ path: ROOT + `shots/sweep/${id}-${slug(k)}-rot.png` }).catch(() => {});
          d.rot = r;
        }
        // EXITS: Escape first (what a keyboard host does), then a visible Back/Done, then the tap outside.
        const g = await page.evaluate(GEO);
        if (g.layers > 0) {
          await page.keyboard.press('Escape'); await page.waitForTimeout(450);
          const e1 = await page.evaluate(GEO); const s1 = await snap(page);
          if (e1.layers < g.layers || keyOf(s1) !== d.key2) d.exit = 'escape';
          else { const b = page.getByRole('button', { name: /^(‹ )?(back|done|close|‹ sections|‹ your plan|cancel|not now|dismiss|got it|✕|×|back to all sections)$/i }).last();
            if (await b.count() && await b.isVisible().catch(() => false)) { await b.click({ timeout: 2000 }).catch(() => {}); await page.waitForTimeout(450); const e2 = await page.evaluate(GEO); d.exit = e2.layers < g.layers ? 'button (Escape did nothing)' : 'NONE'; }
            else { await page.mouse.click(4, 4).catch(() => {}); await page.waitForTimeout(450); const e3 = await page.evaluate(GEO); d.exit = e3.layers < g.layers ? 'outside tap only (Escape and buttons did nothing)' : 'NONE'; }
          }
          if (d.exit === 'NONE') await page.screenshot({ path: ROOT + `shots/sweep/${id}-${slug(k)}-NOEXIT.png` }).catch(() => {});
        } else d.exit = 'n/a (page, not a layer)';
      } catch (e) { d.crash = String(e.message).split('\n')[0].slice(0, 140); }
      out.doors.push(d);
      writeFileSync(DATA + 'sweep-' + id + '.json', JSON.stringify(out, null, 1));
    }
    out.errors = rec.errors.slice(0, 20); out.expected401 = rec.expected401.slice(0, 5); out.minutes = +((Date.now() - t0) / 60000).toFixed(1);
    writeFileSync(DATA + 'sweep-' + id + '.json', JSON.stringify(out, null, 1));
    const rd = out.doors.filter((x) => x.reached).length;
    console.log('SWEEP', id, 'doors', out.doors.length, 'reached', rd, 'notReached', out.doors.filter((x) => x.reached === false).length, 'noExit', out.doors.filter((x) => x.exit === 'NONE').length, 'min', out.minutes);
    await ctx.close();
  });
}

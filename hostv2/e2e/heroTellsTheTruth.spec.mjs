// ─── THE HERO TELLS THE TRUTH (owner 12/14/2026: "the hero has to be honest with the rest of screen") ───
// Three contradictions an independent audit found (docs/audits/2026-12-14_HERO_HONESTY_AUDIT.md), now guarded:
//   R2  the Today's-session tile and the Calendar rail said "nothing due today" over a row that says "N days late".
//   R1  the calm entry said "Everything else can wait." over a "Then, in order" aside that lists a late row (owner ruled: the line drops).
//   R3  on a phone turned sideways the budget answer's primary key sat 371 to 628 px below the fold.
// Checks are the audit's L1, C3 and R4, re-written to be stable (the audit's own notes list R6 and R8 as harness errors; they are not carried).
// Expected values come from the seed and the pinned clock, never from the screen: which plans HAVE a late row is read off the seed
// (timeline lead days against the pinned date; the cookout's seed carries a decision the engine reads as 10 days late). Local e2e build only;
// made-up plans (@example.com); nothing is bought, sent or deleted. HT_SHOTS=<dir> also writes the screens for a before/after pixel compare.
import fs from 'node:fs';
import { test, expect, settled, openSectionByName } from './fixtures.mjs';
import { newPage } from './focusLandingKit.mjs';

const PLANS = JSON.parse(fs.readFileSync(new URL('./heroTruthPlans.json', import.meta.url), 'utf8'));
const SHOTS = process.env.HT_SHOTS || null;
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });

const VP = {
  D: { name: '1440x900', w: 1440, h: 900, touch: false },
  IL: { name: '1180x820', w: 1180, h: 820, touch: true },
  IP: { name: '820x1180', w: 820, h: 1180, touch: true },
  P: { name: '390x844', w: 390, h: 844, touch: true, mobile: true },
  PL: { name: '844x390', w: 844, h: 390, touch: true, mobile: true },
  PL2: { name: '740x360', w: 740, h: 360, touch: true, mobile: true },
  PL3: { name: '667x375', w: 667, h: 375, touch: true, mobile: true },
};
const pad = (n) => String(n).padStart(2, '0');
const addDays = (iso, n) => { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
const g = (n, rsvp) => ({ id: 'g' + n, name: 'Guest Number' + n, rsvp, email: 'g' + n + '@example.com' });
const COOKOUT = { id: 'ht-cookout', name: 'Todd’s Winter Cookout', type: 'Cookout', createdAt: '2026-10-01', date: '2026-12-18', startTime: '15:00', startTimeSource: 'host',
  venue: 'Elm Court Hall', venueAddress: '42 Elm Ct, Springfield, VA 22150', guestMode: 'list', guestEstimate: 12, guestCountSource: 'host',
  guests: Array.from({ length: 12 }, (_, i) => g(i, i < 7 ? 'Yes' : 'Pending')), vendors: [], budget: [], timeline: [] };
// every plan at "ask" (the budget is next), four days out; the typed plans' dates are the seed's
const PLAN = { cookout: { ev: COOKOUT, today: '2026-12-14' } };
for (const k of Object.keys(PLANS)) PLAN[k] = { ev: PLANS[k], today: addDays(PLANS[k].date, -4) };
// the seed says which plans carry something late on the day: a timeline step whose lead time has passed, or (cookout) the engine's own decision
const seedHasLate = (k) => k === 'cookout' || PLAN[k].ev.timeline.some((t) => !t.done && Number.isFinite(t.leadDays) && addDays(PLAN[k].ev.date, t.leadDays) < PLAN[k].today);

async function boot(browser, { vp, ev, today, skipCalm = false }) {
  const { ctx, page } = await newPage(browser, vp);
  const errors = []; page.on('pageerror', (e) => errors.push(String((e && e.message) || e)));
  await page.clock.setFixedTime(new Date(today + 'T10:00:00'));
  await page.addInitScript(([e, skip]) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); if (skip) sessionStorage.setItem('ngw-neu-calm-seen', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); localStorage.setItem('ngw-theme', 'dark');
  }, [ev, skipCalm]);
  await page.goto('?elegant=1&neu=1&theme=dark&noanalytics=1');
  await settled(page);
  return { ctx, page, errors };
}
const closeCalm = async (page) => { const go = page.locator('[data-neu-calm-go]'); if (await go.count()) { await go.first().click(); await page.waitForTimeout(700); } };
const shot = async (page, name) => { if (SHOTS) await page.screenshot({ path: SHOTS + '/' + name + '.png' }); };

// what is on the screen, read in the page: visible text only
const readNext = (page) => page.evaluate(() => {
  const vis = (e) => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && !e.closest('[inert]'); };
  const T = (e) => (e ? e.innerText.replace(/\s+/g, ' ').trim() : null);
  const board = document.querySelector('.board[data-shell-view="next"]');
  const tile = document.querySelector('[data-dn-tile="session"]');
  const rail = document.querySelector('[data-vp-rail]');
  const railToday = rail ? rail.querySelector('.neu-rail-b.is-today') : null;
  const lateRows = [...(board || document.body).querySelectorAll('.then-fold *, .then-fold')].filter((e) => vis(e) && e.children.length === 0 && /\b\d+ days? late\b/.test(e.textContent)).map((e) => e.textContent.replace(/\s+/g, ' ').trim());
  return {
    board: !!board && vis(board), tile: tile && vis(tile) ? T(tile) : null, tileWords: tile && vis(tile) ? T(tile.querySelector('small')) : null,
    tileN: tile && vis(tile) ? T(tile.querySelector('[data-dn-tile-n]')) : null,
    rail: rail && vis(rail) ? T(rail) : null, railToday: railToday && vis(railToday) ? T(railToday) : null, // sideways under 500px tall the rail steps aside (R3); a hidden rail says nothing
    lateRows, text: T(board) || '',
  };
});
const lateWord = (s) => { const m = /\b(\d+) late\b/.exec(s || ''); return m ? Number(m[1]) : null; };

// ── R2: "nothing due today" never sits over a row that says it is late ──
const R2_CELLS = [
  ...['cookout', 'couples', 'wedding'].flatMap((k) => ['D', 'IL', 'IP', 'P', 'PL'].map((v) => [k, v])),
  ...['birthday', 'elopement', 'group'].flatMap((k) => ['D', 'P'].map((v) => [k, v])),
];
for (const [k, v] of R2_CELLS) {
  test(`R2 ${k} ${VP[v].name}: "nothing due today" never sits over a late row`, async ({ browser }) => {
    test.setTimeout(120_000);
    const { ev, today } = PLAN[k];
    expect(seedHasLate(k), 'the seed carries something late, so this cell can fail').toBe(true);
    const { ctx, page } = await boot(browser, { vp: VP[v], ev, today, skipCalm: true });
    try {
      const n = await readNext(page);
      expect(n.board, 'Next step is up').toBe(true);
      // the screen is not vacuous: it shows a late row (the Then list) or the rail's own late count
      // (the portrait phone draws neither the tile nor the rail, so it has nothing to contradict; it is kept to prove the string never appears there)
      // (sideways the rail steps aside and the Then list is below the fold, so the tile's own count stands in; every seed here has late rows by construction)
      const showsLate = n.lateRows.length > 0 || lateWord(n.railToday) > 0 || lateWord(n.tileWords) > 0;
      if (n.tile || n.rail) expect(showsLate, 'a late row is on this screen: ' + JSON.stringify({ rows: n.lateRows, rail: n.railToday })).toBe(true);
      const said = [n.tile, n.rail, n.railToday].filter(Boolean).join(' | ');
      expect(/nothing due today/i.test(said), '"nothing due today" over a late row: ' + said).toBe(false);
      if (n.tile) {
        // the tile and the rail's today bead count the same late rows
        const tl = lateWord(n.tileWords);
        expect(tl, 'the tile counts what is late: ' + n.tile).toBeGreaterThan(0);
        if (n.railToday && lateWord(n.railToday) != null) expect(lateWord(n.railToday), 'rail and tile agree on how many are late').toBe(tl);
      }
      await shot(page, `r2-${k}-${VP[v].name}`);
    } finally { await ctx.close(); }
  });
}
// and the words stay true when nothing is late at all: a plan 35 days out with every question answered says "nothing due today"
test('R2 nothing late: the tile still says "nothing due today"', async ({ browser }) => {
  test.setTimeout(120_000);
  const ev = { ...COOKOUT, id: 'ht-quiet', date: '2027-01-18', totalBudget: 1200, guestEstimate: 8, guests: [1, 2, 3, 4, 5, 6, 7, 8].map((n) => g(n, 'Maybe')),
    dietaryNoted: true, rainPlan: 'Move it indoors', must_have_moment: 'The toast', venueConfirmed: true,
    foodChoices: { grill_master: 'Host grills', cooking_model: 'Host cooks everything', drinks: 'Red drink + soda + water (family-friendly)', music: 'Curated playlist + good speaker', game_day: 'No — cookout only', shade_seating: 'Existing patio/yard shade' } };
  const { ctx, page } = await boot(browser, { vp: VP.D, ev, today: '2026-12-14', skipCalm: true });
  try {
    const n = await readNext(page);
    expect(n.lateRows, 'nothing is late on this plan').toEqual([]);
    if (n.tile) expect(n.tile).toMatch(/nothing due today/i);
  } finally { await ctx.close(); }
});

// ── R1: the calm entry never promises "Everything else can wait." over a late row in its own aside ──
const readCalm = (page) => page.evaluate(() => {
  const vis = (e) => { if (!e) return false; const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none'; };
  const T = (e) => (e ? e.innerText.replace(/\s+/g, ' ').trim() : null);
  const c = document.querySelector('[data-neu-calm]'); if (!c) return null;
  const side = c.querySelector('[data-neu-calm-side]');
  const wait = c.querySelector('.neu-calm-wait');
  const asideRows = side && vis(side) ? [...side.querySelectorAll('.neu-calm-row, .neu-calm-lead')].filter(vis).map((e) => ({ lead: e.classList.contains('neu-calm-lead'), text: T(e) })) : [];
  return { asideShown: vis(side), waitShown: vis(wait), waitText: wait ? T(wait) : null, asideRows };
});
const lateInAside = (c) => c.asideRows.filter((r) => /\blate\b/i.test(r.text));
const R1_CELLS = [
  ...['cookout', 'couples', 'wedding'].flatMap((k) => ['D', 'IL'].map((v) => [k, v])),
  ...['birthday', 'elopement', 'group'].map((k) => [k, 'D']),
  ['cookout', 'P'], ['cookout', 'IP'],
];
// the audit found a late row in the aside for these (so the check below cannot pass by there being nothing to check)
const MUST_LIST_LATE = new Set(['cookout D', 'wedding D', 'birthday D']);
for (const [k, v] of R1_CELLS) {
  test(`R1 ${k} ${VP[v].name}: the calm entry's wait line is true`, async ({ browser }) => {
    test.setTimeout(120_000);
    const { ev, today } = PLAN[k];
    const { ctx, page } = await boot(browser, { vp: VP[v], ev, today });
    try {
      await expect(page.locator('[data-neu-calm]')).toBeVisible({ timeout: 15_000 });
      const c = await readCalm(page);
      await shot(page, `r1-${k}-${VP[v].name}`);
      if (MUST_LIST_LATE.has(k + ' ' + v)) expect(lateInAside(c).length, 'the aside lists a late row, so C3 can fail here').toBeGreaterThan(0);
      if (c.asideShown && lateInAside(c).length) {
        // C3: a late row listed in the aside means the wait promise is gone
        expect(c.waitShown, '"Everything else can wait." over: ' + lateInAside(c)[0].text).toBe(false);
      } else {
        // nothing late in the aside (or no aside): the line is true and stays
        expect(c.waitShown, 'the wait line stays where nothing in the aside is late').toBe(true);
        expect(c.waitText).toBe('Everything else can wait.');
      }
    } finally { await ctx.close(); }
  });
}
// a late LEAD is in the aside too. The owner's ruling (drop the line whenever the aside lists a late row) applied literally: "Book the tent rental, 10 days late"
// as the lead, nothing late after it, drops the line (independent score 12/15: 8 cells; the first build kept it).
test('R1 a late LEAD with nothing late after it drops "Everything else can wait." too', async ({ browser }) => {
  test.setTimeout(120_000);
  const ev = { ...COOKOUT, id: 'ht-leadlate', totalBudget: 1200, dietaryNoted: true, rainPlan: 'Move it indoors', must_have_moment: 'The toast', venueConfirmed: true,
    foodChoices: { grill_master: 'Host grills', cooking_model: 'Host cooks everything', drinks: 'Red drink + soda + water (family-friendly)', music: 'Curated playlist + good speaker', game_day: 'No — cookout only', shade_seating: 'Existing patio/yard shade' },
    guests: [1, 2, 3, 4, 5, 6, 7, 8].map((n) => g(n, 'Maybe')), guestEstimate: 8, date: '2026-12-24',
    timeline: [{ id: 'late1', week: '2 weeks out', leadDays: -20, task: 'Book the tent rental', done: false, owner: '', category: 'planning' }] };
  const { ctx, page } = await boot(browser, { vp: VP.D, ev, today: '2026-12-14' });
  try {
    await expect(page.locator('[data-neu-calm]')).toBeVisible({ timeout: 15_000 });
    const c = await readCalm(page);
    expect(c.asideShown, 'the aside is up at 1440').toBe(true);
    expect(c.asideRows.some((r) => r.lead && /\blate\b/i.test(r.text)), 'the lead is the late one: ' + JSON.stringify(c.asideRows)).toBe(true);
    expect(lateInAside(c).filter((r) => !r.lead), 'nothing late after the lead').toEqual([]);
    expect(c.waitShown, 'the aside lists a late row (the lead), so the line is not said').toBe(false);
  } finally { await ctx.close(); }
});
// ── R2b: ONE late count. The tile, the rail, the checklist's pill and the Calendar's Past due all say the same N (independent score 12/15: 11 over 31) ──
// Expected N comes from the seed: open timeline steps whose lead date has passed on the pinned day. (The cookout has no timeline; its one late row is the engine's decision.)
// (a step the plan itself proves handled is not open: the group's "Offer two or three date ranges" is settled by the date the plan already holds)
const seedLateN = (k) => k === 'cookout' ? 1 : PLAN[k].ev.timeline.filter((t) => !t.done && Number.isFinite(t.leadDays) && addDays(PLAN[k].ev.date, t.leadDays) < PLAN[k].today
  && !(PLAN[k].ev.date && /^Offer two or three date ranges/.test(t.task))).length;
for (const k of ['couples', 'wedding', 'elopement', 'group']) for (const v of ['D', 'IL']) {
  test(`R2b ${k} ${VP[v].name}: the tile, the rail, the checklist and the Calendar say the same late count`, async ({ browser }) => {
    test.setTimeout(120_000);
    const { ev, today } = PLAN[k];
    const want = seedLateN(k);
    expect(want, 'the seed has late steps').toBeGreaterThan(0);
    const { ctx, page } = await boot(browser, { vp: VP[v], ev, today, skipCalm: true });
    try {
      const said = await page.evaluate(() => {
        const out = [];
        for (const e of document.querySelectorAll('body *')) {
          if (e.children.length) continue; const r = e.getBoundingClientRect(); if (!(r.width > 0 && r.height > 0)) continue;
          const t = (e.textContent || '').replace(/\s+/g, ' ').trim(); const m = /^(?:.*— )?(\d+) late$/.exec(t);
          if (m) out.push({ n: Number(m[1]), where: e.className.toString().slice(0, 24) + ' <' + String(e.parentElement.className).slice(0, 24) + '>' });
        }
        return out;
      });
      expect(said.length, 'the screen says "N late" at least on the tile and the checklist: ' + JSON.stringify(said)).toBeGreaterThanOrEqual(2);
      for (const s of said) expect(s.n, `"${s.n} late" (${s.where}) against the seed's ${want}`).toBe(want);
      await openSectionByName(page, 'Calendar'); await settled(page);
      const lbl = await page.locator('[data-cal-late] .cal-group-label').first().innerText();
      expect(Number((lbl.match(/(\d+)/) || [])[1]), 'the Calendar\'s Past due: ' + lbl).toBe(want);
    } finally { await ctx.close(); }
  });
}
// ── R3: sideways, the budget answer's primary key is reachable at once ──
const KEY = '[data-budget-plan], .neu-bd-save';
const measureKey = (page) => page.evaluate((sel) => {
  const vis = (e) => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none'; };
  const k = [...document.querySelectorAll(sel)].find(vis);
  if (!k) return null;
  const r = k.getBoundingClientRect();
  const pe = k.style.pointerEvents; k.style.pointerEvents = 'auto'; // a disabled key ignores hits; what matters is whether anything is drawn over it
  const hit = document.elementFromPoint(Math.min(innerWidth - 1, Math.max(0, r.left + r.width / 2)), Math.min(innerHeight - 1, Math.max(0, r.top + r.height / 2)));
  k.style.pointerEvents = pe;
  // an ancestor that clips the key's own box (vh clipping)
  let clippedBy = null;
  for (let e = k.parentElement; e && e !== document.documentElement; e = e.parentElement) {
    const cs = getComputedStyle(e); if (cs.overflowY === 'visible' && cs.overflowX === 'visible') continue;
    const er = e.getBoundingClientRect();
    if (er.height > 0 && (r.bottom > er.bottom + 1 || r.top < er.top - 1) && !(e.scrollHeight > e.clientHeight + 1 && /auto|scroll/.test(cs.overflowY))) { clippedBy = e.className.toString().slice(0, 40); break; }
  }
  const a = document.activeElement;
  return { text: k.innerText.trim(), top: Math.round(r.top), bottom: Math.round(r.bottom), h: Math.round(r.height), vh: innerHeight, vw: innerWidth,
    belowFold: Math.max(0, Math.round(r.bottom - innerHeight)), aboveFold: Math.max(0, Math.round(-r.top)), covered: !(hit && (k === hit || k.contains(hit))), hit: hit ? String(hit.className).slice(0, 40) : null,
    focusOnKey: a === k, disabled: !!k.disabled, clippedBy, sw: document.documentElement.scrollWidth };
}, KEY);
const R3_TYPES = ['cookout', 'couples', 'wedding', 'birthday', 'elopement', 'group'];
for (const k of R3_TYPES) for (const v of ['PL', 'PL2', 'PL3']) {
  test(`R3 ${k} ${VP[v].name}: the budget key is above the fold, uncovered, at first paint`, async ({ browser }) => {
    test.setTimeout(120_000);
    const { ev, today } = PLAN[k];
    const { ctx, page } = await boot(browser, { vp: VP[v], ev, today, skipCalm: true });
    try {
      const m = await measureKey(page);
      expect(m, 'the budget answer has a primary key on this screen').not.toBeNull();
      await shot(page, `r3-${k}-${VP[v].name}`);
      expect(m.belowFold, `the key (${m.text}) bottom ${m.bottom} against a ${m.vh}px fold`).toBe(0);
      expect(m.aboveFold, 'and not scrolled off the top').toBe(0);
      expect(m.covered, 'not covered by another element (hit ' + m.hit + ')').toBe(false);
      expect(m.clippedBy, 'no ancestor clips it').toBeNull();
      expect(m.h, 'still a real tap target').toBeGreaterThanOrEqual(44);
      expect(m.sw, 'no sideways scroll').toBeLessThanOrEqual(m.vw + 1);
    } finally { await ctx.close(); }
  });
}
// the ROTATION itself: portrait, sideways, portrait. The picked answer survives, focus stays on the key, the key is reachable each time.
for (const k of ['cookout', 'couples', 'wedding']) {
  test(`R3 rotation ${k}: 390x844 to 844x390 and back keeps the answer, the focus and the key`, async ({ browser }) => {
    test.setTimeout(150_000);
    const { ev, today } = PLAN[k];
    const { ctx, page } = await boot(browser, { vp: VP.P, ev, today, skipCalm: true });
    try {
      const rows = page.locator('.board[data-shell-view="next"] .optrow');
      let picked = null;
      if (await rows.count() > 1) { await rows.nth(1).tap(); await page.waitForTimeout(300); picked = await page.evaluate(() => [...document.querySelectorAll('.board[data-shell-view="next"] .optrow')].map((o) => o.getAttribute('aria-checked'))); }
      await page.locator(KEY).first().focus();
      const m0 = await measureKey(page);
      await page.setViewportSize({ width: 844, height: 390 }); await page.waitForTimeout(900);
      const m1 = await measureKey(page);
      await shot(page, `r3-rot-${k}-844x390`);
      const picked1 = picked && await page.evaluate(() => [...document.querySelectorAll('.board[data-shell-view="next"] .optrow')].map((o) => o.getAttribute('aria-checked')));
      await page.setViewportSize({ width: 390, height: 844 }); await page.waitForTimeout(900);
      const m2 = await measureKey(page);
      const picked2 = picked && await page.evaluate(() => [...document.querySelectorAll('.board[data-shell-view="next"] .optrow')].map((o) => o.getAttribute('aria-checked')));
      expect(m0 && m1 && m2, 'the key exists in all three orientations').toBeTruthy();
      expect(m1.belowFold, `sideways: key bottom ${m1.bottom} against ${m1.vh}`).toBe(0);
      expect(m1.covered, 'sideways: not covered (hit ' + m1.hit + ')').toBe(false);
      expect(m1.clippedBy, 'sideways: no vh clipping').toBeNull();
      if (!m0.disabled) { // a disabled key (the dial at $0) cannot hold focus at all
        expect(m1.focusOnKey, 'focus stays on the key sideways').toBe(true);
        expect(m2.focusOnKey, 'and back in portrait').toBe(true);
      }
      // the scroller restores its own offset on the turn back (13 to 15px either way), so compare with a tolerance: the sideways rules must not leave the portrait layout moved
      expect(Math.abs(m2.bottom - m0.bottom), 'portrait again: the key is where it was (' + m0.bottom + ' then ' + m2.bottom + ')').toBeLessThanOrEqual(16);
      if (picked) { expect(picked1, 'the picked answer survives turning sideways').toEqual(picked); expect(picked2, 'and turning back').toEqual(picked); }
      // the key's words follow the pick the same in both orientations
      expect(m1.text).toBe(m0.text);
      expect(m2.text).toBe(m0.text);
    } finally { await ctx.close(); }
  });
}

// ── screens for the before/after pixel compare (only when HT_SHOTS is set): the portrait phone, both iPads, the desktop ──
if (SHOTS) for (const k of ['cookout', 'couples']) for (const v of ['P', 'IP', 'IL', 'D']) {
  test(`shots ${k} ${VP[v].name}`, async ({ browser }) => {
    test.setTimeout(120_000);
    const { ev, today } = PLAN[k];
    const { ctx, page } = await boot(browser, { vp: VP[v], ev, today, skipCalm: true });
    try { await page.waitForTimeout(600); await page.screenshot({ path: SHOTS + `/px-${k}-${VP[v].name}.png` }); } finally { await ctx.close(); }
  });
}

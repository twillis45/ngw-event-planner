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
import { test, expect, settled, openSectionByName, litKeyInPage } from './fixtures.mjs';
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
  W: { name: '1280x654', w: 1280, h: 654, touch: false },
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
// The elopement was saved before every plan that serves food asked about allergies (J5, owner/wave3/WORDING.md, approved 12/31/2026): answered here, so its own steps are the late ones.
// It was saved before the plan asked about the drinks too (wave 3 batch 6): a late call is counted beside the steps, so it is answered.
PLAN.elopement.ev = { ...PLANS.elopement, allergiesNoted: true, foodChoices: { drinks: 'No alcohol' },
  timeline: [...PLANS.elopement.timeline, { id: `pbt-${PLANS.elopement.id}-hs-allergy`, task: 'Ask about food allergies', leadDays: -14, done: true, category: 'planning' }] };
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
    dietaryNoted: true, allergiesNoted: true, rainPlan: 'Move it indoors', must_have_moment: 'The toast', venueConfirmed: true,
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
  const ev = { ...COOKOUT, id: 'ht-leadlate', totalBudget: 1200, dietaryNoted: true, allergiesNoted: true, rainPlan: 'Move it indoors', must_have_moment: 'The toast', venueConfirmed: true,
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
// ── R2b: ONE late count. The tile, the rail, the checklist's pill and the Calendar's Late list all say the same N (independent score 12/15: 11 over 31) ──
// LATE AND DUE NOW ARE SAID APART (owner 12/26/2026, ruling 2: keep the app's "4 late · 6 due now"; the split is lib/openSteps, 12/19/2026). Expected values come
// from the seed: the past steps are the open ones whose lead date has passed on the pinned day; a step whose date fell before the plan was made is "due now",
// the rest are late. (The cookout has no timeline; its one late row is the engine's decision.)
// (a step the plan itself proves handled is not open: the group's "Offer two or three date ranges" is settled by the date the plan already holds)
const seedPast = (k) => PLAN[k].ev.timeline.filter((t) => !t.done && Number.isFinite(t.leadDays) && addDays(PLAN[k].ev.date, t.leadDays) < PLAN[k].today
  && !(PLAN[k].ev.date && /^Offer two or three date ranges/.test(t.task))
  // Under 8 people the visitors bureau step goes away (W21, owner/wave3/WORDING.md "Small trips", approved 12/31/2026).
  && !(PLAN[k].ev.guestEstimate < 8 && /-dest_t_cvb$/.test(t.id)));
// Which plans the app says apart today: the wedding. The couples, elopement and group trips' rails still call every past step late ("31 late" on the couples trip, where
// the split would say 11), so they keep the whole-past count they were held to: found 12/26/2026, not ruled, not changed here. Moving a plan into this set only tightens it.
const SAYS_DUE_NOW = new Set(['wedding']);
const seedLateN = (k) => k === 'cookout' ? 1 : seedPast(k).filter((t) => !SAYS_DUE_NOW.has(k) || addDays(PLAN[k].ev.date, t.leadDays) >= PLAN[k].ev.createdAt.slice(0, 10)).length;
for (const k of ['couples', 'wedding', 'elopement', 'group']) for (const v of ['D', 'IL']) {
  test(`R2b ${k} ${VP[v].name}: the tile, the rail, the checklist and the Calendar say the same late count`, async ({ browser }) => {
    test.setTimeout(120_000);
    const { ev, today } = PLAN[k];
    const want = seedLateN(k), dueNow = seedPast(k).length - want;
    expect(want, 'the seed has late steps').toBeGreaterThan(0);
    const { ctx, page } = await boot(browser, { vp: VP[v], ev, today, skipCalm: true });
    try {
      const said = await page.evaluate(() => {
        const out = [];
        for (const e of document.querySelectorAll('body *')) {
          // a link says where it opens in words only a screen reader gets (Ref.jsx, .sr-only): what is read here is what is drawn (12/26/2026: the tile's "4 late" was missed)
          if ([...e.children].some((k) => !k.classList.contains('sr-only'))) continue; const r = e.getBoundingClientRect(); if (!(r.width > 0 && r.height > 0)) continue;
          const t = [...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join('').replace(/\s+/g, ' ').trim(); const m = /^(?:.*— )?(\d+) late(?: · (\d+) due now)?$/.exec(t);
          if (m) out.push({ n: Number(m[1]), dueNow: m[2] == null ? null : Number(m[2]), where: e.className.toString().slice(0, 24) + ' <' + String(e.parentElement.className).slice(0, 24) + '>' });
        }
        return out;
      });
      expect(said.length, 'the screen says "N late" at least on the tile and the checklist: ' + JSON.stringify(said)).toBeGreaterThanOrEqual(2);
      for (const s of said) expect(s.n, `"${s.n} late" (${s.where}) against the seed's ${want}`).toBe(want);
      if (dueNow) expect(said.some((s) => s.dueNow != null), 'the steps that are due now, not late, are still said: ' + JSON.stringify(said)).toBe(true);
      for (const s of said) if (s.dueNow != null) expect(s.dueNow, `"${s.dueNow} due now" (${s.where}) against the seed's ${dueNow}`).toBe(dueNow);
      await openSectionByName(page, 'Calendar'); await settled(page);
      const lbl = await page.locator('[data-cal-late] .cal-group-label').first().innerText();
      expect(lbl.trim(), 'the Calendar\'s Late list: ' + lbl).toBe(`Late · ${want}`);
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
// ── R3b: EVERY ask the hero can draw keeps its key on the first screen sideways (independent score 12/15: the first R3 was one ask, the budget, on six plans) ──
// The asks are read off src/lib/heroAsk.js (ASK_KINDS, VENDOR_ASK_VERBS, SHELL_ASK_KINDS) and seeded; "TRIGGERED" lists the ones a seed can put on the Next-step screen.
// The others are NOT claimed (see the record): conflict, catering-count, rsvp, vendor-confirm/book/call/chase/pay/reconfirm, coi, decisions, food-provider/service/dietary,
// menu, get-food/supplies/drinks/food-drinks, do-shopping, catch-up. The seeds below put a "See what's below" calm hero there instead of an ask.
const Q0 = { ...COOKOUT, id: 'hts-quiet', date: '2027-01-18', totalBudget: 1200, guestEstimate: 8, guests: [1, 2, 3, 4, 5, 6, 7, 8].map((n) => g(n, 'Maybe')),
  dietaryNoted: true, allergiesNoted: true, rainPlan: 'Move it indoors', must_have_moment: 'The toast', venueConfirmed: true,
  foodChoices: { grill_master: 'Host grills', cooking_model: 'Host cooks everything', drinks: 'Red drink + soda + water (family-friendly)', music: 'Curated playlist + good speaker', game_day: 'No — cookout only', shade_seating: 'Existing patio/yard shade' } };
const Qv = (id, o) => ({ ...Q0, id: 'ht-ask-' + id, ...o });
const ASKS = {
  budget: { ev: Qv('budget', { totalBudget: undefined }), want: 'How much do you want to spend?', keys: ['[data-budget-plan]'] },
  'budget-over': { ev: Qv('over', { totalBudget: 100, budget: [{ id: 'b1', category: 'Food', label: 'Food', estimated: 900, actual: 900, amount: 900, paid: true }] }), want: 'Bring the plan inside your budget.', keys: ['.cta'] },
  guests: { ev: Qv('guests', { guests: [], guestEstimate: 0 }), want: 'Add who’s coming.', keys: ['input.bigval-input'] },
  location: { ev: Qv('town', { venue: '', venueAddress: '', venueConfirmed: false, venueKind: 'home' }), want: 'Add your address.', keys: ['input.field', 'button.cta'] },
  // Owner ruling 12/22-23/2026: a plan with no day lights ONE key and the hero holds no date input, so the ask's key is the lit .cta ("Pick the day", opens the day sheet), not input.field.
  date: { ev: Qv('date', { date: '' }), want: 'Add the day.', keys: ['.cta'] },
  'start-time': { ev: Qv('start', { startTime: '', startTimeSource: '' }), want: 'Confirm the start time.', keys: ['input[type="time"]', 'button.cta'] },
  // The seed clears the allergies' OWN flag too: the diets' flag no longer opens the allergy ask (owner, 12/22/2026: allergies and diets are two answers).
  'food-allergy': { ev: Qv('allergy', { dietaryNoted: false, allergiesNoted: false }), want: 'Who has a food allergy?', keys: ['.cta'] },
  'food-calls': { ev: Qv('foodcalls', { foodChoices: {} }), want: 'Make the food calls.', keys: ['.decopt', '[data-pick-go]'] },
};
const askToday = '2026-12-14';
const measureAsk = (page, keys) => page.evaluate((keys) => {
  const vis = (e) => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none'; };
  const es = document.querySelector('.board[data-shell-view="next"] .escreen.on'); if (!es) return { none: true };
  const ask = es.querySelector('.ask');
  // the share of the key's box that is on screen after every clipping ancestor and the viewport cut it (a scroll box that hides the key is not "inside the fold")
  const seenPct = (k) => {
    const r = k.getBoundingClientRect(); let l = Math.max(r.left, 0), t = Math.max(r.top, 0), rt = Math.min(r.right, innerWidth), b = Math.min(r.bottom, innerHeight);
    for (let a = k.parentElement; a && a !== document.documentElement; a = a.parentElement) {
      const cs = getComputedStyle(a); if (cs.overflowX === 'visible' && cs.overflowY === 'visible') continue;
      const c = a.getBoundingClientRect(); l = Math.max(l, c.left); t = Math.max(t, c.top); rt = Math.min(rt, c.right); b = Math.min(b, c.bottom);
    }
    return Math.round(100 * Math.max(0, rt - l) * Math.max(0, b - t) / (r.width * r.height));
  };
  const per = keys.map((sel) => {
    const els = [...es.querySelectorAll(sel)].filter(vis);
    return els.map((k) => {
      const r = k.getBoundingClientRect(); const pe = k.style.pointerEvents; k.style.pointerEvents = 'auto';
      const hit = document.elementFromPoint(Math.min(innerWidth - 1, Math.max(0, r.left + r.width / 2)), Math.min(innerHeight - 1, Math.max(0, r.top + r.height / 2))); k.style.pointerEvents = pe;
      return { sel, t: (k.innerText || k.getAttribute('aria-label') || k.placeholder || '').replace(/\s+/g, ' ').trim().slice(0, 24), top: Math.round(r.top), bottom: Math.round(r.bottom), h: Math.round(r.height), seen: seenPct(k), below: Math.max(0, Math.round(r.bottom - innerHeight)), covered: !(hit && (k === hit || k.contains(hit))), hit: hit ? String(hit.className).slice(0, 30) : null };
    });
  });
  return { ask: ask ? ask.innerText.trim() : null, vh: innerHeight, sw: document.documentElement.scrollWidth, vw: innerWidth, per };
}, keys);
for (const [name, A] of Object.entries(ASKS)) for (const v of ['PL', 'PL2', 'PL3']) {
  test(`R3b ask ${name} ${VP[v].name}: its key and field are inside the fold, uncovered`, async ({ browser }) => {
    test.setTimeout(120_000);
    const { ctx, page } = await boot(browser, { vp: VP[v], ev: A.ev, today: askToday, skipCalm: true });
    try {
      const m = await measureAsk(page, A.keys);
      expect(m.none, 'the Next-step ask is on screen').toBeFalsy();
      expect(m.ask, 'the seed draws the ask it names').toBe(A.want);
      await shot(page, `r3b-${name}-${VP[v].name}`);
      m.per.forEach((els, i) => expect(els.length, `${A.keys[i]} is on the ${name} ask`).toBeGreaterThan(0));
      for (const k of m.per.flat()) {
        expect(k.below, `${name}: ${k.sel} "${k.t}" bottom ${k.bottom} against a ${m.vh}px fold`).toBe(0);
        expect(k.seen, `${name}: ${k.sel} "${k.t}" is ${k.seen} percent seen after its clipping ancestors`).toBe(100);
        expect(k.covered, `${name}: ${k.sel} "${k.t}" is covered by ${k.hit}`).toBe(false);
      }
      expect(m.sw, 'no sideways scroll').toBeLessThanOrEqual(m.vw + 1);
    } finally { await ctx.close(); }
  });
}
// the address row on a wide screen: the field and its Save sit on one line, level, the field the wider (Save beside the field, never squeezing it)
for (const v of ['D', 'W']) test(`R3b address row ${VP[v].name}: the field and Save are level, the field wider`, async ({ browser }) => {
  test.setTimeout(120_000);
  const { ctx, page } = await boot(browser, { vp: VP[v], ev: ASKS.location.ev, today: askToday, skipCalm: true });
  try {
    const r = await page.evaluate(() => {
      const es = document.querySelector('.board[data-shell-view="next"] .escreen.on'); const R = (e) => { const b = e.getBoundingClientRect(); return { top: b.top, bottom: b.bottom, w: b.width }; };
      return { field: R(es.querySelector('input.field')), save: R(es.querySelector('button.cta')) };
    });
    expect(Math.abs(r.field.top - r.save.top), `field top ${r.field.top} against Save top ${r.save.top}`).toBeLessThanOrEqual(1);
    expect(Math.abs(r.field.bottom - r.save.bottom), `field bottom ${r.field.bottom} against Save bottom ${r.save.bottom}`).toBeLessThanOrEqual(1);
    expect(r.field.w, `field ${r.field.w}px against Save ${r.save.w}px`).toBeGreaterThan(r.save.w);
  } finally { await ctx.close(); }
});
// the address ask on the default shell's portrait phone and portrait tablet: ONE lit key (Save, waiting, its reason printed), whole on screen, the field not squeezed. Nothing guarded 820x1180 before the lit Save (a Save forced beside the field there sits misaligned under neu-ip.css's centered key width).
for (const v of ['P', 'IP']) test(`R3b address ask ${VP[v].name} (default shell): one lit key, Save and field fully seen`, async ({ browser }) => {
  test.setTimeout(120_000);
  const { ctx, page } = await boot(browser, { vp: VP[v], ev: ASKS.location.ev, today: askToday, skipCalm: true });
  try {
    const m = await measureAsk(page, ['input.field', 'button.cta']);
    expect(m.none, 'the Next-step ask is on screen').toBeFalsy();
    expect(m.ask).toBe('Add your address.');
    for (const k of m.per.flat()) {
      expect(k.below, `${k.sel} "${k.t}" bottom ${k.bottom} against a ${m.vh}px fold`).toBe(0);
      expect(k.seen, `${k.sel} "${k.t}" is ${k.seen} percent seen`).toBe(100);
      expect(k.covered, `${k.sel} "${k.t}" is covered by ${k.hit}`).toBe(false);
    }
    expect(m.per[1].length, 'one Save').toBe(1);
    expect(m.per[1][0].h, 'Save is a real tap target').toBeGreaterThanOrEqual(44);
    const lit = await litKeyInPage(page, (isLitKey) => [...document.querySelectorAll('.board[data-shell-view="next"] button, .board[data-shell-view="next"] a.cta, [data-shell-cta] button')].filter(isLitKey).map((e) => (e.innerText || '').trim()));
    expect(lit, 'exactly one lit key, Save').toEqual(['Save']);
    // Save is a row of its own under the field, or level with it and the field the wider: never half-beside it (rejected CSS put a 360px Save 15px above the field's line at 820x1180)
    const g = await page.evaluate(() => { const es = document.querySelector('.board[data-shell-view="next"] .escreen.on'); const R = (e) => { const b = e.getBoundingClientRect(); return { top: b.top, bottom: b.bottom, w: b.width }; }; return { f: R(es.querySelector('input.field')), s: R(es.querySelector('button.cta')) }; });
    const under = g.s.top >= g.f.bottom - 1; const level = Math.abs(g.s.bottom - g.f.bottom) <= 1 && Math.abs(g.s.top - g.f.top) <= 1 && g.f.w > g.s.w;
    expect(under || level, `Save top ${g.s.top} bottom ${g.s.bottom} width ${g.s.w} against the field top ${g.f.top} bottom ${g.f.bottom} width ${g.f.w}`).toBe(true);
    expect(m.sw, 'no sideways scroll').toBeLessThanOrEqual(m.vw + 1);
    await shot(page, `r3b-address-default-${VP[v].name}`);
  } finally { await ctx.close(); }
});
// the soft keyboard: a text field takes focus and the viewport loses 40 percent of its height. The field AND its key stay in view.
const KBD = [
  ['budget dial (couples)', 'couples', null, '.neu-bd-in', '.neu-bd-save', true],
  ['guest count', null, 'guests', 'input.bigval-input', null, false],
  ['address', null, 'location', 'input.field', 'button.cta', false],
];
for (const [label, plan, ask, fieldSel, keySel, needsTap] of KBD) for (const v of ['PL', 'PL2', 'PL3']) {
  test(`R3b keyboard ${label} ${VP[v].name}: the field and its key stay in view at 60 percent height`, async ({ browser }) => {
    test.setTimeout(150_000);
    const src = plan ? PLAN[plan] : { ev: ASKS[ask].ev, today: askToday };
    const { ctx, page } = await boot(browser, { vp: VP[v], ev: src.ev, today: src.today, skipCalm: true });
    try {
      let field = page.locator('.board[data-shell-view="next"] .escreen.on ' + fieldSel).first();
      await shot(page, `r3b-kbd0-${label.split(' ')[0]}-${VP[v].name}`);
      if (needsTap) { await page.locator('.board[data-shell-view="next"] .escreen.on .neu-bd-mid').first().tap({ timeout: 10_000 }); await page.waitForTimeout(300); field = page.locator('.board[data-shell-view="next"] .escreen.on ' + fieldSel).first(); }
      expect(await field.count(), 'the field is there').toBe(1);
      await shot(page, `r3b-kbd1-${label.split(' ')[0]}-${VP[v].name}`);
      await field.focus({ timeout: 10_000 }); await field.fill(ask === 'location' ? '42 Elm Ct' : '850', { timeout: 10_000 });
      await page.setViewportSize({ width: VP[v].w, height: Math.round(VP[v].h * 0.6) }); await page.waitForTimeout(900);
      await shot(page, `r3b-kbd2-${label.split(' ')[0]}-${VP[v].name}`);
      const r = await page.evaluate(([fs, ks]) => {
        const f = document.querySelector('.board[data-shell-view="next"] .escreen.on ' + fs); const kk = !ks ? null : [...document.querySelectorAll('.board[data-shell-view="next"] .escreen.on ' + ks)].find((e) => e.getBoundingClientRect().width > 0);
        const R = (e) => { if (!e) return null; const b = e.getBoundingClientRect(); return { top: Math.round(b.top), bottom: Math.round(b.bottom), h: Math.round(b.height) }; };
        return { vh: innerHeight, field: R(f), key: R(kk), focus: document.activeElement === f, value: f && f.value };
      }, [fieldSel, keySel]);
      expect(r.field, 'the field is drawn').not.toBeNull(); if (keySel) expect(r.key, 'the key is drawn').not.toBeNull();
      expect(r.field.top, `field top ${r.field.top}`).toBeGreaterThanOrEqual(0); expect(r.field.bottom, `field bottom ${r.field.bottom} against ${r.vh}`).toBeLessThanOrEqual(r.vh);
      if (keySel) { expect(r.key.top, `key top ${r.key.top}`).toBeGreaterThanOrEqual(0); expect(r.key.bottom, `key bottom ${r.key.bottom} against ${r.vh}`).toBeLessThanOrEqual(r.vh); }
      expect(r.value, 'what was typed is kept').toBe(ask === 'location' ? '42 Elm Ct' : '850'); expect(r.focus, 'focus stays in the field').toBe(true);
    } finally { await ctx.close(); }
  });
}
// the dial's tap target and number (independent score: 42px, and 22px down from 38)
for (const v of ['PL', 'PL2', 'PL3']) test(`R3b dial ${VP[v].name}: the tap target is at least 44px and the number at least 28px`, async ({ browser }) => {
  test.setTimeout(120_000);
  const { ev, today } = PLAN.couples;
  const { ctx, page } = await boot(browser, { vp: VP[v], ev, today, skipCalm: true });
  try {
    const d = await page.evaluate(() => { const m = document.querySelector('.board[data-shell-view="next"] .escreen.on .neu-bd-mid'); const a = document.querySelector('.board[data-shell-view="next"] .escreen.on .neu-bd-amt'); const ring = document.querySelector('.board[data-shell-view="next"] .escreen.on .neu-bd-ring');
      const mb = m.getBoundingClientRect(), ab = a.getBoundingClientRect(), rb = ring.getBoundingClientRect(); return { h: mb.height, w: mb.width, fs: parseFloat(getComputedStyle(a).fontSize), ringW: rb.width, amtW: ab.width }; });
    expect(d.h, 'tap target height').toBeGreaterThanOrEqual(44); expect(d.w, 'tap target width').toBeGreaterThanOrEqual(44);
    expect(d.fs, 'the dial number').toBeGreaterThanOrEqual(28); expect(d.amtW, 'the number sits inside its ring').toBeLessThanOrEqual(d.ringW);
  } finally { await ctx.close(); }
});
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

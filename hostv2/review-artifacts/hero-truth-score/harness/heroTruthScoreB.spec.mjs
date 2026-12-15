// R3 attack: every ask the seed can reach, sideways; keyboard; rotation mid-answer; dead ends. Records cells, verdicts computed afterwards.
import { test } from './fixtures.mjs';
import { PLANS, COOKOUT, QUIET, QUIET_TODAY, VP, boot, emit, addDays, g } from './heroTruthScoreKit.mjs';
const BUILD = process.env.HTS_BUILD || 'x';
const mk = (id, type, date) => ({ ...COOKOUT, id: 'hts-' + id, type, name: type + ' test', date });
const Q = (id, o) => ({ ev: { ...QUIET, id: 'hts-b-' + id, ...o }, today: QUIET_TODAY });
const vendor = (o) => ({ id: 'v1', name: 'Hearthstone Catering Co.', category: 'Catering', type: 'Catering', status: 'Pending', ...o });
const VARIANTS = {
  cookout: { ev: COOKOUT, today: '2026-12-14' }, couples: { ev: PLANS.couples, today: addDays(PLANS.couples.date, -4) }, wedding: { ev: PLANS.wedding, today: addDays(PLANS.wedding.date, -4) },
  birthday: { ev: PLANS.birthday, today: addDays(PLANS.birthday.date, -4) }, elopement: { ev: PLANS.elopement, today: addDays(PLANS.elopement.date, -4) }, group: { ev: PLANS.group, today: addDays(PLANS.group.date, -4) },
  retreat: { ev: mk('retreat', 'Team Retreat', '2026-12-22'), today: '2026-12-14' }, friendsgiving: { ev: mk('fg', 'Friendsgiving', '2026-12-22'), today: '2026-12-14' },
  shower: { ev: mk('sh', 'Baby Shower', '2026-12-22'), today: '2026-12-14' }, graduation: { ev: mk('gr', 'Graduation', '2026-12-22'), today: '2026-12-14' },
  quiet: Q('quiet', {}), noBudget: Q('nb', { totalBudget: undefined }), noGuests: Q('ng', { guests: [], guestEstimate: 0 }), noVenue: Q('nv', { venue: '', venueAddress: '', venueConfirmed: false }),
  noDate: Q('nd', { date: '' }), noStart: Q('ns', { startTime: '', startTimeSource: '' }), noDiet: Q('diet', { dietaryNoted: false }), noFood: Q('food', { foodChoices: {} }),
  vendorPending: Q('vp', { vendors: [vendor({})] }), vendorDeposit: Q('vd', { vendors: [vendor({ status: 'Booked', depositAmt: 500, depositPaid: false, contractTotal: 2000 })] }),
  overBudget: Q('ob', { totalBudget: 100, budget: [{ id: 'b1', category: 'Food', label: 'Food', estimated: 900, actual: 900, amount: 900, paid: true }] }),
  rsvpOut: Q('rsvp', { guests: Array.from({ length: 10 }, (_, i) => ({ ...g(i, 'Pending'), invitedAt: '2026-12-01' })), inviteSentAt: '2026-12-01', guestEstimate: 10 }),
  twoVendorsSameSlot: Q('conf', { vendors: [vendor({ id: 'v1', status: 'Booked', arrival: '15:00' }), vendor({ id: 'v2', name: 'Sweet DJ', category: 'DJ', status: 'Booked', arrival: '15:00' })] }),
  catering: Q('cat', { vendors: [vendor({ status: 'Booked', headcount: 40 })], guestEstimate: 8 }),
  today: { ev: { ...COOKOUT, id: 'hts-b-today', date: '2026-12-14' }, today: '2026-12-14' },
  twoDays: { ev: { ...COOKOUT, id: 'hts-b-2d', date: '2026-12-16' }, today: '2026-12-14' },
};
const probe = (page) => page.evaluate(() => {
  const vis = (e) => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none'; };
  const T = (e) => (e.innerText || e.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim().slice(0, 40);
  const board = document.querySelector('.board[data-shell-view="next"]'); const es = board && board.querySelector('.escreen.on');
  if (!es) return { none: true, h1: (document.querySelector('h1') || {}).innerText, body: document.body.innerText.replace(/\s+/g, ' ').slice(0, 160) };
  const R = (e) => { const r = e.getBoundingClientRect(); const pe = e.style.pointerEvents; e.style.pointerEvents = 'auto'; const hit = document.elementFromPoint(Math.min(innerWidth - 1, Math.max(0, r.left + r.width / 2)), Math.min(innerHeight - 1, Math.max(0, r.top + r.height / 2))); e.style.pointerEvents = pe;
    return { t: T(e), cls: String(e.className).slice(0, 36), top: Math.round(r.top), bot: Math.round(r.bottom), h: Math.round(r.height), below: Math.max(0, Math.round(r.bottom - innerHeight)), covered: !(hit && (hit === e || e.contains(hit))), dis: !!e.disabled }; };
  const ask = es.querySelector('.ask');
  const all = [...es.querySelectorAll('button, input, [role=radio], a[href]')].filter(vis);
  const prim = es.querySelector('.cta:not(.soft):not(.ghost)') || es.querySelector('[data-budget-plan], .neu-bd-save');
  const fs = (e) => e ? parseFloat(getComputedStyle(e).fontSize) : null;
  return { ask: ask ? ask.innerText.trim() : null, askR: ask && vis(ask) ? R(ask) : null, askFs: fs(ask), prim: prim && vis(prim) ? R(prim) : null, primCount: es.querySelectorAll('.cta').length,
    controls: all.map(R).slice(0, 16), ring: (() => { const r = es.querySelector('.neu-bd-ring'); return r ? { w: Math.round(r.getBoundingClientRect().width), fs: fs(es.querySelector('.neu-bd-amt')) } : null; })(),
    vh: innerHeight, vw: innerWidth, sw: document.documentElement.scrollWidth, docH: document.documentElement.scrollHeight, tabs: [...document.querySelectorAll('[data-shell-tab]')].filter(vis).map((e) => e.getAttribute('data-shell-tab')), rail: !!(document.querySelector('[data-vp-rail]') && vis(document.querySelector('[data-vp-rail]'))) };
});
for (const [name, { ev, today }] of Object.entries(VARIANTS)) {
  test(`B ask ${name}`, async ({ browser }) => {
    test.setTimeout(150000); let c; const rec = { build: BUILD, tag: 'ask', variant: name, cells: {} };
    try {
      c = await boot(browser, { vp: VP.PL, ev, today, skipCalm: true });
      for (const v of ['PL', 'PL2', 'PL3', 'P']) { await c.page.setViewportSize({ width: VP[v].w, height: VP[v].h }); await c.page.waitForTimeout(700); rec.cells[v] = await probe(c.page); }
    } catch (e) { rec.err = String(e.message || e).slice(0, 300); } finally { if (c) await c.ctx.close(); }
    emit(rec);
  });
}
// the typed budget answer with the soft keyboard up (the viewport loses ~40 percent of its height), then rotation with text typed
for (const k of ['couples', 'wedding']) for (const v of ['PL', 'PL2', 'PL3']) test(`B keyboard ${k} ${v}`, async ({ browser }) => {
  test.setTimeout(150000); const { ev, today } = VARIANTS[k]; const rec = { build: BUILD, tag: 'kbd', variant: k, vp: v }; let c;
  try {
    c = await boot(browser, { vp: VP[v], ev, today, skipCalm: true }); const p = c.page;
    rec.before = await probe(p);
    const inp = p.locator('.neu-bd-in'); rec.hasInput = await inp.count();
    if (rec.hasInput) {
      await inp.first().tap(); await inp.first().fill('850'); rec.value0 = await inp.first().inputValue();
      await p.setViewportSize({ width: VP[v].w, height: Math.round(VP[v].h * 0.6) }); await p.waitForTimeout(700);   // keyboard up
      rec.kbd = await p.evaluate(() => { const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
        const i = document.querySelector('.neu-bd-in'); const s = document.querySelector('.neu-bd-save, [data-budget-plan]'); const R = (e) => { if (!e || !vis(e)) return null; const r = e.getBoundingClientRect(); return { top: Math.round(r.top), bot: Math.round(r.bottom), h: Math.round(r.height), inView: r.top >= 0 && r.bottom <= innerHeight, dis: !!e.disabled }; };
        return { vh: innerHeight, input: R(i), save: R(s), focusOnInput: document.activeElement === i, value: i && i.value }; });
      await p.setViewportSize({ width: VP[v].w, height: VP[v].h }); await p.waitForTimeout(500);
    }
  } catch (e) { rec.err = String(e.message || e).slice(0, 300); } finally { if (c) await c.ctx.close(); }
  emit(rec);
});
for (const k of ['couples', 'wedding', 'cookout']) test(`B rotate typed ${k}`, async ({ browser }) => {
  test.setTimeout(150000); const { ev, today } = VARIANTS[k]; const rec = { build: BUILD, tag: 'rot', variant: k }; let c;
  try {
    c = await boot(browser, { vp: VP.P, ev, today, skipCalm: true }); const p = c.page;
    const inp = p.locator('.neu-bd-in'); rec.hasInput = await inp.count();
    const state = () => p.evaluate(() => { const i = document.querySelector('.neu-bd-in'); const a = document.activeElement; return { value: i ? i.value : null, focusInput: !!i && a === i, active: a ? a.tagName + '.' + String(a.className).slice(0, 24) : null, picked: [...document.querySelectorAll('.board[data-shell-view="next"] .optrow')].map((o) => o.getAttribute('aria-checked')), y: scrollY }; });
    if (rec.hasInput) { await inp.first().tap(); await inp.first().fill('850'); } else { const r = p.locator('.board[data-shell-view="next"] .optrow'); if (await r.count() > 1) { await r.nth(1).tap(); await p.waitForTimeout(300); } }
    rec.p0 = await state();
    await p.setViewportSize({ width: 844, height: 390 }); await p.waitForTimeout(900); rec.pl = await state(); rec.plProbe = await probe(p);
    await p.setViewportSize({ width: 390, height: 844 }); await p.waitForTimeout(900); rec.p1 = await state();
    await p.setViewportSize({ width: 844, height: 390 }); await p.waitForTimeout(500); await p.setViewportSize({ width: 740, height: 360 }); await p.waitForTimeout(500); rec.pl2 = await state();
  } catch (e) { rec.err = String(e.message || e).slice(0, 300); } finally { if (c) await c.ctx.close(); }
  emit(rec);
});
// dead ends: what can a host reach sideways that a rail row used to give? (tabs, the Your plan list, the menu, the calm "Then" list)
for (const k of ['couples', 'cookout']) test(`B doors ${k}`, async ({ browser }) => {
  test.setTimeout(150000); const { ev, today } = VARIANTS[k]; const rec = { build: BUILD, tag: 'doors', variant: k }; let c;
  try {
    c = await boot(browser, { vp: VP.PL, ev, today, skipCalm: true }); const p = c.page;
    rec.probe = await probe(p);
    rec.scroll = await p.evaluate(async () => { const b = document.querySelector('.board[data-shell-view="next"]'); const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
      const before = [...document.querySelectorAll('.then-fold *')].filter((e) => e.children.length === 0 && /late/i.test(e.textContent) && vis(e)).length;
      const sc = [document.scrollingElement, ...document.querySelectorAll('*')].filter((e) => e.scrollHeight > e.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(e).overflowY) || e === document.scrollingElement);
      for (const e of sc) e.scrollTop = e.scrollHeight; await new Promise((r) => setTimeout(r, 400));
      const th = document.querySelector('.then-fold'); const r = th ? th.getBoundingClientRect() : null;
      return { scrollers: sc.length, thenExists: !!th, thenTop: r && Math.round(r.top), thenBot: r && Math.round(r.bottom), vh: innerHeight, lateRowsVisible: [...document.querySelectorAll('.then-fold *')].filter((e) => e.children.length === 0 && /late/i.test(e.textContent) && vis(e)).map((e) => e.textContent.trim().slice(0, 50)).slice(0, 4), before }; });
    // another door: the Your plan tab, and the menu's Calendar
    const tab = p.locator('[data-shell-tab="plan"]'); rec.planTab = await tab.count();
    if (rec.planTab) { await tab.first().tap(); await p.waitForTimeout(900); rec.planText = await p.evaluate(() => document.body.innerText.replace(/\s+/g, ' ').match(/[^.]{0,40}\blate\b[^.]{0,40}/gi) || []); rec.planLate = rec.planText.length; }
    rec.menuCalendar = await p.evaluate(() => [...document.querySelectorAll('button, a')].filter((e) => e.getBoundingClientRect().width > 0 && /calendar/i.test((e.innerText || '') + (e.getAttribute('aria-label') || ''))).map((e) => (e.innerText || e.getAttribute('aria-label')).replace(/\s+/g, ' ').slice(0, 40)).slice(0, 8));
  } catch (e) { rec.err = String(e.message || e).slice(0, 300); } finally { if (c) await c.ctx.close(); }
  emit(rec);
});

// ─── THE HERO IS HONEST: actions, freshness and rotation (independent audit, 12/14/2026) ───
// (3) ACTION = LABEL: the hero's primary key does what it says and lands on the thing the hero named; "See what's below" goes where it says.
// (4) FRESH: after the host acts, the hero, the strip, the list and the calm entry all move; after reload, Back and rotation too.
// Rotation: 390x844 <-> 844x390 and 820x1180 <-> 1180x820, touch: state, focus, the key still reachable, nothing clipped by vh.
import { test, expect } from './fixtures.mjs';
import { measureLanding, press } from './focusLandingKit.mjs';
import { VP, SHOTS, Cell, open, snap, goPlace, closeCalm, saved, COOKOUT, COOKOUT_CALM, created, CREATED_CLOCK, addDays, daysBetween, longDate, shortDate } from './zzHeroHonestyKit.mjs';

const norm = (s) => String(s || '').toLowerCase().replace(/^one thing first:\s*/, '').replace(/[.?!\s]+$/, '').replace(/\s+/g, ' ').trim();
const heroKey = (page) => page.locator('.board[data-shell-view="next"] .escreen .cta, [data-shell-cta] .cta, .board[data-shell-view="next"] article.hero-card .cta').first();
const shot = (page, cell, name) => page.screenshot({ path: SHOTS + (cell.id + '-' + name).replace(/[^\w.-]+/g, '_') + '.png' });
const bootNext = async (browser, id, { ev, today, vp, look = 'neu', theme = 'dark', calm = false }) => {
  const o = await open(browser, { vp, ev, today, look, theme, skipCalm: !calm });
  const cell = new Cell(id, { vp: vp.name, look, theme, today, plan: ev.type });
  if (calm) await closeCalm(o.page);
  await o.page.waitForTimeout(500);
  return { ...o, cell };
};
const cookout = (over) => COOKOUT(over);

// ── 1. THE KEY DOES WHAT ITS LABEL SAYS AND LANDS ON WHAT THE HERO NAMED ──
const LAND = [
  ['cookout-ask', () => ({ ev: cookout(), today: '2026-12-14' })],
  ['cookout-nodate', () => ({ ev: cookout({ date: undefined }), today: '2026-12-14' })],
  ['cookout-budget', () => ({ ev: cookout({ totalBudget: 700, dietaryNoted: true }), today: '2026-12-14' })],
  ...['couples', 'wedding', 'birthday', 'elopement', 'group'].map((k) => [k + '-ask', () => { const e = created(k); return { ev: e, today: addDays(e.date, -4) }; }]),
  ...['couples', 'wedding', 'birthday', 'elopement', 'group'].map((k) => [k + '-budget', () => { const e = created(k); return { ev: { ...e, totalBudget: 3000 }, today: addDays(e.date, -4) }; }]),
];
for (const [name, mk] of LAND) for (const vp of [VP.D, VP.P]) test(`action lands: ${name} ${vp.name}`, async ({ browser }) => {
  test.setTimeout(120_000);
  const { ev, today } = mk();
  const { ctx, page, cell } = await bootNext(browser, `land-${name}-${vp.name}`, { ev, today, vp });
  try {
    const before = await snap(page); const nx = before.next;
    cell.note('before', { ask: nx && nx.ask, kicker: nx && nx.kicker, card: nx && nx.card, prog: nx && nx.prog, primary: nx && nx.primary });
    const key = heroKey(page);
    if (!(await key.count())) { cell.ck('X0', 'a hero key exists to press', true, false); return; }
    const label = (await key.innerText()).trim();
    const hero = nx.ask || (nx.card && nx.card.h3) || '';
    cell.note('label', label); cell.note('hero', hero);
    const stBefore = await saved(page);
    await press(key, vp); await page.waitForTimeout(1400);
    const after = await page.evaluate(() => {
      const a = document.activeElement; const vis = (e) => e && e.getClientRects().length;
      const t = (e) => (e ? e.innerText.replace(/\s+/g, ' ').trim() : '');
      return {
        active: a && a !== document.body ? { tag: a.tagName.toLowerCase(), label: a.getAttribute('aria-label') || a.getAttribute('placeholder') || (a.innerText || '').slice(0, 40), id: a.id || '', type: a.type || '' } : null,
        sheet: t(document.querySelector('#sheet-title')), h1: [...document.querySelectorAll('.sheet h1, .sheet h2, [data-parts-kit] h1, [data-parts-kit] h2, [data-guests-kit] h1')].filter(vis).map(t).slice(0, 3),
        view: (document.querySelector('[data-shell-view]') || {}).getAttribute && document.querySelector('[data-shell-view]').getAttribute('data-shell-view'),
        sheetOpen: !!document.querySelector('.sheet, [data-parts-kit]:not([data-under]), [data-guests-kit]'),
        text: t(document.querySelector('.sheet, [data-parts-kit], [data-guests-kit]')).slice(0, 400),
      };
    });
    const stAfter = await saved(page);
    const later = await snap(page);
    cell.note('after', after); cell.note('savedChange', { budget: [stBefore.totalBudget, stAfter.totalBudget], date: [stBefore.date, stAfter.date], done: [(stBefore.timeline || []).filter((t) => t.done).length, (stAfter.timeline || []).filter((t) => t.done).length] });
    cell.note('laterHero', later.next && { ask: later.next.ask, card: later.next.card && later.next.card.h3, prog: later.next.prog });
    const m = /^Plan with \$([\d,]+)/.exec(label);
    if (m) {
      // an inline answer: it must save what it names, and the hero must move on
      cell.ck('X1', `"${label}" saves that budget`, Number(m[1].replace(/,/g, '')), Number(stAfter.totalBudget));
      cell.ck('X2', 'the hero moves on from the budget question', true, later.next ? !/spend/i.test(later.next.ask || '') : false);
    } else if (/set the event date|set the date|add the day/i.test(label + ' ' + hero)) {
      const ml = await measureLanding(page, '[data-dt-key]');
      cell.note('landing', ml);
      cell.ck('X3', `"${label}" lands on the date field, focused, with a halo`, true, !!(ml.exists && ml.visible && ml.focused && ml.halo));
    } else {
      // a step key: the screen it opens must be about the step the hero named; compare content words
      const words = (s) => norm(s).split(/[^a-z0-9$]+/).filter((w) => w.length > 3 && !/^(your|with|that|this|from|then|what|will|have|into|they|them|next|step|open|plan)$/.test(w));
      const heroWords = new Set(words(hero + ' ' + (nx.kicker || '') + ' ' + label));
      const landed = norm(after.sheet + ' ' + after.h1.join(' ') + ' ' + (after.active ? after.active.label : '') + ' ' + after.text);
      const overlap = [...heroWords].filter((w) => landed.includes(w.slice(0, 5)));
      cell.note('overlap', overlap);
      cell.ck('X4', `"${label}" opens a screen that shares a word with what the hero named ("${hero.slice(0, 60)}")`, true, after.sheetOpen && overlap.length > 0);
    }
    if (cell.failed.length || process.env.HHA_SHOTS) await shot(page, cell, 'landed');
  } finally { cell.save(); await ctx.close(); }
});

// ── 2. FRESH: the host answers the hero's question; everything that says where the plan stands moves with it ──
for (const vp of [VP.D, VP.P]) test(`fresh: answering the budget question moves the hero, the strip, the list, reload and the calm entry ${vp.name}`, async ({ browser }) => {
  test.setTimeout(180_000);
  const { ctx, page, cell } = await bootNext(browser, `fresh-budget-${vp.name}`, { ev: cookout(), today: '2026-12-14', vp, calm: true });
  try {
    const a = await snap(page); const p0 = (await (async () => { await goPlace(page, 'plan'); return snap(page); })()).plan; await goPlace(page, 'next');
    const n0 = (a.next.prog && /(\d+) of (\d+)/.exec(a.next.prog)) || (p0.prog && /(\d+) of (\d+)/.exec(p0.prog));
    cell.note('before', { ask: a.next.ask, n: n0 && n0[1], m: n0 && n0[2], budgetRow: p0.rows.find((r) => /budget/i.test(r.name || '')) });
    const opt = page.locator('.board[data-shell-view="next"] .optrow').nth(3);   // "Covers your plan $700"
    await press(opt, vp); await page.waitForTimeout(300);
    await press(heroKey(page), vp); await page.waitForTimeout(1500);
    const st = await saved(page);
    cell.ck('F0', 'the answer reached storage', 700, Number(st.totalBudget));
    const b = await snap(page);
    cell.note('after', { ask: b.next && b.next.ask, prog: b.next && b.next.prog });
    cell.ck('F1', 'the hero ask changed', true, !!b.next && norm(b.next.ask) !== norm(a.next.ask) && !/spend/i.test(b.next.ask || ''));
    await goPlace(page, 'plan'); const p1 = (await snap(page)).plan;
    const brow = p1.rows.find((r) => /budget/i.test(r.name || ''));
    cell.note('budgetRowAfter', brow);
    cell.ck('F2', 'Your plan marks Budget done at once', 'done', brow && brow.state);
    const doneNow = p1.rows.filter((r) => r.state === 'done').length;
    const doneBefore = p0.rows.filter((r) => r.state === 'done').length;
    cell.ck('F3', 'Your plan counts one more part done', doneBefore + 1, doneNow);
    await goPlace(page, 'next'); const nx1 = (await snap(page)).next;
    if (nx1 && nx1.prog) { const m = /(\d+) of (\d+)/.exec(nx1.prog); cell.ck('F4', 'the strip counts one more part done', doneBefore + 1, m && +m[1]); }
    // reload (same visit: calm already seen) keeps the new state
    await page.reload(); await page.waitForTimeout(1500); await closeCalm(page);
    const r1 = (await snap(page)).next;
    cell.ck('F5', 'after reload the hero is the same ask', norm(b.next.ask), norm(r1 && r1.ask));
    // a new visit: the calm entry reads the new ask and the new count
    await page.evaluate(() => sessionStorage.removeItem('ngw-neu-calm-seen')); await page.reload(); await page.waitForTimeout(1800);
    const c1 = (await snap(page)).calm;
    cell.note('calmAfter', c1 && { ask: c1.ask, line: c1.line });
    if (c1) { cell.ck('F6', 'the calm entry on the next visit reads the new ask', norm(b.next.ask), norm(c1.ask)); cell.ck('F7', 'and the new count', String(doneBefore + 1), String((/^(\d+) of/.exec(c1.line || '') || [])[1])); }
    else cell.ck('F6', 'a new visit shows the calm entry (so it can be checked)', true, false);
    await closeCalm(page);
    // Back: open a step from the list, go back, the hero is unchanged
    const preBack = (await snap(page)).next;
    const row = page.locator('.then-fold button, .then-fold [data-then-step]').first();
    if (await row.count() && await row.isVisible()) { await press(row, vp); await page.waitForTimeout(900); await page.goBack().catch(() => {}); await page.waitForTimeout(900); await closeLayersSoft(page); }
    const postBack = (await snap(page)).next;
    cell.ck('F8', 'after opening a step and coming back, the hero is the same ask', norm(preBack && preBack.ask), norm(postBack && postBack.ask));
    await shot(page, cell, 'end');
  } finally { cell.save(); await ctx.close(); }
});
const closeLayersSoft = async (page) => { for (let i = 0; i < 2 && await page.locator('.sheet').count(); i++) { await page.keyboard.press('Escape'); await page.waitForTimeout(300); } };

// a date moved and a guest removed: through storage (the date picker and the guest delete are not driven here), then reload; the hero must read the new facts
for (const vp of [VP.D, VP.P]) test(`fresh: a changed date, a removed guest and a new budget are read on reload ${vp.name}`, async ({ browser }) => {
  test.setTimeout(180_000);
  const { ctx, page, cell } = await bootNext(browser, `fresh-edit-${vp.name}`, { ev: cookout(), today: '2026-12-14', vp, calm: true });
  try {
    const n0 = (await snap(page)).next;
    const w0 = (n0.tiles.find((t) => t.k === 'waiting') || {}).n;
    await page.evaluate(() => { const l = JSON.parse(localStorage.getItem('ngw-hostv2-custom-events')); l[0].date = '2026-12-24'; l[0].guests = l[0].guests.filter((g) => g.id !== 'g8' && g.id !== 'g9' && g.id !== 'g10'); l[0].guestEstimate = 9; localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify(l)); });
    await page.evaluate(() => sessionStorage.removeItem('ngw-neu-calm-seen')); await page.reload(); await page.waitForTimeout(1800);
    const c = (await snap(page)).calm; cell.note('calm', c);
    cell.ck('E1', 'after the date moves to Dec 24 the calm entry counts 10 days', '10 days to go', c && c.ring);
    cell.ck('E2', 'and shows Thu, Dec 24', 'Thu, Dec 24', c && c.date);
    await closeCalm(page); const n1 = (await snap(page)).next;
    cell.note('w0', w0); cell.note('tiles', n1.tiles);
    cell.ck('E3', 'Waiting on others drops by the 3 pending guests removed (5 to 2)', '2', (n1.tiles.find((t) => t.k === 'waiting') || {}).n);
    cell.ck('E4', 'the per-head figures follow the new count of 9', true, /\$200\s+\$22 a head/.test(n1.text));
  } finally { cell.save(); await ctx.close(); }
});

// ── 3. ROTATION, ON THE HERO SCREEN ──
const ROT = [['P', 'PL'], ['IP', 'IL']];
const rotPlans = [['cookout-ask', () => ({ ev: cookout(), today: '2026-12-14' })], ['couples-ask', () => { const e = created('couples'); return { ev: e, today: addDays(e.date, -4) }; }], ['wedding-budget', () => { const e = created('wedding'); return { ev: { ...e, totalBudget: 3000 }, today: addDays(e.date, -4) }; }]];
for (const [pname, mk] of rotPlans) for (const [from, to] of ROT) test(`rotation: ${pname} ${VP[from].name} -> ${VP[to].name} -> back`, async ({ browser }) => {
  test.setTimeout(180_000);
  const { ev, today } = mk();
  const { ctx, page, cell } = await bootNext(browser, `rot-${pname}-${from}-${to}`, { ev, today, vp: VP[from] });
  try {
    const key = heroKey(page);
    const optrows = page.locator('.board[data-shell-view="next"] .optrow');
    let picked = null;
    if (await optrows.count() > 1) { await press(optrows.nth(1), VP[from]); await page.waitForTimeout(300); picked = await optrows.nth(1).getAttribute('aria-checked'); }
    await key.focus().catch(() => {});
    const measure = async (label) => page.evaluate(() => {
      const k = document.querySelector('.board[data-shell-view="next"] .escreen .cta, [data-shell-cta] .cta, .board[data-shell-view="next"] article.hero-card .cta');
      const app = document.querySelector('.app');
      const r = k ? k.getBoundingClientRect() : null;
      const a = document.activeElement;
      const hero = document.querySelector('.board[data-shell-view="next"] .hero') || document.querySelector('.board[data-shell-view="next"]');
      const hr = hero && hero.getBoundingClientRect();
      // is the key reachable? scroll it into view and re-measure
      let reach = null;
      if (k) { k.scrollIntoView({ block: 'center' }); const r2 = k.getBoundingClientRect(); reach = { inView: r2.top >= 0 && r2.bottom <= innerHeight + 1, top: Math.round(r2.top), bottom: Math.round(r2.bottom) }; k.scrollIntoView({ block: 'start' }); }
      const hit = k && r ? document.elementFromPoint(Math.min(innerWidth - 1, Math.max(0, r.left + r.width / 2)), Math.min(innerHeight - 1, Math.max(0, r.top + r.height / 2))) : null;
      return {
        vw: innerWidth, vh: innerHeight, ask: (document.querySelector('.board[data-shell-view="next"] .escreen .ask') || {}).innerText || null,
        key: k ? { text: k.innerText.trim(), top: Math.round(r.top), bottom: Math.round(r.bottom), belowFold: Math.max(0, Math.round(r.bottom - innerHeight)), h: Math.round(r.height) } : null,
        reach, covered: k ? !(hit && (k === hit || k.contains(hit))) : null, focusOnKey: !!(k && a === k), active: a && a !== document.body ? (a.className || a.tagName).toString().slice(0, 40) : null,
        picked: [...document.querySelectorAll('.board[data-shell-view="next"] .optrow')].map((o) => o.getAttribute('aria-checked')),
        scrollable: app ? app.scrollHeight > app.clientHeight + 1 : null, sw: document.documentElement.scrollWidth, heroH: hr ? Math.round(hr.height) : null,
        clipped: (() => { for (let e = k; e && e !== document.body; e = e.parentElement) { const c = getComputedStyle(e); if ((c.overflowY === 'hidden' || c.overflow === 'hidden') && e.getBoundingClientRect().bottom < (k.getBoundingClientRect().bottom - 1)) return e.className.toString().slice(0, 30); } return null; })(),
      };
    });
    const m0 = await measure('start');
    await shot(page, cell, 'a-' + VP[from].name);
    await page.setViewportSize({ width: VP[to].w, height: VP[to].h }); await page.waitForTimeout(900);
    const m1 = await measure('rotated');
    await shot(page, cell, 'b-' + VP[to].name);
    await page.setViewportSize({ width: VP[from].w, height: VP[from].h }); await page.waitForTimeout(900);
    const m2 = await measure('back');
    cell.note('m0', m0); cell.note('m1', m1); cell.note('m2', m2);
    cell.ck('R1', 'the same question after rotating', norm(m0.ask), norm(m1.ask));
    cell.ck('R2', 'and after rotating back', norm(m0.ask), norm(m2.ask));
    if (picked) { cell.ck('R3', 'the picked answer survives the rotation', JSON.stringify(m0.picked), JSON.stringify(m1.picked)); }
    cell.ck('R4', 'the hero key is on screen without scrolling, rotated', 0, m1.key ? m1.key.belowFold : -1);
    cell.ck('R4b', 'the hero key is on screen without scrolling, at the start', 0, m0.key ? m0.key.belowFold : -1);
    cell.ck('R5', 'the key can be scrolled into view, rotated', true, !!(m1.reach && m1.reach.inView));
    cell.ck('R6', 'the key is not covered by another element, rotated', false, m1.covered);
    cell.ck('R7', 'no sideways scroll after rotating', true, m1.sw <= m1.vw + 1);
    cell.ck('R8', 'focus stays on the hero key through the rotation', true, m1.focusOnKey);
    cell.ck('R9', 'nothing between the key and the plate clips it (vh)', null, m1.clipped);
  } finally { cell.save(); await ctx.close(); }
});

// ── 4. THE CALM ENTRY, ROTATED ──
for (const [from, to] of ROT) test(`rotation of the calm entry ${VP[from].name} -> ${VP[to].name}`, async ({ browser }) => {
  test.setTimeout(120_000);
  const { ctx, page, cell } = await bootNext(browser, `rot-calm-${from}-${to}`, { ev: cookout(), today: '2026-12-14', vp: VP[from], calm: false });
  try {
    const read = () => page.evaluate(() => { const c = document.querySelector('[data-neu-calm]'); const g = document.querySelector('[data-neu-calm-go]'); if (!c || !g) return null; const r = g.getBoundingClientRect(); const cr = c.getBoundingClientRect(); const a = document.activeElement; return { vh: innerHeight, vw: innerWidth, goBottom: Math.round(r.bottom), belowFold: Math.max(0, Math.round(r.bottom - innerHeight)), calmH: Math.round(cr.height), scrollable: c.scrollHeight > c.clientHeight + 1, focusOnGo: a === g, text: c.innerText.replace(/\s+/g, ' ').slice(0, 200) }; });
    const a = await read(); await page.setViewportSize({ width: VP[to].w, height: VP[to].h }); await page.waitForTimeout(900); const b = await read();
    cell.note('a', a); cell.note('b', b);
    cell.ck('Q0', 'the calm entry is up', true, !!a && !!b);
    if (a && b) { cell.ck('Q1', 'the lit key is on screen after rotating', 0, b.belowFold); cell.ck('Q2', 'focus stays on the lit key', true, b.focusOnGo); }
    await shot(page, cell, 'b');
  } finally { cell.save(); await ctx.close(); }
});

// ── 5. "SEE WHAT'S BELOW" GOES WHERE IT SAYS ──
for (const look of ['neu', 'default']) for (const vp of [VP.D, VP.P]) test(`see what's below: ${look} ${vp.name}`, async ({ browser }) => {
  test.setTimeout(120_000);
  const e = COOKOUT_CALM();
  const { ctx, page, cell } = await bootNext(browser, `below-${look}-${vp.name}`, { ev: e, today: addDays(e.date, -35), vp, look, calm: look === 'neu' });
  try {
    const a = await snap(page); const nx = a.next;
    cell.note('before', { head: nx && nx.calmHead, look: nx && nx.look, view: a.view, scroll: a.scroll });
    cell.ck('B0', 'the calm top is up with "See what’s below"', true, !!(nx && nx.look && /See what/.test(nx.look)));
    if (nx && nx.look) {
      const btn = page.locator('[data-neu-cm-look], .cp-look').first();
      await press(btn, vp); await page.waitForTimeout(1200);
      const b = await snap(page);
      cell.note('after', { view: b.view, scroll: b.scroll, plan: b.plan && b.plan.rows.map((r) => r.name + ':' + r.state), nextText: b.next && b.next.text.slice(0, 200) });
      const moved = b.view !== a.view || (b.scroll && a.scroll && b.scroll.st !== a.scroll.st);
      cell.ck('B1', '"See what’s below" goes somewhere (a place change or a scroll)', true, !!moved);
      cell.ck('B2', 'and what it shows is what is below: the plan’s sections (Your plan) or the rest of this screen', true, b.view === 'plan' || (b.scroll && b.scroll.st > 0));
      await shot(page, cell, 'after');
    }
  } finally { cell.save(); await ctx.close(); }
});

// ── 6. "LATER" PROMISES THE STEP WILL COME BACK, ON THE DATE IT SAYS ──
test('later: the hero sets the step aside and it returns on the day the toast names', async ({ browser }) => {
  test.setTimeout(150_000);
  const vp = VP.D;
  const { ctx, page, cell } = await bootNext(browser, 'later-promise', { ev: cookout({ totalBudget: 700, dietaryNoted: true }), today: '2026-12-14', vp });
  try {
    const a = (await snap(page)).next; cell.note('before', { ask: a.ask, hint: /later/i.test(a.text) });
    await page.addInitScript(() => { window.__t = []; setInterval(() => { const n = document.querySelector('div.toast'); if (n) { const t = n.innerText.replace(/\s+/g, ' ').trim(); if (t && !window.__t.includes(t)) window.__t.push(t); } }, 60); });
    await page.evaluate(() => { window.__t = []; setInterval(() => { const n = document.querySelector('div.toast'); if (n) { const t = n.innerText.replace(/\s+/g, ' ').trim(); if (t && !window.__t.includes(t)) window.__t.push(t); } }, 60); });
    await page.evaluate(() => document.activeElement && document.activeElement.blur());
    await page.keyboard.press('l'); await page.waitForTimeout(1500);
    const toasts = await page.evaluate(() => window.__t); cell.note('toasts', toasts);
    const st = await saved(page); cell.note('snoozed', st.snoozed);
    const back = st.snoozed && Object.values(st.snoozed)[0];
    cell.ck('Z0', 'pressing L set the step aside (a comeback date was saved)', true, !!back);
    const after = (await snap(page)).next; cell.note('after', { ask: after && after.ask });
    cell.ck('Z1', 'the hero moves on from the step set aside', true, !!after && norm(after.ask) !== norm(a.ask));
    const said = toasts.find((t) => /come back/i.test(t));
    if (said && back) { const m = /come back ([A-Z][a-z]{2} \d{1,2})/.exec(said); const want = new Date(back + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' }); cell.ck('Z2', 'the toast names the saved comeback date', want, m && m[1]); }
    if (back) {
      await page.clock.setFixedTime(new Date(back + 'T10:00:00')); await page.reload(); await page.waitForTimeout(1800);
      const ret = (await snap(page)).next; cell.note('onTheDay', { ask: ret && ret.ask, card: ret && ret.card && ret.card.h3 });
      cell.ck('Z3', 'on the comeback date the step is the hero again', norm(a.ask), norm(ret && ret.ask));
    }
  } finally { cell.save(); await ctx.close(); }
});

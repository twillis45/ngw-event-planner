// ─── THE HERO IS HONEST WITH THE REST OF THE SCREEN: the state matrix (independent audit, 12/14/2026) ───
// Owner: "the hero has to be honest with the rest of screen". For each plan type x state x viewport: boot a seeded plan under a pinned
// clock, read the calm entry, the Next-step hero, and Your plan, and compare every number/name/date/count in the hero with a value
// computed HERE from the seed and the clock (never from the DOM), and with the rows beneath it. Soft assertions: the whole matrix runs and
// results/<cell>.json keeps every check. Local e2e build only; made-up plans (@example.com); nothing is bought, sent or deleted.
import { test, expect, litKeyInPage } from './fixtures.mjs';
import fs from 'node:fs';
import { VP, SHOTS, Cell, ensurePlan, open, snap, litKeys, primaryHeroActions, countedParts, stripFaults, goPlace, closeCalm, landedOn, markersMissingFromSource, withMarkerRenamed, readAppJsx, landsDisagree, retreatSeedFaults, SEEDS, LANDS, STAGE_PAGE, saved, COOKOUT, COOKOUT_CALM, created, SENTENCES, CREATED_CLOCK, addDays, daysBetween, shortDate, longDate, usd, num } from './zzHeroHonestyKit.mjs';

const TYPES = ['couples', 'wedding', 'birthday', 'elopement', 'group', 'retreat'];
const RETREAT = process.env.HHA_RETREAT || 'retreat';
const norm = (s) => String(s || '').toLowerCase().replace(/^one thing first:\s*/, '').replace(/[.?!\s]+$/, '').replace(/\s+/g, ' ').trim();
// the wait line is drawn over a late row: the one contradiction C3 exists to catch
export const waitOverLate = (c, lateRows) => lateRows.length > 0 && /Everything else can wait\./i.test((c && c.text) || '');
const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');

// state -> { ev, today }
const build = (plan, state) => {
  const base = plan === 'cookout' ? COOKOUT() : created(plan);
  const date = base.date;
  const baseToday = plan === 'cookout' ? '2026-12-14' : CREATED_CLOCK;
  const T = (off) => addDays(date, off);
  const allDone = (e) => ({ ...e, timeline: (e.timeline || []).map((t) => ({ ...t, done: true })) });
  switch (state) {
    case 'ask': return { ev: base, today: plan === 'cookout' ? '2026-12-14' : T(-4) };
    case 'budget': return { ev: { ...base, totalBudget: 700, dietaryNoted: true, allergiesNoted: true }, today: plan === 'cookout' ? '2026-12-14' : T(-4) };
    case 'far': return { ev: base, today: T(-60) };
    case 'today': return { ev: base, today: date };
    case 'past': return { ev: base, today: T(10) };
    case 'nodate': return { ev: { ...base, date: undefined, endDate: undefined }, today: baseToday };
    case 'over': return { ev: { ...base, totalBudget: 100, vendors: [{ id: 'v1', name: 'Sam Example Photo', category: 'Photographer', status: 'Booked', cost: 900, depositPaid: true, depositAmt: 200 }] }, today: plan === 'cookout' ? '2026-12-14' : T(-4) };
    case 'under': return { ev: { ...base, totalBudget: 100000, vendors: [{ id: 'v1', name: 'Sam Example Photo', category: 'Photographer', status: 'Booked', cost: 900, depositPaid: true, depositAmt: 200 }] }, today: plan === 'cookout' ? '2026-12-14' : T(-4) };
    case 'noGuests': return { ev: { ...base, guests: [], guestEstimate: 0 }, today: plan === 'cookout' ? '2026-12-14' : T(-4) };
    case 'allDone': return { ev: { ...allDone(base), totalBudget: 5000 }, today: plan === 'cookout' ? '2026-12-14' : T(-4) };
    case 'calm': { const e = COOKOUT_CALM(); return { ev: e, today: addDays(e.date, -35) }; }
    case 'calmOverdue': { const e = COOKOUT_CALM({ timeline: [{ id: 'late1', week: '2 weeks out', leadDays: -20, task: 'Book the tent rental', done: false, owner: '', category: 'planning' }] }); return { ev: e, today: addDays(e.date, -10) }; }
    default: throw new Error('state ' + state);
  }
};

// the pending count the Waiting tile must carry, from the seed
const pendingOf = (ev) => (ev.guests || []).filter((x) => !/^(yes|no|declined|attending|going)$/i.test(String(x.rsvp || ''))).length;
const guestCount = (ev) => (ev.guests && ev.guests.length) || Number(ev.guestEstimate) || 0;

async function run(browser, id, { plan, state, vp, look = 'neu', theme = 'dark' }, testInfo) {
  if (plan !== 'cookout') await ensurePlan(browser, plan);
  const { ev, today } = build(plan, state);
  const cell = new Cell(id, { plan, state, vp: vp.name, look, theme, today, date: ev.date || null });
  const { ctx, page, errors } = await open(browser, { vp, ev, today, look, theme, skipCalm: look !== 'neu' });
  try {
    const expDays = ev.date ? daysBetween(today, ev.date) : null;
    const kind = expDays === null ? 'nodate' : expDays < 0 ? 'past' : expDays === 0 ? 'today' : 'future';
    cell.note('expDays', expDays); cell.note('kind', kind);
    // ── where the plan LANDS (src/lib/landingStage.js): a finished event opens on After (owner ruling (c), 11/24/2026), a live day on The
    // Day (owner ruling (b), 11/23/2026), anything else on Next step. Each page is read by its own marker. ──
    const landed = await landedOn(page, kind);
    cell.ck('S0', `a ${kind} plan lands on ${STAGE_PAGE[LANDS[kind]].name} (${STAGE_PAGE[LANDS[kind]].mark})`, true, landed);
    // ── the calm entry (once per visit; ?neu=1 only; HostShellV2 draws it on the plan stage only, so never on the day (b) or after it (c)) ──
    const c0 = await snap(page);
    const calmExpected = look === 'neu' && ev.date && expDays > 0;
    cell.ck('K0', 'the calm entry shows exactly when the plan has a date that is still ahead (not the day itself, not past)', !!calmExpected, !!c0.calm);
    if (c0.calm) {
      const c = c0.calm;
      cell.ck('K1', 'calm name is the plan name', ev.name, c.name);
      cell.ck('K2', 'calm date label is the seed date', shortDate(ev.date), c.date);
      if (expDays > 0) cell.ck('K3', 'calm ring says the days to go', plural(expDays, 'day') + ' to go', c.ring);
      if (expDays === 0) cell.ck('K3', 'calm ring says it is today', 'It’s today', c.ring);
      cell.note('calm', c);
      const lateAside = (c.then || []).concat(c.lead ? [c.lead + ' ' + (c.leadSub || '')] : []).filter((r) => /\blate\b/i.test(r));
      // C3 (rewritten 12/15, hero r4 item 5): the wait line must be ABSENT whenever the aside lists a late row. The old check flagged any late row in the aside and never read the line, so an honest entry (late row, no wait line) failed it.
      if (c.asideShown) cell.ck('C3', '"Everything else can wait." is absent whenever the aside lists a late row: ' + (lateAside[0] || '(no late row)'), false, waitOverLate(c, lateAside));
      await page.screenshot({ path: testInfo.outputPath('calm.png') });
      await closeCalm(page);
    }
    // ── Next step: a plan that landed on After or The Day is taken there with the place's own door, then read exactly as before ──
    // (the calm entry is drawn once per visit when the plan stage is first entered, so a tap there can raise it over the hero: it is closed the way the boot one is)
    if (LANDS[kind] !== 'plan') { await goPlace(page, 'next'); cell.note('calmOnArrival', !!(await snap(page)).calm); await closeCalm(page); }
    const n0 = await snap(page);
    const nx = n0.next;
    cell.note('next', nx);
    cell.ck('N0', 'the Next step screen is up after the calm entry closes', true, !!nx);
    if (!nx) { cell.note('url', page.url()); await page.screenshot({ path: SHOTS + id + '-nonext.png' }); cell.save(); return cell; }
    const text = nx.text;
    // days to go in the hero: every place the hero says N days equals the seed's
    if (kind === 'future') {
      const said = [];
      const t1 = num(nx.truth, /^(\d+) days?\b/); if (t1 !== null) said.push(['truth', t1]);
      const t2 = num(text, /· (\d+) days?\b/); if (t2 !== null) said.push(['eyebrow', t2]);
      const t3 = num(nx.heroText, /\b(\d+) days? to go\b/); if (t3 !== null) said.push(['hero', t3]);
      cell.note('daysSaid', said);
      for (const [where, v] of said) cell.ck('D1', 'days to go in the ' + where + ' equals the seed', expDays, v);
      if (!said.length && !(c0.calm)) cell.ck('D1', 'the hero says the days to go somewhere (or the calm entry did)', true, false);
      if (nx.heroText && !/Add the day|Nothing needs|Quiet until|Nothing more until/.test(nx.heroText)) {
        const longSaid = text.includes(longDate(ev.date));
        cell.note('longDateSaid', longSaid);
      }
    }
    if (kind === 'today') cell.ck('D2', 'on the day, the loud line says today', true, /It’s today\./.test(nx.text) || !!(nx.heroText && /today/i.test(nx.heroText)));
    if (kind === 'past') {
      cell.ck('D3', 'a past plan shows the wrapped (done) state, not a future ask', true, !!nx.wrapped);
      cell.ck('D3b', 'a past plan never says days to go', false, /\b\d+ days? to go\b|One thing first/i.test(text));
    }
    if (kind === 'nodate') {
      cell.ck('D4', 'no date: the ask is the honest floor "Add the day."', 'Add the day.', nx.ask);
      cell.ck('D4b', 'no date: the sub-line does not invent a count', false, /\b\d+ days?\b/.test(nx.truth || ''));
    }
    // ── Your plan ──
    await goPlace(page, 'plan');
    const p0 = await snap(page);
    const pl = p0.plan; cell.note('plan', pl);
    await page.screenshot({ path: testInfo.outputPath('plan.png') });
    // progress: every "N of M" the hero side says equals the list's own
    const sources = [];
    const add = (name, n, m) => { if (n !== null && m !== null && Number.isFinite(n) && Number.isFinite(m)) sources.push({ name, n, m }); };
    if (c0.calm) { const m = /^(\d+) of (\d+)/.exec(c0.calm.line || ''); if (m) add('calm line', +m[1], +m[2]); const d = c0.calm.dots; add('calm beads', d.done, d.done + d.now + d.open); }
    { const m = /Plan parts · (\d+) of (\d+)/.exec(nx.prog || ''); if (m) add('Next-step strip', +m[1], +m[2]); }
    { const m = /^(\d+) of (\d+)/.exec(nx.calmLine || ''); if (m) add('calm-top line', +m[1], +m[2]); if (nx.calmDots && nx.calmDots.done + nx.calmDots.open) add('calm-top beads', nx.calmDots.done, nx.calmDots.done + nx.calmDots.open); }
    if (pl) {
      const m = /(\d+) of (\d+)/.exec(pl.prog || ''); if (m) add('Your plan line', +m[1], +m[2]);
      const parts = pl.rows.filter((r) => r.state);
      if (parts.length) add('Your plan rows', parts.filter((r) => r.state === 'done').length, parts.length);
    }
    { const cp = countedParts(n0.counted); cell.note('counted', cp);
      if (cp && cp.parts.length) { add('What’s counted list (rows)', cp.parts.filter((x) => x.handled).length, cp.parts.length); if (cp.said) add('What’s counted headline', cp.said[0], cp.said[1]); }
      // the strip's colors are its rows' (stripFaults says why this is not the count): segment by segment, and one for each counted part
      if (nx.strip.length) cell.ck('P1b', 'strip segments: one for each counted part, each in the state of its row on Your plan or the sidebar', [], (pl || n0.sideRows.length) ? stripFaults(nx.strip, pl ? pl.rows : n0.sideRows, cp && cp.parts.length ? cp.parts.length : null, await saved(page)) : 'no row to read'); }
    cell.note('progSources', sources);
    if (sources.length > 1) {
      const key = (s) => s.n + '/' + s.m;
      const ref = sources.find((x) => x.name === 'What’s counted list (rows)') || sources[sources.length - 1];   // the list the host can read row by row
      for (const s of sources) cell.ck('P1', `"${s.name}" (${s.n} of ${s.m}) equals the list beneath (${ref.name}: ${ref.n} of ${ref.m})`, key(ref), key(s));
    }
    // the part the hero names next is the row Your plan marks next
    if (pl) {
      const nextRow = pl.rows.find((r) => r.next);
      const sayNext = (c0.calm && /(.+) is next$/.exec(c0.calm.line || '')) ? /(.+) is next$/.exec(c0.calm.line)[1].split(' · ').pop() : null;
      cell.note('nextNames', { calmSaysNext: sayNext, kicker: nx.kicker, heroPart: nx.heroPart, planNextRow: nextRow ? nextRow.name : null });
      if (nextRow && sayNext) cell.ck('P2', 'the part the calm entry calls next is the row Your plan marks next', norm(nextRow.name).split('\n')[0], norm(sayNext), norm(nextRow.name).includes(norm(sayNext)) || norm(sayNext).includes(norm(nextRow.name).split(' ')[0]));
    }
    // the calm entry and the hero read one ask
    if (c0.calm && c0.calm.ask && nx.ask) cell.ck('A1', 'calm entry ask equals the Next-step hero ask', norm(nx.ask), norm(c0.calm.ask));
    // a calm / done hero never coexists with open work
    const calmHero = !!(nx.calmHead || nx.wrapped);
    if (nx.calmHead) {
      const openRows = pl ? pl.rows.filter((r) => r.state && r.state !== 'done').map((r) => r.name) : [];
      const lateWords = /\b(late|overdue|past due|slid)\b/i.test(text);
      cell.ck('C1', `calm hero "${nx.calmHead}": no part is still open that is due now, and nothing says late`, 0, (lateWords ? 1 : 0) + (pl ? pl.rows.filter((r) => r.state && r.state !== 'done' && (r.next)).length : 0));
      cell.note('calmOpenRows', openRows);
    }
    if (nx.ask && /^Add the day/.test(nx.ask) === false && kind !== 'past') {
      // an ask hero while the plan reads fully handled
      if (pl && sources.length && sources.every((s) => s.n === s.m && s.m > 0)) cell.ck('C2', 'an ask hero never sits over a plan counted fully handled', false, true);
    }
    // "nothing due today" vs a late row on the same screen
    const nothingDue = /nothing due today/i.test(text);
    const lateRows = (nx.thenRows || []).concat(c0.calm ? c0.calm.then : []).filter((r) => /\blate\b/i.test(r));
    cell.note('lateRows', lateRows);
    if (nothingDue && lateRows.length) cell.ck('L1', '"nothing due today" while the list below carries a late row: ' + lateRows[0], 0, lateRows.length);
    // lateness claimed on a row equals the seed's own dates
    for (const row of lateRows) {
      const m = /^(.*?)\s*(\d+) days? late/.exec(row.replace(/\n/g, ' ')) || null;
      if (!m) continue;
      const title = norm(m[1]);
      const hit = (ev.timeline || []).find((t) => title.length > 12 && norm(t.task).startsWith(title.slice(0, 40)));
      if (hit && ev.date) cell.ck('L2', `"${m[1].trim().slice(0, 40)}… ${m[2]} days late" equals the seed (due ${addDays(ev.date, hit.leadDays)}, today ${today})`, daysBetween(addDays(ev.date, hit.leadDays), today), Number(m[2]));
    }
    // the counts a hero reads from the guest list
    const tile = (k) => (nx.tiles || []).find((t) => t.k === k);
    if (tile('waiting') && ev.guests && ev.guests.length) cell.ck('G1', 'Waiting-on-others count equals the seed guests with no answer', pendingOf(ev), Number(tile('waiting').n));
    const heads = [...text.matchAll(/\$([\d,]+)\s+\$(\d+) a head/g)].map((m) => ({ amount: Number(m[1].replace(/,/g, '')), perHead: Number(m[2]) }));
    for (const h of heads) if (guestCount(ev)) cell.ck('G2', `"${usd(h.amount)} ... $${h.perHead} a head" is amount / ${guestCount(ev)} guests`, Math.round(h.amount / guestCount(ev)), h.perHead);
    // one hero action
    const hero = nx.heroRect;
    const primary = litKeys(nx);
    cell.note('primary', primary); cell.note('heroActions', primaryHeroActions(nx));
    if (nx.ask || nx.calmHead) cell.ck('H1', 'exactly one primary hero action is emphasized on Next step (one lit key)', 1, primaryHeroActions(nx).length);
    // reachability
    if (primary[0] && primary[0].r) {
      const below = Math.max(0, primary[0].r.bottom - p0.vh);
      cell.note('ctaBelowFold', below); cell.note('canScroll', n0.scroll ? n0.scroll.sh > n0.scroll.ch + 1 : null);
    }
    cell.ck('V1', 'no sideways scroll', true, n0.sw <= n0.vw + 1);
    cell.ck('V2', 'no uncaught page errors', [], errors);
    await goPlace(page, 'next');
    if (cell.failed.length || process.env.HHA_SHOTS) await page.screenshot({ path: SHOTS + id.replace(/[^\w.-]+/g, '_') + '.png' });
  } finally { cell.save(); await ctx.close(); }
  return cell;
}

const D = VP.D, P = VP.P;
// 1. the cookout, by state, at the two main sizes
for (const state of ['ask', 'budget', 'far', 'today', 'past', 'nodate', 'calm', 'calmOverdue', 'over', 'under', 'noGuests', 'allDone'])
  for (const vp of [D, P]) test(`state cookout ${state} ${vp.name}`, async ({ browser }, ti) => { test.setTimeout(120_000); await run(browser, `cookout-${state}-${vp.name}`, { plan: 'cookout', state, vp }, ti); });
// 2. the iPad both ways and the sideways phone, three states
for (const state of ['ask', 'calm', 'past']) for (const vp of [VP.IL, VP.IP, VP.PL]) test(`state cookout ${state} ${vp.name}`, async ({ browser }, ti) => { test.setTimeout(120_000); await run(browser, `cookout-${state}-${vp.name}`, { plan: 'cookout', state, vp }, ti); });
// 3. the six plan types, created the way a host creates them
for (const plan of TYPES) for (const state of ['ask', 'budget', 'past', 'nodate']) for (const vp of [D, P]) test(`state ${plan} ${state} ${vp.name}`, async ({ browser }, ti) => { test.setTimeout(120_000); await run(browser, `${plan}-${state}-${vp.name}`, { plan, state, vp }, ti); });
for (const plan of ['couples', 'wedding']) { for (const state of ['far', 'today', 'allDone', 'over']) test(`state ${plan} ${state} D`, async ({ browser }, ti) => { test.setTimeout(120_000); await run(browser, `${plan}-${state}-${D.name}`, { plan, state, vp: D }, ti); });
  for (const vp of [VP.IL, VP.IP, VP.PL]) test(`state ${plan} ask ${vp.name}`, async ({ browser }, ti) => { test.setTimeout(120_000); await run(browser, `${plan}-ask-${vp.name}`, { plan, state: 'ask', vp }, ti); }); }
// 4. the default look (no ?neu=1) and the light theme
for (const plan of ['cookout', ...TYPES]) test(`default look ${plan}`, async ({ browser }, ti) => { test.setTimeout(120_000); await run(browser, `${plan}-ask-default-look`, { plan, state: 'ask', vp: D, look: 'default' }, ti); });
for (const state of ['ask', 'calm', 'over']) test(`light ${state}`, async ({ browser }, ti) => { test.setTimeout(120_000); await run(browser, `cookout-${state}-light`, { plan: 'cookout', state, vp: P, theme: 'light' }, ti); });

// RED-PROOF OF C3 (pure, any branch): the detector flags the wait line over a late row, and only that.
test('C3 detector: flags the wait line over a late row, passes the honest entry', () => {
  const withLine = { text: 'Quiet until Feb 5. Everything else can wait.' }; const without = { text: 'Quiet until Feb 5.' };
  expect(waitOverLate(withLine, ['Resolve 6 decisions 10 days late']), 'wait line over a late row is flagged').toBe(true);
  expect(waitOverLate(without, ['Resolve 6 decisions 10 days late']), 'a late row with no wait line is honest').toBe(false);
  expect(waitOverLate(withLine, []), 'the wait line with nothing late is honest').toBe(false);
});

// RED-PROOF OF H1 (pure, any branch): the lit keys are the actions, counted once by their words; the kind-of-place keys beside "Not sure yet" are quiet and count for nothing; Later is none.
test('H1 detector: one lit key is one action; two lit keys are two; the same key twice is one; Later is none', () => {
  const cta = { t: 'Plan with $3,200', cls: 'cta.big', r: null }; const nsy = { t: 'Not sure yet', cls: 'cta', r: null };
  expect(primaryHeroActions({ primary: [cta] }), 'one lit key is one action').toHaveLength(1);
  expect(primaryHeroActions({ primary: [cta, nsy] }), 'two lit keys are two').toHaveLength(2);
  expect(primaryHeroActions({ primary: [nsy, { ...nsy }] }), 'the same key drawn twice is one').toHaveLength(1);
  expect(primaryHeroActions({ primary: [], kindGroups: [{ label: 'Where is it?', n: 3 }] }), 'unlit kind keys are not an action').toHaveLength(0);
  expect(primaryHeroActions({ primary: [{ t: 'Later' }] }), 'Later is not an action').toHaveLength(0);
});

// RED-PROOF OF isLitKey (fixtures.mjs, the one definition; owner rulings 12/24/2026): a small drawn board, every case a key with a data-k name.
// The lit keys are exactly the ones named in `lit`; each other key is a way the predicate must say no.
test('isLitKey: enabled or waiting-with-a-printed-reason lit keys count; everything else does not', async ({ page }) => {
  await page.setContent(`<style>button,span,.off{display:block;width:90px;height:30px}.hid{display:none}</style>
    <div class="board" data-shell-view="next">
      <button class="cta" data-k="enabled">Run the day</button>
      <button class="cta" data-k="waiting" disabled aria-describedby="w1">Save it</button><span id="w1" data-why-off>Turn the dial first.</span>
      <button class="cta" data-k="noReason" disabled>Save it</button>
      <button class="mini" data-k="miniWithReason" disabled aria-describedby="w2">Save</button><span id="w2" data-why-off>Type the place first.</span>
      <button class="neu-bd-under" data-k="dialUnder" disabled aria-describedby="w3">Under</button><span id="w3" data-why-off>One estimate.</span>
      <button class="cta" data-k="quietReason" disabled aria-describedby="w4">Save</button><span id="w4" class="sr-only" data-why-off>quiet</span>
      <button class="cta soft" data-k="soft">5 haven’t replied</button>
      <button class="cta ghost" data-k="ghost">Not now</button>
      <button class="cta" data-k="later">Later</button>
      <div data-dn-keys><button class="cta neu-dn-hint" data-k="legend">L later</button></div>
      <button class="cta hid" data-k="hidden">Hidden key</button>
    </div>
    <button class="cta" data-k="offBoard">Outside the hero</button>`);
  const lit = async () => (await litKeyInPage(page, (isLitKey) => [...document.querySelectorAll('[data-k]')].filter(isLitKey).map((e) => e.getAttribute('data-k'))));
  expect(await lit(), 'enabled .cta and disabled .cta with a printed reason; nothing else').toEqual(['enabled', 'waiting']);
  // the dial: a disabled Under/Over beside an enabled Save is exactly one key
  await page.evaluate(() => { document.querySelectorAll('[data-k]').forEach((e) => { if (!['dialUnder'].includes(e.getAttribute('data-k'))) e.classList.add('hid'); });
    const b = document.createElement('button'); b.className = 'cta'; b.setAttribute('data-k', 'dialSave'); b.textContent = 'Save it'; document.querySelector('.board').appendChild(b); });
  expect(await lit(), 'budget dial: disabled Under with an enabled Save is exactly one').toEqual(['dialSave']);
  // an enabled key beside a dead disabled .cta is one
  await page.evaluate(() => { const d = document.createElement('button'); d.className = 'cta'; d.disabled = true; d.setAttribute('data-k', 'dead'); d.textContent = 'Dead'; document.querySelector('.board').appendChild(d); });
  expect(await lit(), 'an enabled key plus a dead disabled .cta is one').toEqual(['dialSave']);
});

// RED-PROOF OF P1's list (pure, any branch): the panel's own text, as read 12/22/2026 from a couples trip with every step done. Three
// parts open, three set; the Timeline row ("On track") sits between the set parts and "Counted on their own" and is not a part.
test('stripFaults: a segment off its row, a missing row, a missing segment and two current parts are each caught', () => {
  const rows = [{ row: 'date', state: 'done' }, { row: 'food', state: 'now' }, { row: 'part:rain', state: 'open', beforeDay: true }, { row: 'budget', state: 'said' }];
  const good = [{ part: 'date', row: 'date', state: 'done' }, { part: 'food', row: 'food', state: 'needs' }, { part: 'rain', row: 'part:rain', state: 'needs' }, { part: 'budget', row: 'budget', state: 'now' }];
  const but = (i, x) => good.map((s, k) => (k === i ? { ...s, ...x } : s));
  expect(stripFaults(good, rows, 4)).toEqual([]);
  expect(stripFaults(but(0, { state: 'open' }), rows, 4)).toEqual(['date is open, its row date is done']);
  expect(stripFaults(but(2, { state: 'open' }), rows, 4)).toEqual(['rain is open, its row part:rain is needs']);
  expect(stripFaults(but(0, { row: 'gone' }), rows, 4)).toEqual(['date: no row gone on Your plan']);
  expect(stripFaults(good, rows, 5)).toEqual(['4 segments for 5 counted parts']);
  expect(stripFaults(but(1, { state: 'now' }), rows, 4)).toEqual(['more than one current part']);
});

// THE ONE PART WITH NO ROW (ROWLESS in the kit): held to the stored plan, and to its row the day the row is drawn; no other part is let off.
test('stripFaults: the moment, which has no row yet, is held to the stored plan', () => {
  const said = { must_have_moment: 'The toast' };
  const seg = (x) => [{ part: 'moment', row: 'celebration', state: 'done', ...x }];
  expect(stripFaults(seg(), [], 1, said)).toEqual([]);
  for (const state of ['open', 'needs', 'now']) expect(stripFaults(seg({ state }), [], 1, said)).toEqual(['moment is ' + state + ', the stored plan says done']);
  for (const stored of [undefined, {}, { must_have_moment: '  ' }]) expect(stripFaults(seg(), [], 1, stored)).toEqual(['moment is done, the stored plan says it is not counted']);
  expect(stripFaults(seg({ row: 'part:moment' }), [], 1, said), 'another row name is not let off').toEqual(['moment: no row part:moment on Your plan']);
  expect(stripFaults(seg({ part: 'food' }), [], 1, said), 'another part is not let off').toEqual(['food: no row celebration on Your plan']);
  expect(stripFaults(seg(), [{ row: 'celebration', state: 'open' }], 1, said), 'a drawn row is read').toEqual(['moment is done, its row celebration is open']);
});

test('countedParts: Timeline and noted clauses are not parts', () => {
  const lines = ['What’s counted', 'Close', '3 parts still open.', 'The other 3 are set.', 'Date & time', 'Open', 'Start time not confirmed', 'Confirm the first day’s start time',
    'Venue address', 'Open', 'Venue not named yet', 'Name the venue', 'Where you are staying', 'Open', 'Rooms not held yet', 'Sort where you are staying',
    'Already set', 'Where you’re going', 'Set', 'Who’s going', 'Set', 'Budget', 'Set', 'Timeline', 'On track', '“at a vineyard”', 'Noted',
    'Protect the moment: A place or an experience that says something true about the two of you.', 'Counted on their own', 'Calls to make', '8 open'];
  const cp = countedParts(lines);
  expect(cp.parts.map((x) => x.name)).toEqual(['Date & time', 'Venue address', 'Where you are staying', 'Where you’re going', 'Who’s going', 'Budget']);
  expect([cp.done, cp.parts.length, cp.said]).toEqual([3, 6, [3, 6]]);
});

// RED-PROOF OF THE LANDING TABLE (pure, any branch): LANDS is what the app's landingStage() answers for each kind of day (rulings (b) 11/23/2026,
// (c) 11/24/2026), every page marker is drawn by the app's own JSX, and renaming ONE marker at a time makes exactly that stage go missing.
test('landing table: LANDS equals landingStage(), each page marker is drawn in the source, and renaming one is caught', () => {
  expect(landsDisagree(), 'kinds whose landing differs from landingStage()').toEqual([]);
  expect(markersMissingFromSource(), 'stages whose page marker is no longer drawn in src/*.jsx').toEqual([]);
  const src = readAppJsx();
  for (const stage of Object.keys(STAGE_PAGE)) expect(markersMissingFromSource(withMarkerRenamed(src, stage)), 'renaming the ' + stage + ' marker').toEqual([stage]);
});

// RED-PROOF OF THE RETREAT SEED (pure, any branch): the seed is filed under the playbook's own type name, spans the days the playbook says, and
// every type in the matrix comes from the sentence box or a seed (no type waits on a sentence the parser cannot file, measured 12/23/2026).
test('retreat seed: the playbook type, the playbook span, and no sentence the parser cannot file', () => {
  expect(retreatSeedFaults()).toEqual([]);
  expect(TYPES.filter((k) => !SEEDS[k] && !SENTENCES[k])).toEqual([]);
});

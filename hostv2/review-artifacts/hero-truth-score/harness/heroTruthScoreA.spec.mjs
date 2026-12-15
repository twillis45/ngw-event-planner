// R1 / R2 / freshness matrix, expected values from the seed. Records cells (HTS_OUT/cells.jsonl); the verdicts are computed afterwards.
import { test } from './fixtures.mjs';
import { PLANS, COOKOUT, QUIET, QUIET_TODAY, VP, boot, readNext, readCalm, closeCalm, emit, addDays, row, dueOn, seedLate, seedDueToday } from './heroTruthScoreKit.mjs';
const BUILD = process.env.HTS_BUILD || 'x';
const mk = (id, type, date) => ({ ...COOKOUT, id: 'hts-' + id, type, name: type + ' test', date });
const PLAN = { cookout: { ev: COOKOUT, today: '2026-12-14' } };
for (const k of Object.keys(PLANS)) PLAN[k] = { ev: PLANS[k], today: addDays(PLANS[k].date, -4) };
const EXTRA = { retreat: 'Team Retreat', friendsgiving: 'Friendsgiving', shower: 'Baby Shower', graduation: 'Graduation', gamenight: 'Game Night', brunch: 'Brunch' };
for (const [id, type] of Object.entries(EXTRA)) PLAN[id] = { ev: mk(id, type, '2026-12-22'), today: '2026-12-14' };
// states on the quiet plan (nothing late, nothing due, 35 days out)
const q = (timeline, id) => ({ ev: { ...QUIET, id: 'hts-q-' + id, timeline }, today: QUIET_TODAY });
const dToday = dueOn(QUIET, QUIET_TODAY), dYest = dueOn(QUIET, addDays(QUIET_TODAY, -1)), dTen = dueOn(QUIET, addDays(QUIET_TODAY, -10));
const STATE = {
  quiet: q([], 'quiet'), dueToday: q([row('a', dToday)], 'due'), late1: q([row('a', dYest)], 'l1'), late2: q([row('a', dYest), row('b', dTen)], 'l2'),
  late1Done: q([row('a', dYest, { done: true })], 'l1d'), late1Snoozed: q([row('a', dYest, { snoozedUntil: addDays(QUIET_TODAY, 2) })], 'l1s'),
  lateAndToday: q([row('a', dYest), row('b', dToday)], 'lt'), late1Snoozed1Late: q([row('a', dYest, { snoozedUntil: addDays(QUIET_TODAY, 2) }), row('b', dTen)], 'ls1'),
};
import fs from 'node:fs';
const DONE = new Set(fs.existsSync(process.env.HTS_OUT + '/cells.jsonl') ? fs.readFileSync(process.env.HTS_OUT + '/cells.jsonl', 'utf8').trim().split('\n').filter(Boolean).map((l) => { const c = JSON.parse(l); return [c.tag, c.key, c.vp, c.tz, c.hh + ':' + c.mm, c.neu, c.theme, c.calm ? 'C' : 'N'].join('|'); }) : []);
const cell = async (browser, tag, { key, ev, today, vp, calm = false, tz = 'UTC', hh = 10, mm = 0, neu = true, theme = 'dark' }) => {
  if (tag !== 'fresh' && DONE.has([tag, key, vp, tz, hh + ':' + mm, neu, theme, calm ? 'C' : 'N'].join('|'))) return;
  const rec = { build: BUILD, tag, key, vp, tz, hh, mm, neu, theme, calm, seed: { late: seedLate(ev, today), dueToday: seedDueToday(ev, today), today } };
  let c; try {
    c = await boot(browser, { vp: VP[vp], ev, today, hh, mm, tz, skipCalm: !calm, neu, theme });
    if (calm) { rec.calm = await readCalm(c.page); await closeCalm(c.page); }
    rec.next = await readNext(c.page);
    if (!neu) rec.bodyText = await c.page.evaluate(() => document.body.innerText.replace(/\s+/g, ' ').slice(0, 4000));
    rec.errors = c.errors;
  } catch (e) { rec.err = String(e.message || e).slice(0, 300); } finally { if (c) await c.ctx.close(); }
  emit(rec);
};
const R12_VP = ['D', 'IL', 'IP', 'P', 'PL'];
for (const k of Object.keys(PLAN)) for (const v of (k in EXTRA ? ['D', 'IL', 'P', 'PL'] : R12_VP)) {
  test(`A next ${k} ${v}`, async ({ browser }) => { test.setTimeout(120000); await cell(browser, 'next', { key: k, ...PLAN[k], vp: v }); });
}
for (const k of Object.keys(PLAN)) for (const v of (k in EXTRA ? ['D'] : ['D', 'IL', 'P', 'W1024', 'W1023'])) {
  test(`A calm ${k} ${v}`, async ({ browser }) => { test.setTimeout(120000); await cell(browser, 'calm', { key: k, ...PLAN[k], vp: v, calm: true }); });
}
for (const s of Object.keys(STATE)) {
  for (const v of ['D', 'IL', 'IP', 'PL']) test(`A state next ${s} ${v}`, async ({ browser }) => { test.setTimeout(120000); await cell(browser, 'next', { key: 'quiet:' + s, ...STATE[s], vp: v }); });
  for (const v of ['D', 'IL']) test(`A state calm ${s} ${v}`, async ({ browser }) => { test.setTimeout(120000); await cell(browser, 'calm', { key: 'quiet:' + s, ...STATE[s], vp: v, calm: true }); });
}
// timezones and a clock around midnight: the same seed must say the same thing wherever the host is
for (const [tz, hh, mm] of [['America/Los_Angeles', 23, 30], ['America/Los_Angeles', 0, 30], ['Asia/Tokyo', 0, 30], ['Asia/Tokyo', 23, 59], ['UTC', 23, 59], ['UTC', 0, 1]]) {
  for (const s of ['dueToday', 'late1', 'lateAndToday']) test(`A tz ${s} ${tz} ${hh}:${mm}`, async ({ browser }) => { test.setTimeout(120000); await cell(browser, 'next', { key: 'quiet:' + s, ...STATE[s], vp: 'D', tz, hh, mm }); });
  test(`A tz couples ${tz} ${hh}:${mm}`, async ({ browser }) => { test.setTimeout(120000); await cell(browser, 'next', { key: 'couples', ...PLAN.couples, vp: 'D', tz, hh, mm }); });
}
// default look and light theme
for (const k of ['cookout', 'couples', 'wedding']) for (const v of ['D', 'P']) test(`A default ${k} ${v}`, async ({ browser }) => { test.setTimeout(120000); await cell(browser, 'next', { key: k, ...PLAN[k], vp: v, neu: false }); });
for (const k of ['cookout', 'couples']) for (const v of ['D', 'PL']) test(`A light ${k} ${v}`, async ({ browser }) => { test.setTimeout(120000); await cell(browser, 'next', { key: k, ...PLAN[k], vp: v, theme: 'light' }); });
for (const k of ['cookout', 'couples']) test(`A light calm ${k}`, async ({ browser }) => { test.setTimeout(120000); await cell(browser, 'calm', { key: k, ...PLAN[k], vp: 'D', calm: true, theme: 'light' }); });
// freshness: answer the budget question, the screen must move on and keep telling the truth
for (const k of ['cookout', 'couples']) for (const v of ['D', 'P']) test(`A fresh ${k} ${v}`, async ({ browser }) => {
  test.setTimeout(120000); const { ev, today } = PLAN[k]; const rec = { build: BUILD, tag: 'fresh', key: k, vp: v, seed: { late: seedLate(ev, today), today } }; let c;
  try {
    c = await boot(browser, { vp: VP[v], ev, today, skipCalm: true }); const p = c.page;
    rec.before = await readNext(p);
    const opt = p.locator('.board[data-shell-view="next"] .optrow'); const n = await opt.count(); rec.optCount = n;
    if (n > 1) { await opt.nth(1).click(); await p.waitForTimeout(300); }
    const key = p.locator('[data-budget-plan]'); const kc = await key.count();
    if (kc) { rec.keyText = await key.first().innerText(); await key.first().click(); } else { const inp = p.locator('.neu-bd-in'); if (await inp.count()) { await inp.fill('900'); await p.locator('.neu-bd-save').click(); rec.keyText = 'typed 900'; } }
    await p.waitForTimeout(1500);
    rec.after = await readNext(p);
    rec.money = await p.evaluate(() => (document.body.innerText.match(/[^\n]*\$[\d,]+[^\n]*/g) || []).slice(0, 8));
  } catch (e) { rec.err = String(e.message || e).slice(0, 300); } finally { if (c) await c.ctx.close(); }
  emit(rec);
});

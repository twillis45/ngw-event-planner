// ─── WHAT SHE PAID FOR CATERING STAYS SPENT (review 2, 12/31/2026) ───────────
// She paid the "Catering" line, changed the food answer to cooking, and "spent"
// read $0: the line left the list with the caterer. Checked for every paid row
// of every playbook, from every answer of every question to every answer.
import { ALL_PLAYBOOKS, playbookFoodPlan } from '../playbooks';
import { shoppingSpent } from '../shoppingSpent';
import { COST_SOURCES } from '../knowledge/costProvenance';

const event = (type, extra = {}) => ({
  id: 'pc', type, date: '2027-06-12', guestMode: 'count', guestEstimate: 30, guestCountSource: 'host', ...extra,
});
const spent = (ev) => shoppingSpent(ev, playbookFoodPlan(ev)).total;
const payAll = (ev) => {
  const rows = ((playbookFoodPlan(ev) || {}).list || []).filter((r) => !r.skipped && !r.friendBrings && !r.broughtByCommunity);
  const by = (v) => Object.fromEntries(rows.map((r) => [r.id, v]));
  return { ...ev, foodGot: by(true), foodReal: by(true), foodLocked: by(10) };
};
const questions = (pb) => (pb.decisions || []).filter((d) => Array.isArray(d.options) && d.options.length > 1 && d.options.every((o) => typeof o === 'string'));

test('every paid row is still spent after any answer changes', () => {
  const lost = [];
  let cateringPaid = 0;
  for (const pb of ALL_PLAYBOOKS) {
    for (const d of questions(pb)) {
      for (const from of d.options) {
        const before = event(pb.type, { foodChoices: { [d.id]: from } });
        if (!playbookFoodPlan(before)) continue;
        const paid = payAll(before);
        if (paid.foodLocked['fa-catering']) cateringPaid += 1;
        const had = spent(paid);
        for (const to of d.options) {
          const got = spent({ ...paid, foodChoices: { [d.id]: to } });
          if (got !== had) lost.push(`${pb.type} ${d.id}: ${from} -> ${to}: $${had} became $${got}`);
        }
      }
    }
  }
  expect(cateringPaid).toBeGreaterThan(5);
  expect(lost).toEqual([]);
}, 120000);

// ─── EACH WATER FIGURE IS ON A PAGE THE ROW CITES ────────────────────────────
const FIGURE = /\$(\d+\.\d\d)(?:-\$?(\d+\.\d\d))?(?= a bottle| a 24-pack| in a \d\d-pack| at Walmart)/g;

test('each water figure on a row is stated by a source that row cites', () => {
  const bad = [];
  let checked = 0;
  for (const pb of ALL_PLAYBOOKS) {
    for (const p of pb.purchases || []) {
      const cp = p.costProvenance;
      if (!cp || !(cp.sources || []).includes('bottledwater-case-2026')) continue;
      const stated = new Set(cp.sources.flatMap((id) => String(COST_SOURCES[id].claim).match(/\d+\.\d\d/g) || []));
      for (const m of String(cp.claim).matchAll(FIGURE)) {
        for (const n of [m[1], m[2]].filter(Boolean)) { checked += 1; if (!stated.has(n)) bad.push(`${pb.type} ${p.id}: $${n}`); }
      }
      if (/\$0\.12-[\d.]+ a bottle (in|from) a 24-pack/.test(cp.claim)) bad.push(`${pb.type} ${p.id}: no 24-pack was $0.12`);
    }
  }
  expect(checked).toBeGreaterThan(30);
  expect([...new Set(bad)]).toEqual([]);
});

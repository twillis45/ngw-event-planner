// ─── WHAT THE DRINKS WORDS PROMISE IS ON THE LIST (review, 12/30/2026) ───────
// New Year's Eve said "the toast, water and ice stay yours" over a list with no
// ice; one bottle of water was $0.12-0.25 on one row and $0.13-0.50 on another;
// and the plan's answers were gated by a second, shorter copy of the gate.
import fs from 'fs';
import path from 'path';
import { ALL_PLAYBOOKS, playbookFoodPlan, playbookDecisionOptions } from '../playbooks';

const event = (type, extra = {}) => ({
  id: 'dw', type, date: '2027-06-12', guestMode: 'count', guestEstimate: 30, guestCountSource: 'host', ...extra,
});

const NOUNS = ['toast', 'water', 'ice', 'soda', 'tea', 'mixers', 'beer', 'wine', 'liquor', 'coffee', 'cider'];
const promises = ALL_PLAYBOOKS.flatMap((pb) => (pb.decisions || [])
  .filter((d) => d.drinksCall && d.guestsBring && /stays? yours/.test(String(d.why)))
  .map((d) => [pb.type, d]));

test('premise: there are "stays yours" sentences to check', () => { expect(promises.length).toBeGreaterThanOrEqual(4); });

test.each(promises)('%s: every drink it says stays yours is a row she buys', (type, d) => {
  const rows = playbookFoodPlan(event(type, { foodChoices: { [d.id]: d.guestsBring.option } })).list
    .filter((r) => !r.skipped && !r.friendBrings && !r.broughtByCommunity);
  const said = String(d.why).split(/(?<=\.)\s+/).filter((s) => /stays? yours/.test(s)).join(' ').toLowerCase();
  const missing = NOUNS.filter((n) => new RegExp(`\\b${n}\\b`).test(said)
    && !rows.some((r) => new RegExp(`\\b${n}\\b`, 'i').test(`${r.item} ${String(r.id).replace(/[_-]/g, ' ')}`)));
  expect(missing).toEqual([]);
});

// One band for one thing, whichever playbook's row it is.
test.each([
  [['p_water_dry', 'p_drinks_water']],
  [['p_soda_dry', 'p_drinks_soda']],
])('%s: every row reads one price band', (ids) => {
  const bands = ALL_PLAYBOOKS.flatMap((pb) => (pb.purchases || []).filter((p) => ids.includes(p.id) && !p.pricedWith)
    .map((p) => `${JSON.stringify(p.unitCostRange)} ${JSON.stringify(p.costProvenance.sources)}`));
  expect(bands.length).toBeGreaterThan(3);
  expect([...new Set(bands)]).toHaveLength(1);
});

// Figures the water page no longer carries (the page they came from is gone).
test('no row quotes a figure its water source does not state', () => {
  const dir = path.join(__dirname, '../playbooks/data');
  const stale = /\$0\.13-0\.25|\$0\.17-0\.38|rising (to|toward) \$0\.50|\$4-9|\$4-7 on sale|LatestCost/;
  const hits = fs.readdirSync(dir).filter((f) => f.endsWith('.js')).flatMap((f) => fs.readFileSync(path.join(dir, f), 'utf8')
    .split('\n').map((l, i) => (l.includes('bottledwater-case-2026') && stale.test(l) ? `${f}:${i + 1}` : null)).filter(Boolean));
  expect(hits).toEqual([]);
});

// The plan's answers and the board's answers pass one gate.
test('the food plan offers what the decision offers, in every context', () => {
  const contexts = [
    {}, { guestEstimate: 6 }, { guestEstimate: 6, isDestination: true, lodgingKitchen: false, foodChoices: { lodging: 'Hotel room block' } },
  ];
  const off = [];
  let compared = 0;
  for (const pb of ALL_PLAYBOOKS) {
    for (const ctx of contexts) {
      const ev = event(pb.type, ctx);
      for (const c of (playbookFoodPlan(ev) || { choices: [] }).choices || []) {
        const one = playbookDecisionOptions(ev, c.id);
        if (!one || one.known) continue;
        compared += 1;
        if (JSON.stringify(one.options) !== JSON.stringify(c.options)) off.push(`${pb.type} ${c.id} ${JSON.stringify(ctx)}: plan ${c.options.length}, decision ${one.options.length}`);
      }
    }
  }
  expect(compared).toBeGreaterThan(200);
  expect([...new Set(off)]).toEqual([]);
});

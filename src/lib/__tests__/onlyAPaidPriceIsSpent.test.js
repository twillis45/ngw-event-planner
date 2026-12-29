// ─── ONLY A PRICE THE HOST PAID COUNTS AS SPENT (owner ruling 1, 12/16/2026;
// approved 12/26 "Go with all recommendations") ──────────────────────────────
// A ticked line with no price she paid (our estimate, "Use typical prices", a
// line she added with no cost, a rental with no typed price) is UNPRICED: it
// adds nothing to spent, stays in the plan as planned money, and every surface
// says so with one phrase. Made-up plan only.
// Words approved by the owner 12/26/2026 ("Use Opus wording").
import { moneyFigures, moneyPartsLine, moneyText, MONEY_BAR_NOTE } from '../moneyFigures';
import { readFileSync } from 'fs';
import { join } from 'path';
import { costRowIsEstimate, unpricedRowWords } from '../planCosts';
import { hostSpending } from '../hostSpending';
import { playbookFoodPlan, playbookCapacity, ALL_PLAYBOOKS } from '../playbooks';
import { shoppingSpent, groupMoney, shoppingLineCost, rentalsSpent, unpricedText, receiptSave } from '../shoppingSpent';
import { shoppingBar, setSeparatePrices, markNewPrices } from '../shoppingPriceRule';
import { moneyPathState, MONEY_PART } from '../partPaths';
import { partPath } from '../partPath';
import { stepToggleEdit } from '../stepToggle';
import { answerPlanQuestion } from '../askPlan';
import { budgetOverPanel } from '../budgetOverPanel';
import { budgetHeroCopy } from '../budgetCopy';

const PLAN = {
  id: 'sp', name: 'Maple Street Cookout', type: 'Cookout', date: '2099-01-23', guestMode: 'count', guestEstimate: 12, guestCount: 12, guestCountSource: 'host',
  totalBudget: 800, budget: [], vendors: [], guests: [], timeline: [],
  foodChoices: { hosting_model: 'Host provides everything', main_dish: 'Ribs and chicken', grill_master: 'Host grills' },
};
const BASE_LIST = playbookFoodPlan(PLAN, { priceFactor: 1 }).list;
const KEEP = ['p_ribs', 'p_chicken', 'p_buns', 'p_ice', 'p_foil_pans'];
const EV = { ...PLAN, foodSkip: Object.fromEntries(BASE_LIST.filter((i) => !KEEP.includes(i.id)).map((i) => [i.id, true])) };
const PAID = { p_ribs: 52, p_chicken: 24, p_buns: 14, p_ice: 8, p_foil_pans: 22 };
const mk = (got, priced, extra = {}) => ({
  ...EV, foodGot: Object.fromEntries(got.map((k) => [k, true])),
  foodLocked: Object.fromEntries(priced.map((k) => [k, PAID[k]])), foodReal: Object.fromEntries(priced.map((k) => [k, true])), ...extra,
});
const ZERO = mk([], []);
const ONE = mk(['p_ribs'], []);
const SOME = mk(['p_ribs', 'p_chicken', 'p_buns', 'p_ice'], ['p_ribs']);
const ALL = mk(KEEP, KEEP);

const planOf = (ev) => playbookFoodPlan(ev, { priceFactor: 1 });
const line = (ev, id) => planOf(ev).list.find((i) => i.id === id);
const cost = (ev, ...ids) => ids.reduce((t, id) => t + shoppingLineCost(line(ev, id)), 0);
const money = (ev) => hostSpending(ev, 1);
const spentStep = (ev) => partPath(MONEY_PART, moneyPathState(ev, money(ev))).steps.find((s) => s.k === 'spent');
const ask = (ev) => { const s = money(ev); return answerPlanQuestion('How much have I spent?', { event: ev, money: { planned: s.total, expected: s.expected, spent: s.spent, unpricedItems: s.unpricedItems, unpricedPlanned: s.unpricedPlanned } }); };
const dollars = (n) => '$' + Math.round(n).toLocaleString('en-US');
const about = (n) => `about ${dollars(n)}`;

test('the list has the five invented lines', () => {
  expect(planOf(EV).list.filter((i) => !i.skipped).map((i) => i.id).sort()).toEqual([...KEEP].sort());
});

test('one phrase', () => {
  expect([unpricedText(0), unpricedText(1), unpricedText(3)]).toEqual(['', '1 price to add', '3 prices to add']);
});

describe('spent is what she paid, and nothing else', () => {
  test('a ticked estimate is unpriced, not spent', () => {
    expect(money(ONE)).toMatchObject({ spent: 0, unpricedItems: 1, unpricedPlanned: cost(ONE, 'p_ribs') });
  });
  test('some priced: the typed price is spent, the other three are counted', () => {
    expect(money(SOME)).toMatchObject({ spent: PAID.p_ribs, unpricedItems: 3, unpricedPlanned: cost(SOME, 'p_chicken', 'p_buns', 'p_ice') });
    expect(shoppingSpent(SOME, planOf(SOME))).toMatchObject({ total: PAID.p_ribs, unpriced: 3, unpricedIds: expect.arrayContaining(['p_chicken', 'p_buns', 'p_ice']) });
    expect(shoppingBar(SOME, planOf(SOME))).toMatchObject({ paid: PAID.p_ribs, unpriced: 3 });
  });
  test('unpriced money stays in what the plan should cost', () => {
    expect(money(SOME).expected).toBeGreaterThanOrEqual(PAID.p_ribs + cost(SOME, 'p_chicken', 'p_buns', 'p_ice', 'p_foil_pans'));
  });
  test('a “Use typical prices” figure is not a price she paid', () => {
    const ev = { ...ONE, foodLocked: { p_ribs: 40 }, foodReal: {} };
    expect(money(ev)).toMatchObject({ spent: 0, unpricedItems: 1 });
  });
  test('a line she added counts at its cost; with no cost it is unpriced', () => {
    const add = (c) => mk([], [], { foodAdd: [{ id: 'add-1', name: 'Bakery cake', ...(c ? { cost: c } : {}) }], foodGot: { 'add-1': true } });
    expect(money(add(18))).toMatchObject({ spent: 18, unpricedItems: 0 });
    expect(money(add(0))).toMatchObject({ spent: 0, unpricedItems: 1 });
    expect(shoppingBar(add(0), planOf(add(0))).unpriced).toBe(1);
  });
  test('rentals: a tick with no typed price is unpriced; a typed price or her own cost is spent; owned is neither', () => {
    const rented = playbookCapacity(EV).items.find((i) => i.costLow > 0);
    const got = { ...EV, capacityChecked: { [rented.key]: true } };
    expect(money(got)).toMatchObject({ spent: 0, unpricedItems: 1 });
    expect(money({ ...got, capacityLocked: { [rented.key]: 30 } })).toMatchObject({ spent: 30, unpricedItems: 0 });
    const owned = { ...got, capacityOwned: { [rented.key]: true } };
    expect(rentalsSpent(owned, playbookCapacity(owned))).toMatchObject({ total: 0, unpriced: 0 });
    const mine = { ...EV, capacityAdd: [{ id: 'cap-1', name: 'Tent', qty: 1, cost: 75 }], capacityChecked: { 'cap-1': true } };
    expect(money(mine)).toMatchObject({ spent: 75, unpricedItems: 0 });
  });
});

test('all priced: nothing is left planned on a shopping part (the “$90 paid · $2 planned” trace)', () => {
  // The engine rounds its food total to $5; with every line priced there is nothing left to estimate.
  const s = money(ALL);
  const list = s.categories.filter((c) => ['Catering', 'Bar / Beverage', 'Supplies'].includes(c.label));
  expect(list.length).toBeGreaterThan(0);
  list.forEach((c) => expect([c.label, c.expected]).toEqual([c.label, c.spent]));
});

describe('a group of the list', () => {
  const mains = (ev) => planOf(ev).list.filter((i) => ['p_ribs', 'p_chicken'].includes(i.id));
  test('paid, planned and unpriced', () => {
    expect(groupMoney(ZERO, mains(ZERO))).toEqual({ paid: 0, planned: cost(ZERO, 'p_ribs', 'p_chicken'), unpriced: 0 });
    expect(groupMoney(SOME, mains(SOME))).toEqual({ paid: PAID.p_ribs, planned: cost(SOME, 'p_chicken'), unpriced: 1 });
  });
});

describe('what’s spent', () => {
  test('nothing ticked', () => expect(spentStep(ZERO)).toMatchObject({ val: 'Nothing yet' }));
  test('nothing priced: the count, then the planned money, and no done check', () => {
    const s = spentStep(ONE);
    expect(s).toMatchObject({ val: '1 price to add', sub: about(cost(ONE, 'p_ribs')) });
    expect(s.state).not.toBe('done');
  });
  test('some priced', () => {
    expect(spentStep(SOME)).toMatchObject({ state: 'done', val: '$52 so far', sub: `3 prices to add · ${about(cost(SOME, 'p_chicken', 'p_buns', 'p_ice'))}` });
  });
  test('all priced: no second line', () => {
    expect(spentStep(ALL).val).toBe('$120 so far');
    expect(spentStep(ALL).sub || '').toBe('');
  });
});

describe('Ask: “How much have I spent?”', () => {
  const ONLY = 'Only prices you enter count as spent. Add what you paid and this updates.';
  test('some priced', () => {
    expect(ask(SOME)).toMatchObject({ answer: `You’ve spent $52 so far of your $800 budget. 3 prices to add (${about(cost(SOME, 'p_chicken', 'p_buns', 'p_ice'))}).`, basis: [ONLY] });
  });
  test('none priced', () => {
    expect(ask(ONE)).toMatchObject({ answer: `Not known yet. 1 price to add (${about(cost(ONE, 'p_ribs'))}).`, basis: [ONLY] });
  });
  test('nothing ticked', () => {
    expect(ask(ZERO)).toMatchObject({ answer: 'Nothing yet of your $800 budget.', basis: ['Tick what you buy and add what you paid.'] });
  });
  test('all priced', () => {
    expect(ask(ALL)).toMatchObject({ answer: 'You’ve spent $120 so far of your $800 budget.', basis: ['Counts the prices you entered and what you’ve paid vendors.'] });
  });
});

describe('over budget', () => {
  const panel = (ev) => { const e = { ...ev, totalBudget: 50 }; const spend = money(e); return { p: budgetOverPanel({ planned: 50, spend }), spend }; };
  test('some paid', () => {
    const { p, spend } = panel(SOME);
    expect(p.plain).toBe(`Your plan adds up to ${dollars(spend.expected)}: $52 paid, ${dollars(spend.expected - 52)} still estimated. 3 prices to add. Your budget is $50.`);
    // The row tags are the ones approved 12/29/2026: how much is still ours to guess.
    expect(p.parts.some((x) => /^\$\d+ still estimated$/.test(x.tag))).toBe(true);
  });
  test('nothing paid', () => {
    const { p, spend } = panel(ONE);
    expect(p.plain).toBe(`Your plan adds up to ${dollars(spend.expected)}, all of it estimated. 1 price to add. Your budget is $50.`);
    p.parts.forEach((x) => expect(x.tag).toBe('estimated'));
  });
  test('all paid', () => {
    const { p } = panel(ALL);
    p.parts.filter((x) => x.label !== 'Rentals').forEach((x) => expect([x.label, x.tag]).toEqual([x.label, '']));
    expect(p.plain).toBe('Your plan adds up to $351: $120 paid, $231 still estimated. Your budget is $50.');
  });
});

describe('over budget: booked means agreed and not paid', () => {
  const panel = (ev) => { const e = { ...ev, totalBudget: 50 }; const spend = money(e); return { p: budgetOverPanel({ planned: 50, spend }), spend }; };
  const DJ = { id: 'v-dj', name: 'Elm Sound', category: 'DJ', status: 'Booked', cost: 900 };
  const STAY = { lodgingOptions: [{ id: 'o1', label: 'Lake House', url: 'https://example.com/1', sleeps: 12, totalPrice: 3000, fees: 400, status: 'chosen' }] };
  const CRABS = { crabPlan: { crabEatingHeadcount: 8, lines: [{ id: 'b', size: 'large', unit: 'bushel', quantity: 1, estimatedCountPerUnit: 66, pricePerUnit: 200 }] } };
  test('paid, then booked but not paid, then still estimated', () => {
    const { p, spend } = panel({ ...SOME, vendors: [DJ] });
    expect(p.plain).toBe(`Your plan adds up to ${dollars(spend.expected)}: $52 paid, $900 booked but not paid, ${dollars(spend.expected - 952)} still estimated. 3 prices to add. Your budget is $50.`);
  });
  test('a part that is zero is left out', () => {
    const { p, spend } = panel({ ...ONE, vendors: [DJ] });
    expect(p.plain).toBe(`Your plan adds up to ${dollars(spend.expected)}: $900 booked but not paid, ${dollars(spend.expected - 900)} still estimated. 1 price to add. Your budget is $50.`);
  });
  test('a stay she only chose, and a crab order, are not booked yet, in the sentence and in the money line', () => {
    const { p, spend } = panel({ ...ONE, ...STAY, ...CRABS });
    expect(spend.categories.filter((c) => ['Lodging', 'Crab order'].includes(c.label)).map((c) => c.label).sort()).toEqual(['Crab order', 'Lodging']);
    expect(p.plain).toBe(`Your plan adds up to ${dollars(spend.expected)}: ${dollars(spend.expected - 3600)} still estimated, $3,600 not booked yet. 1 price to add. Your budget is $50.`);
    const mf = moneyFigures(spend);
    expect([mf.booked, mf.notBooked]).toEqual([0, 3600]);
    expect(moneyPartsLine(mf)).toContain('$3,600 not booked yet');
    expect(moneyPartsLine(mf)).not.toMatch(/\$[\d,]+ booked(?! yet)/);
  });
  test('a stay she booked is booked but not paid', () => {
    const { p, spend } = panel({ ...ONE, ...STAY, lodging: { hotelName: 'Lake House' } });
    expect(p.plain).toBe(`Your plan adds up to ${dollars(spend.expected)}: $3,400 booked but not paid, ${dollars(spend.expected - 3400)} still estimated. 1 price to add. Your budget is $50.`);
  });
});

describe('ticking a shop step', () => {
  const tick = (extra) => {
    const ev = { ...EV, ...extra, timeline: [{ id: 't1', task: 'Shop the groceries and drinks on your list', done: false }] };
    return stepToggleEdit(ev, 0, planOf(ev).list).msg;
  };
  const priced = (ids) => mk([], ids);
  test('no price yet on any of them', () => {
    expect(tick({})).toMatch(/ 5 items marked bought\. Add what you paid in the shopping list\.$/);
  });
  test('some missing', () => {
    expect(tick(priced(['p_ribs', 'p_ice']))).toMatch(/ 5 items marked bought\. Add what you paid for 3 of them in the shopping list\.$/);
  });
  test('a single item', () => {
    expect(tick(mk(KEEP.filter((k) => k !== 'p_ribs'), []))).toMatch(/ 1 item marked bought\. Add what you paid in the shopping list\.$/);
  });
  test('none missing', () => {
    expect(tick(priced(KEEP))).toMatch(/ 5 items marked bought\.$/);
  });
});

test('vendors with no price, one and two', () => {
  const v = (n) => Array.from({ length: n }, (_, i) => ({ id: 'u' + i, name: 'Vendor ' + i }));
  expect(budgetHeroCopy({ ...ZERO, vendors: v(1) }, 1).caveat).toBe('1 vendor still needs a price, so this can change.');
  expect(budgetHeroCopy({ ...ZERO, vendors: v(2) }, 1).caveat).toBe('2 vendors still need a price, so this can change.');
});

// ── THE FULL LIST (SP review, 12/26/2026) ─────────────────────────────────
// A part priced with its dish (cups with tableware, ketchup with condiments)
// reads $0–$0: there is no price to add, and it leaves nothing "planned". The
// fixtures above skip those lines, so these run every list whole.
describe('a full list, every priced line paid', () => {
  const rows = ALL_PLAYBOOKS.map((pb) => {
    const base = { ...PLAN, type: pb.type, foodChoices: {} };
    const hers = playbookFoodPlan(base, { priceFactor: 1 })?.list?.filter((i) => !i.skipped && !i.excludeFromFoodTotal && !i.friendBrings && !i.broughtByCommunity) || [];
    const priced = hers.filter((i) => shoppingLineCost(i) > 0);
    const ev = {
      ...base, foodGot: Object.fromEntries(hers.map((i) => [i.id, true])),
      foodLocked: Object.fromEntries(priced.map((i) => [i.id, Math.round(shoppingLineCost(i))])), foodReal: Object.fromEntries(priced.map((i) => [i.id, true])),
    };
    return { type: pb.type, ev, parts: hers.length - priced.length, total: hers.length };
  }).filter((r) => r.total > 0);
  test('the sweep covers lists that carry parts priced with a dish', () => {
    expect(rows.length).toBeGreaterThan(20);
    expect(rows.filter((r) => r.parts > 0).map((r) => r.type)).toContain('The Cookout');
  });
  test('no price is still to add', () => {
    expect(rows.map((r) => [r.type, money(r.ev).unpricedItems, shoppingBar(r.ev, planOf(r.ev)).unpriced, groupMoney(r.ev, planOf(r.ev).list).unpriced])
      .filter(([, a, b, c]) => a || b || c)).toEqual([]);
  });
  test('nothing is left planned on a shopping part', () => {
    const left = rows.flatMap((r) => money(r.ev).categories
      .filter((c) => ['Catering', 'Bar / Beverage', 'Supplies'].includes(c.label) && c.expected !== c.spent)
      .map((c) => [r.type, c.label, c.expected, c.spent]));
    expect(left).toEqual([]);
  });
  test('ticking a shop step counts only the prices there are to add', () => {
    const r = rows.find((x) => x.type === 'The Cookout');
    const ev = { ...r.ev, foodGot: {}, timeline: [{ id: 't1', task: 'Shop the groceries and drinks on your list', done: false }] };
    expect(stepToggleEdit(ev, 0, planOf(ev).list).msg).toMatch(/ items marked bought\.$/);
  });
});

// ── SEPARATE PRICES, ONE LIST (owner 12/10 "stop bundling", restated 12/26) ──
// In the preview look (?neu=1) every part is its own line with its share of the
// plan's figure. Your money counts those same lines: a price covers only the
// line it is typed on, and every other ticked line is a price to add.
describe('separate prices: the list and Your money are the same lines', () => {
  beforeAll(() => setSeparatePrices(true));
  afterAll(() => setSeparatePrices(false));
  const hersOf = (ev) => planOf(ev).list.filter((i) => !i.skipped && !i.excludeFromFoodTotal && !i.friendBrings && !i.broughtByCommunity);
  const all = () => ALL_PLAYBOOKS.map((pb) => {
    const base = { ...PLAN, type: pb.type, foodChoices: {} };
    if (!planOf(base)?.list?.length) return null;
    const hers = hersOf(base);
    return { type: pb.type, hers, ev: { ...base, foodGot: Object.fromEntries(hers.map((i) => [i.id, true])) } };
  }).filter((r) => r && r.hers.length);
  const half = (r) => {
    const ids = r.hers.filter((_, i) => i % 2 === 0).map((i) => i.id);
    return { ...r.ev, foodLocked: Object.fromEntries(ids.map((id) => [id, 7])), foodReal: Object.fromEntries(ids.map((id) => [id, true])) };
  };
  test('no line reads “priced with” another', () => {
    expect(all().flatMap((r) => r.hers.filter((i) => i.pricedWith).map((i) => r.type + ':' + i.id))).toEqual([]);
  });
  test('the bar and Your money: the same count and the same planned dollars, on every list', () => {
    const bad = [];
    all().forEach((r) => [r.ev, half(r)].forEach((ev) => {
      const bar = shoppingBar(ev, planOf(ev)); const g = groupMoney(ev, planOf(ev).list); const m = money(ev);
      if (bar.unpriced !== m.unpricedItems || g.unpriced !== m.unpricedItems) bad.push([r.type, 'count', bar.unpriced, g.unpriced, m.unpricedItems]);
      if (Math.abs(bar.estimated - m.unpricedPlanned) > 0.01 || Math.abs(g.planned - m.unpricedPlanned) > 0.01) bad.push([r.type, 'planned', bar.estimated, g.planned, m.unpricedPlanned]);
    }));
    expect(bad).toEqual([]);
  });
  test('a price on the dish covers only the dish', () => {
    const r = all().find((x) => x.type === 'The Cookout');
    // Typed now, so marked (owner 12/26, "keep old saved prices").
    const ev = { ...r.ev, ...markNewPrices(r.ev, { foodLocked: { p_tableware: 12 }, foodReal: { p_tableware: true } }) };
    expect(money(ev).unpricedItems).toBe(r.hers.length - 1);
    expect(money(ev).unpricedItems).toBe(shoppingBar(ev, planOf(ev)).unpriced);
  });
  test('a receipt covering everything leaves no price to add, except a line with no figure to share by', () => {
    const left = [];
    all().forEach((r) => {
      const rec = receiptSave(r.ev, planOf(r.ev), { id: 'r1', total: 5000 });
      const ev = { ...r.ev, ...markNewPrices(r.ev, rec.patch) };
      const zero = r.hers.filter((i) => !(shoppingLineCost(i) > 0)).map((i) => i.id);
      if (money(ev).unpricedItems !== zero.length || shoppingBar(ev, planOf(ev)).unpriced !== zero.length) left.push([r.type, money(ev).unpricedItems, zero]);
      else if (zero.length) left.push([r.type, 'no figure', zero]);
    });
    expect(left).toEqual([]);
  });
});

// ── KEEP OLD SAVED PRICES (owner 12/26) ───────────────────────────────────
// A dish price saved before the parts were separated keeps covering them: no
// plan's totals jump. A price typed from now on is marked, and covers only its line.
describe('a dish price saved before keeps covering its parts', () => {
  const BASE = { ...PLAN, type: 'The Cookout', foodChoices: {} };
  const whole = () => playbookFoodPlan(BASE, { priceFactor: 1 }).list.filter((i) => !i.skipped);
  const old = () => {   // saved in the bundled look: each priced line at its own figure
    const priced = whole().filter((i) => shoppingLineCost(i) > 0);
    return {
      ...BASE, foodGot: Object.fromEntries(priced.map((i) => [i.id, true])),
      foodLocked: Object.fromEntries(priced.map((i) => [i.id, Math.round(shoppingLineCost(i))])), foodReal: Object.fromEntries(priced.map((i) => [i.id, true])),
    };
  };
  const inNeu = (fn) => { setSeparatePrices(true); try { return fn(); } finally { setSeparatePrices(false); } };
  const view = (ev) => { const p = planOf(ev); const m = money(ev); return { bar: shoppingBar(ev, p), group: groupMoney(ev, p.list), m }; };
  const agree = ({ bar, group, m }) => {
    expect([bar.unpriced, group.unpriced]).toEqual([m.unpricedItems, m.unpricedItems]);
    expect(bar.paid).toBeCloseTo(group.paid, 2);
    expect(bar.estimated).toBeCloseTo(group.planned, 2);
  };

  test('the totals are the same as before, with nothing to add under a priced dish', () => {
    const ev = old();
    const before = view(ev);
    const after = inNeu(() => view(ev));
    expect(after.m.expected).toBe(before.m.expected);
    expect([after.m.spent, after.m.unpricedItems, after.bar.unpriced, after.bar.estimated]).toEqual([before.m.spent, 0, 0, 0]);
    agree(after);
  });
  test('a dish price typed now covers only the dish: the parts stay planned', () => {
    const start = { ...BASE, foodGot: { p_tableware: true } };
    inNeu(() => {
      const ev = { ...start, ...markNewPrices(start, { foodLocked: { p_tableware: 12 }, foodReal: { p_tableware: true } }) };
      const parts = planOf(ev).list.filter((i) => /^p_tableware_/.test(i.id));
      expect(parts.length).toBe(3);
      parts.forEach((i) => expect(shoppingLineCost(i)).toBeGreaterThan(0));
      agree(view(ev));
    });
  });
  test('only a newly written price is marked, and nothing stored is rewritten', () => {
    const ev = { ...BASE, foodLocked: { p_ice: 8 }, foodReal: { p_ice: true } };
    const patch = { foodLocked: { p_ice: 8, p_buns: 14 }, foodReal: { p_ice: true, p_buns: true } };
    inNeu(() => {
      expect(markNewPrices(ev, patch)).toEqual({ ...patch, foodLinePrice: { p_buns: true } });
      // A changed amount re-scales a saved price (no foodReal): it stays as saved.
      const scaled = { foodLocked: { p_ice: 9 } };
      expect(markNewPrices(ev, scaled)).toBe(scaled);
      // Undo hands the earlier marks back; they are not marked again.
      const undo = { ...patch, foodLinePrice: undefined };
      expect(markNewPrices(ev, undo)).toBe(undo);
    });
    // Typed in the bundled look, the dish price still means the whole set.
    expect(markNewPrices(ev, patch)).toBe(patch);
  });
});

describe('the words around the money (Opus review, 12/29/2026)', () => {
  test('the money note does not say nothing is bought', () => {
    expect(MONEY_BAR_NOTE).toBe('Booked means you agreed a price and haven’t paid all of it. Estimated means we don’t have a price you paid or agreed yet, so it can still change.');
  });
  test('Ask says the whole estimated figure, and the prices to add apart from it', () => {
    const s = money(SOME);
    const r = answerPlanQuestion('how much is left?', { event: SOME, money: { planned: 800, expected: s.expected, expectedEstimated: s.expectedEstimated, spent: s.spent, unpricedItems: s.unpricedItems, unpricedPlanned: s.unpricedPlanned } });
    expect(s.expectedEstimated).toBeGreaterThan(s.unpricedPlanned);
    expect(r.basis.slice(1)).toEqual([`About ${dollars(s.expectedEstimated)} of that is still estimated.`, '3 prices to add.']);
  });
  test('rentals with every price paid read paid, not estimate', () => {
    const mine = { ...EV, capacityAdd: [{ id: 'cap-1', name: 'Tent', qty: 1, cost: 75 }], capacityChecked: { 'cap-1': true } };
    const cap = playbookCapacity(mine);
    const got = Object.fromEntries(cap.items.filter((i) => !i.skipped && !i.owned).map((i) => [i.key, true]));
    const all = { ...mine, capacityChecked: got, capacityLocked: Object.fromEntries(Object.keys(got).filter((k) => k !== 'cap-1').map((k) => [k, 10])) };
    const row = money(all).categories.find((c) => c.label === 'Rentals');
    expect([row.paid, row.expected, costRowIsEstimate(row)]).toEqual([true, row.spent, false]);
    expect(costRowIsEstimate(money(mine).categories.find((c) => c.label === 'Rentals'))).toBe(true);
  });
  test('a booked row keeps its own words when the list under it has unpriced ticks', () => {
    expect(unpricedRowWords({ source: 'vendor', unpriced: 2, got: 52 }, (n) => '$' + n)).toBe('');
    expect(unpricedRowWords({ source: 'estimate', unpriced: 2, got: 52 }, (n) => '$' + n)).toBe('$52 paid · 2 prices to add');
  });
});

// REVIEW ROUND 2 (12/29/2026). A: with a cent in a price the sentence's parts did not add to the total it printed
// ("$943.55: $95.55 paid, $848.45 still estimated" next to parts of a $944 whole).
describe('over budget, with a price that has cents', () => {
  const ev = { ...SOME, totalBudget: 50, foodLocked: { p_ribs: 95.55 }, vendors: [{ id: 'v-dj', name: 'Elm Sound', category: 'DJ', status: 'Booked', cost: 900 }] };
  const spend = money(ev);
  const p = budgetOverPanel({ planned: 50, spend });
  const mf = moneyFigures({ ...spend, planned: 50 });
  const num = (t) => Number(t.replace(/[$,]/g, ''));
  test('the total and each part are the money line’s own printing', () => {
    expect(p.plain).toBe(`Your plan adds up to ${moneyText(mf, 'expected')}: $95.55 paid, $900 booked but not paid, ${moneyText(mf, 'estimated')} still estimated. 3 prices to add. Your budget is $50.`);
    const line = moneyPartsLine(mf);
    ['expected', 'spent', 'booked', 'estimated'].forEach((k) => expect(line).toContain(moneyText(mf, k)));
  });
  test('the parts add to the total, within the one whole-dollar rounding', () => {
    const [total, ...parts] = p.plain.split('. ')[0].match(/\$[\d,]+(\.\d\d)?/g).map(num);
    expect(parts).toHaveLength(3);
    expect(Math.abs(parts.reduce((a, b) => a + b, 0) - total)).toBeLessThanOrEqual(0.5);
    expect(Number.isInteger(total)).toBe(true);
  });
  test('the panel prints one total', () => {
    const total = moneyText(mf, 'expected');
    expect(p.sentence).toContain(`cost ${total}`);
    expect(p.figures).toContain(`Expected ${total} /`);
    expect(p.head).toBe(`${moneyText(mf, 'headroom')} over, expected`);
  });
});

describe('the money words are typed in one place', () => {
  const code = (f) => readFileSync(join(__dirname, '../../..', f), 'utf8').replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$|\s\/\/ .*$/gm, '');
  test.each(['src/lib/shoppingSpent.js', 'src/lib/budgetOverPanel.js', 'src/lib/askPlan.js', 'src/lib/planCosts.js', 'hostv2/src/HostShellV2.jsx'])('%s reads them from MONEY_LABELS', (f) => {
    expect(code(f).match(/.{0,50}(still estimated|\} paid\b|<\/b> spent\b).{0,20}/g) || []).toEqual([]);
  });
  test('the well’s spoken label too', () => {
    expect(code('hostv2/src/PartsKitV2.jsx')).not.toMatch(/' spent\. '/);
  });
});

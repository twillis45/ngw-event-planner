// ─── PLANNED MEALS ARE TIED TO THE BUDGET (owner 12/17/2026) ─────────────────
// hostSpending declined to price meals eaten out ("a band nobody researched").
// The restaurant band has since been researched (tripFood.RESTAURANT_DINNER), and
// Budget was never told. It now reads tripMealsPlanned, the trip panel's own
// figure, as ONE estimate, "Meals out (planned)": expected rises by the midpoint
// of the band, spent stays 0, and it is marked an estimate. Each-pays adds $0.
import { hostSpending, MEALS_OUT_LABEL } from '../hostSpending';
import { budgetOverPanel } from '../budgetOverPanel';
import { tripMealsPlanned, mealsOutPayerLine } from '../tripFood';

const LINE = MEALS_OUT_LABEL;
const HOTEL = (extra = {}) => ({
  id: 'ht', name: 'Mom’s 80th Birthday', honoree: 'Mom', type: 'Birthday',
  date: '2027-06-14', endDate: '2027-06-17', venueCity: 'Santa Fe', venueState: 'NM',
  guestMode: 'count', guestCount: 12, guestEstimate: 12, isDestination: true, guestsStayOvernight: true,
  travelMode: 'fly', timeOfDay: 'evening', stayType: 'hotel', totalBudget: 2000, budget: [],
  celebration: { place: 'adobe courtyard' },
  ...extra,
});
const withPayer = (payer, extra) => HOTEL({ tripMeals: { plan: 'dinners', payer }, ...extra });
const line = (s) => s.categories.find((c) => c.label === LINE);
const midOf = (p) => Math.round((p.low + p.high) / 2);

describe('host pays for dinners out', () => {
  test('Budget carries one estimate line at the midpoint; spent stays 0', () => {
    const none = hostSpending(HOTEL(), 1);
    const ev = withPayer('host');
    const s = hostSpending(ev, 1);
    const planned = tripMealsPlanned(ev);
    expect(planned.high).toBeGreaterThan(0);
    expect(line(s)).toMatchObject({ source: 'estimate', expected: midOf(planned), spent: 0 });
    expect(s.expected).toBe(none.expected + midOf(planned));
    expect(s.spent).toBe(none.spent);
    expect(s.committed).toBe(none.committed);
    expect(s.mealsOut).toMatchObject({ basis: 'restaurant', estimate: midOf(planned) });
  });
  test('it counts as an estimate, so the over-budget panel prints "planned"', () => {
    const ev = withPayer('host', { totalBudget: 300 });
    const s = hostSpending(ev, 1);
    expect(s.expectedEstimated).toBeGreaterThanOrEqual(midOf(tripMealsPlanned(ev)));
    const panel = budgetOverPanel({ planned: 300, spend: s });
    expect(panel).not.toBe(null);
    expect(panel.sentence).toMatch(/\(planned\)/);
    expect(panel.parts.find((p) => p.label === LINE)).toMatchObject({ mark: 'planned' });
  });
});

describe('each pays, or no pick', () => {
  test('each pays: expected is exactly what it was with no meal plan', () => {
    const base = hostSpending(HOTEL(), 1);
    const s = hostSpending(withPayer('each'), 1);
    expect(line(s)).toBeUndefined();
    expect(s.expected).toBe(base.expected);
  });
  test('an app-typical headcount puts no meal dollars in Budget', () => {
    const ev = withPayer('host', { guestCount: undefined, guestEstimate: 40, guestCountSource: 'playbook-typical' });
    const s = hostSpending(ev, 1);
    expect(line(s)).toBeUndefined();
    expect(s.mealsOut.basis).toBe('needsGuestCount');
  });
  test('a destination that is not a trip adds nothing', () => {
    const s = hostSpending({ id: 'p', type: 'Dinner Party', date: '2026-08-01', guestCount: 12, guestMode: 'count', totalBudget: 1200, budget: [] }, 1);
    expect(line(s)).toBeUndefined();
    expect(s.mealsOut.basis).toBe('none');
  });
});

describe('double counting: the existing allocation rule still owns expected', () => {
  test('a typed "Food" row (catering) replaces the Catering estimate and leaves the meals line alone', () => {
    const ev = withPayer('host', { budget: [{ id: 'b1', category: 'Food', budgeted: 900, actual: 0 }] });
    const s = hostSpending(ev, 1);
    expect(line(s).expected).toBe(midOf(tripMealsPlanned(ev)));
    expect(s.categories.find((c) => /food/i.test(c.label) && c.source === 'budget').expected).toBe(900);
  });
  test('a typed "Meals" row is her own category and sits beside the line (she sees both, labeled)', () => {
    const ev = withPayer('host', { budget: [{ id: 'b2', category: 'Meals', budgeted: 500, actual: 0 }] });
    const s = hostSpending(ev, 1);
    expect(s.categories.find((c) => c.label === 'Meals').expected).toBe(500);
    expect(line(s).expected).toBe(midOf(tripMealsPlanned(ev)));
  });
});

// D5 — a meal with no price source is NAMED in Budget ("N meals not priced"), never silently $0.
import fs from 'fs';
import path from 'path';
import { mealsNotPricedLine } from '../hostSpending';

describe('meals with no price are counted, not hidden (D5)', () => {
  test('a lunch out the host covers and the cooked-in meals are counted', () => {
    const ev = HOTEL({ stayType: 'rental', tripMeals: { plan: 'dinners', payer: 'host', meals: { '2027-06-16:lunch': 'out' } } });
    const p = tripMealsPlanned(ev);
    expect(p.unpricedMeals).toBeGreaterThan(1);
    expect(hostSpending(ev, 1).mealsUnpriced).toBe(p.unpricedMeals);
  });
  test('nothing planned, or not a trip: nothing to name', () => {
    expect(hostSpending(HOTEL(), 1).mealsUnpriced).toBe(0);
    expect(hostSpending({ id: 'p', type: 'Dinner Party', date: '2026-08-01', guestCount: 12, guestMode: 'count', totalBudget: 1200, budget: [] }, 1).mealsUnpriced).toBe(0);
  });
  test('the words', () => {
    expect(mealsNotPricedLine(1)).toBe('1 meal not priced');
    expect(mealsNotPricedLine(3)).toBe('3 meals not priced');
    expect(mealsNotPricedLine(0)).toBe(null);
  });
  test('every surface that says "Food is not in this total" also says this, from the one reader', () => {
    const ROOT = path.resolve(__dirname, '../../..');
    const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
    expect((read('hostv2/src/AfterPage.jsx').match(/mealsNotPricedLine/g) || []).length).toBeGreaterThanOrEqual(2);
    expect(read('hostv2/src/HostShellV2.jsx')).toMatch(/mealsNotPricedLine\(spend\.mealsUnpriced\)/);
  });
});

// D6 — no pick means nobody is known to pay: $0 to Budget until answered, and the rows ask.
describe('who pays is asked, never assumed (D6)', () => {
  test('a shared pool does not make the host the payer', () => {
    const ev = HOTEL({ costSharing: { mode: 'pooled-dues' }, tripMeals: { plan: 'dinners' } });
    expect(line(hostSpending(ev, 1))).toBeUndefined();
    expect(hostSpending(ev, 1).mealsUnpriced).toBeGreaterThan(0);
  });
  test('the row asks the question the payer picker answers', () => {
    expect(mealsOutPayerLine(null)).toBe('Who pays for dinners out? Pick one in Your days.');
  });
});

// The review of 12/30/2026 (REVIEW-honesty): the Money headline stopped saying "left", and the same false $6,384 still
// reached the host through Ask, a quote, the sixth price, "still to pay", After and the trim bar. Its weddings, exactly.
import { hostSpending } from '../hostSpending';
import { moneyFigures, moneyPartsLine, moneyBar, expectedLabel } from '../moneyFigures';
import * as figures from '../moneyFigures';
import { budgetHeroCopy, planHeadroomLine, afterSpendVerdict, expectedHeadroom, budgetAskCopy } from '../budgetCopy';
import { answerPlanQuestion } from '../askPlan';
import { budgetChoices } from '../budgetChoices';
import { trimGap } from '../shoppingTrim';
import { budgetOverPanel } from '../budgetOverPanel';
import { buildBudgetRecoveryPlan } from '../budgetRecovery';
import { buildVendorPlan } from '../vendorPlan';
import { vendorsPathState } from '../partPaths';
import { getVendorNextAction } from '../vendorIntelligence';
import * as intel from '../vendorIntelligence';

const wedding = (more = {}) => ({ id: 'w', type: 'Wedding', date: '2027-06-12', guestCount: 120, venue: 'Willow Barn', location: 'Richmond, VA', totalBudget: 30000, vendors: [], ...more });
const money = (s) => ({ planned: s.total, expected: s.expected, expectedEstimated: s.expectedEstimated, committed: s.committed, spent: s.spent, booked: s.booked, notBooked: s.notBooked, leftOut: s.leftOut, listOnly: s.listOnly });
const roles = () => buildVendorPlan(wedding()).categories;
const vendor = (r, i, more) => ({ id: 'v' + i, name: 'N' + i, category: r.category, ...more });
const ASKS = ['what’s left in my budget?', 'am I over budget?', 'will $30,000 cover it?'];
const ask = (q, ev) => answerPlanQuestion(q, { event: ev, money: money(hostSpending(ev)) }).answer;

// Every claim that only a whole total can carry.
const WHOLE = /\b(left in|left of|left after|under your|not over|right at your|to spare|still to pay|Expected total)\b|\$[\d,]+ (left|under)\b|covers what your plan|\bexpected:/i;
const everySentence = (ev) => {
  const s = hostSpending(ev); const m = money(s); const mf = moneyFigures(m); const hero = budgetHeroCopy(ev);
  const trim = trimGap(m) || {};
  return [
    ...ASKS.map((q) => ask(q, ev)), hero.title, hero.line, planHeadroomLine(m, false), afterSpendVerdict(m).line,
    moneyPartsLine(mf), moneyBar(mf).key, trim.head, trim.sub,
  ].filter(Boolean).join(' | ');
};

const SHAPES = {
  'no booking priced': () => wedding(),
  'all 13 only quoted at $4,000': () => wedding({ vendors: roles().map((r, i) => vendor(r, i, { cost: 4000, status: 'Contacted' })) }),
  'only the required bookings priced': () => wedding({ vendors: roles().filter((r) => r.required).map((r, i) => vendor(r, i, { cost: 1000, status: 'Booked' })) }),
};

describe.each(Object.entries(SHAPES))('%s', (_name, make) => {
  test('nothing says what is left, under or covered', () => {
    expect(expectedHeadroom(money(hostSpending(make())))).toBeNull();
    expect(everySentence(make())).not.toMatch(WHOLE);
  });
});

test('a quote is not in the total, so its booking stays listed', () => {
  expect(hostSpending(SHAPES['all 13 only quoted at $4,000']()).leftOut).toEqual(roles().map((r) => r.category));
});

test('pricing the required bookings leaves every other Hiring role listed', () => {
  expect(hostSpending(SHAPES['only the required bookings priced']()).leftOut).toEqual(roles().filter((r) => !r.required).map((r) => r.category));
});

test('a price she typed on a budget line is in the total, so that role comes off', () => {
  const venue = roles()[0].category;
  const s = hostSpending(wedding({ budget: [{ id: 'b', category: venue, budgeted: 5000, actual: 0 }] }));
  expect(s.leftOut).toEqual(roles().slice(1).map((r) => r.category));
});

test('a second booking with no price is still named when its role is priced', () => {
  const all = roles().map((r, i) => vendor(r, i, { cost: 100, status: 'Booked' }));
  const s = hostSpending(wedding({ totalBudget: 90000, vendors: [...all, { id: 'x', name: 'Second Shooter', category: roles()[2].category, status: 'Booked' }] }));
  expect(s.leftOut).toEqual(['Second Shooter']);
});

test('the three questions answer in the approved words', () => {
  const s = hostSpending(wedding()); const n = s.leftOut.length; const x = '$' + Math.round(s.expected).toLocaleString('en-US');
  expect(ask(ASKS[0], wedding())).toBe(`I can’t say yet. ${n} bookings have no price: ${s.leftOut.join(', ')}.`);
  expect(ask(ASKS[1], wedding())).toBe(`I can’t say yet. Food, drinks, rentals and supplies come to about ${x} of your $30,000. ${n} bookings have no price.`);
  expect(ask(ASKS[2], wedding())).toBe(`It covers the ${x} priced so far. ${n} bookings have no price yet, so I can’t say it covers everything.`);
});

describe('no guest count, so nothing is priced (owner 12/25/2026)', () => {
  const ev = () => wedding({ guestCount: undefined });
  test('an empty total is not named for food and rentals', () => {
    const s = hostSpending(ev());
    expect(s.expected).toBe(0);
    expect(s.listOnly).toBe(false);
    expect(everySentence(ev())).not.toMatch(/food, drinks|\$0 of your/i);
    expect(budgetHeroCopy(wedding({ guestCount: undefined, totalBudget: undefined })).line).not.toMatch(/\$0/);
    expect(planHeadroomLine(money(s), false)).toBe(`${s.leftOut.length} bookings not priced yet. Nothing is priced yet.`);
  });
});

test('the sheet’s sentence names what the total holds, with no "still to pay"', () => {
  const mf = moneyFigures(money(hostSpending(wedding())));
  expect(moneyPartsLine(mf)).toMatch(/^\$[\d,]+ for food, drinks, rentals and supplies: \$[\d,]+ still estimated\.$/);
});

test('the words under Expected costs, the well and the over note follow the same rule', () => {
  const out = moneyFigures(money(hostSpending(wedding()))); const whole = { planned: 10, expected: 5 };
  expect(figures.costsSubline(out)).toBe('Our estimates for food, drinks, rentals and supplies. Bookings are listed below.');
  expect(figures.costsSubline({ ...out, listOnly: false })).toBe('What you’ve priced, plus our estimates. Bookings with no price are listed below.');
  expect(figures.costsSubline(moneyFigures(whole))).toBe('What’s booked, plus estimates for the rest.');
  expect(figures.wellFillsText(out, '$5')).toBe('Filled so far: food, drinks, rentals and supplies, $5');
  expect(figures.wellFillsText({ ...out, listOnly: false }, '$5')).toBe('Filled so far: $5 priced');
  expect(figures.shareOfText({ ...out, listOnly: false })).toBe('of what’s priced so far');
  expect(figures.overBasis(out)).toBe(`Based on food, drinks, rentals and supplies. ${out.notPriced} bookings are not priced yet.`);
  expect(figures.listedRolesNote(hostSpending(wedding()).leftOut)).toBe('Food and rentals above are our estimates until you add a caterer’s or rental company’s price.');
  expect(figures.listedRolesNote(['Photographer'])).toBe('');
  expect(expectedLabel(out, 'Expected total')).toBe('Food, drinks, rentals and supplies');
});

test('no budget: the line ends by asking for one to compare', () => {
  expect(budgetHeroCopy(wedding({ totalBudget: undefined })).line).toMatch(/\. Set a budget to compare\.$/);
});

test('after the day, in the approved words', () => {
  expect(afterSpendVerdict({ planned: 30000, expected: 23616, leftOut: ['A', 'B'] }).line).toBe('2 bookings have no price here, so this is not the whole cost.');
  expect(afterSpendVerdict({ planned: 30000, expected: 23616, leftOut: ['A'] }).line).toBe('1 booking has no price here, so this is not the whole cost.');
});

test('a list trimmed back inside budget keeps its bar', () => {
  const s = hostSpending(wedding());
  expect(trimGap(money(s))).toMatchObject({ state: 'inside', head: 'Your list is inside your budget', sub: `${s.leftOut.length} bookings not priced yet` });
  expect(trimGap(money(hostSpending(wedding({ totalBudget: 1000 })))).state).toBe('over');
});

test('over budget still says over, and says the bookings are out', () => {
  const s = hostSpending(wedding({ totalBudget: 1000 }));
  const out = `${s.leftOut.length} bookings are not priced yet.`;
  const panel = budgetOverPanel({ planned: 1000, spend: s });
  expect(panel.sentence).toContain(out);
  expect(panel.plain).toContain(out);
  expect(buildBudgetRecoveryPlan(wedding({ totalBudget: 1000 })).headline).toMatch(new RegExp('over your budget\\. ' + out.replace('.', '\\.') + '$'));
});

test('a budget proposal does not say it covers the plan while bookings are out', () => {
  const a = budgetAskCopy({ expected: 23616, typical: 13000, guests: 120, type: 'Wedding', notPriced: 13 });
  expect(a.tag).not.toMatch(/covers your plan/);
  expect(a.grounding).toContain('13 bookings not priced yet');
});

test('the budget choices say they cover what is priced, never the plan', () => {
  const c = budgetChoices(wedding({ totalBudget: undefined }));
  expect(c).toBeTruthy();
  expect(JSON.stringify([c.choices, c.ask])).not.toMatch(/covers your plan|your plan’s \$/i);
});

// Money listed Videographer and sent her to Hiring, where a booked photographer filled the row and no key would take the
// price (review round 2, 12/30/2026). One role match, so what Money lists is what Hiring holds open.
test('a booked photographer leaves Videographer open on Hiring, as Money lists it', () => {
  const ev = wedding({ vendors: [{ id: 'p', name: 'Example Photo', category: 'Photographer', status: 'Booked', cost: 2500 }] });
  const listed = hostSpending(ev).leftOut;
  expect(listed).toContain('Videographer');
  const open = vendorsPathState(ev).roleCover.rows.filter((r) => !r.hired && !r.diy).map((r) => r.category);
  expect(open).toEqual(listed);
  expect(buildVendorPlan(ev).categories.find((c) => c.category === 'Videographer').vendorId).toBeFalsy();
});

test('with nothing priced, "will it cover it" does not say it covers $0', () => {
  const ev = wedding({ guestCount: undefined });
  expect(ask('will $30,000 cover it?', ev)).toBe('I can’t say yet. Nothing is priced yet.');
  const said = answerPlanQuestion('will $30,000 cover it?', { event: ev, money: money(hostSpending(ev)) });
  expect(said.basis.join(' ')).not.toMatch(/\$0\b/);
});

describe('a contract attached and not signed (review finding 5)', () => {
  const event = { id: 'e', type: 'Wedding', date: '2027-06-12' };
  test.each(['Booked', 'Confirmed'])('%s: the next step is the signature', (status) => {
    const v = { id: 'v', name: 'DJ Ray', category: 'DJ', cost: 2000, status, contractFileName: 'ray.pdf' };
    expect(getVendorNextAction(v, event)).toEqual({ title: 'Get DJ Ray’s contract signed.', consequence: 'The contract is attached but not marked signed.', ctaCopy: 'Mark contract signed', sourceCategory: 'documents' });
    const row = intel.getVendorPlanningState(v, event).find((r) => r.key === 'contract');
    expect(row.value).toBe('Attached, not marked signed');
  });
  test('with nothing on file, one wording', () => {
    const v = { id: 'v', name: 'DJ Ray', category: 'DJ', cost: 2000, status: 'Booked' };
    expect(intel.getVendorChallengeSummary(v, event).documents.note).toBe('No contract on file.');
  });
});

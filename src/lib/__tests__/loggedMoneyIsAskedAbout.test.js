// ─── LOGGED MONEY IS ASKED ABOUT (owner approved 12/31/2026) ────────────────
// She logged money in a category and a vendor there is booked at a price. The
// app cannot know whether her money is part of that price or on top of it, so
// it asks once. Until she answers, the total is what it was before.
import * as pb from '../playbooks/index';
import { hostSpending } from '../hostSpending';
import { moneyCategories, moneyPartQuestion, moneyPartPatch, MONEY_PART_ANSWERS, bookedPriceLabel,
  vendorPaid, vendorBalance, vendorOutstanding, vendorAsPaid, ESTIMATE_PART_NAMES } from '../vendorMoney';
import { cohostRefusal, seesMoneyAsk } from '../cohostRoles';
import { calendarItems } from '../planCalendar';
import { draftVendorPaymentReminder } from '../doItForMe';
import { getVendorChallengeSummary, getVendorPlanningState, getVendorNextAction, getVendorCloseoutState } from '../vendorIntelligence';
import { isVendorSettled } from '../workstreams';
import { isBalanceDueAction } from '../heroEditor';
import { raiseAll } from '../surfaceRegistry';
import { computeDayAlerts } from '../dayAlerts';
import { duplicateEvent } from '../duplicateEvent';
import { PLAYBOOK_KEYS, getVendorPlaybook } from '../vendorAccountability/playbooks';
import { deriveVendorPromiseConflicts } from '../vendorAccountability/conflicts';

jest.setTimeout(300000);

const row = (more) => ({ id: 'r1', category: 'Food', budgeted: 0, actual: 150, ...more });
const caterer = (more) => ({ id: 'v1', name: 'Sam', category: 'Catering', status: 'Booked', cost: 400, ...more });
const plan = (more) => ({ budget: [row()], vendors: [caterer()], ...more });
const only = (event) => moneyCategories(event)[0];
const figures = (c) => [c.expected, c.committed, c.spent];

test('the question and its two answers, in the approved words', () => {
  expect(moneyPartQuestion(only(plan()).ask)).toBe("Is your $150 part of the caterer's $400?");
  expect(MONEY_PART_ANSWERS).toEqual([['part', "Yes, it's part of it"], ['extra', "No, it's extra"]]);
});

test('until she answers, the total is the one before the question', () => {
  expect(figures(only(plan()))).toEqual([400, 400, 0]);
  expect(figures(only(plan({ vendors: [caterer({ balancePaid: true })] })))).toEqual([400, 400, 400]);
});

test('yes: the total is the vendor price; no: both add', () => {
  [[{}, 'part', [400, 400, 150]], [{}, 'extra', [550, 550, 150]],
    [{ balancePaid: true }, 'part', [400, 400, 400]], [{ balancePaid: true }, 'extra', [550, 550, 550]],
    [{ depositPaid: true, depositAmt: 100 }, 'part', [400, 400, 150]], [{ depositPaid: true, depositAmt: 100 }, 'extra', [550, 550, 250]],
  ].forEach(([vendor, answer, want]) => {
    const event = plan({ vendors: [caterer(vendor)] });
    const after = only({ ...event, ...moneyPartPatch(event, 'v1', answer) });
    expect([vendor, answer, figures(after)]).toEqual([vendor, answer, want]);
    expect(after.discrepancy).toBeNull();
  });
});

test('the answer overwrites no amount, and can be changed or taken back', () => {
  const event = plan();
  const patch = moneyPartPatch(event, 'v1', 'extra');
  expect(Object.keys(patch)).toEqual(['vendors']);
  expect(patch.vendors).toEqual([{ ...event.vendors[0], loggedPart: 'extra', loggedRows: ['r1'] }]);
  const changed = { ...event, ...moneyPartPatch({ ...event, ...patch }, 'v1', 'part') };
  expect(only(changed).ask.answer).toBe('part');
  expect(changed.budget).toBe(event.budget);
  // Undo puts the earlier vendors back (patchEvent keeps the keys it replaced).
  expect(only({ ...changed, vendors: event.vendors }).ask.answer).toBeNull();
});

test('a copy of the event does not carry the answer', () => {
  const copy = duplicateEvent({ id: 'e', type: 'Birthday', name: 'B', date: '2027-01-01', ...plan({ vendors: [caterer({ loggedPart: 'extra' })] }) }, { id: 'copy' });
  expect((copy.vendors || []).map((v) => v.loggedPart)).toEqual([undefined]);
});

test('no question where the approved words do not fit', () => {
  const none = {
    'nothing logged': plan({ budget: [row({ actual: 0, budgeted: 500 })] }),
    'no vendor': plan({ vendors: [] }),
    'no price': plan({ vendors: [caterer({ cost: 0 })] }),
    'still shopping': plan({ vendors: [caterer({ status: 'Quoted' })] }),
    'two priced vendors': plan({ vendors: [caterer(), caterer({ id: 'v2', name: 'Lee' })] }),
    'logged more than the price': plan({ budget: [row({ actual: 401 })] }),
  };
  Object.entries(none).forEach(([why, event]) => {
    expect([why, moneyCategories(event).filter((c) => c.ask)]).toEqual([why, []]);
  });
  const ticked = moneyCategories({ vendors: [caterer()], budget: [] }, [{ label: 'Catering', expected: 300, spent: 80 }]);
  expect(ticked[0].ask).toBeUndefined();
});

test('ticked groceries still count the way they did, whatever she answers', () => {
  const estimates = [{ label: 'Catering', expected: 300, spent: 500 }];
  ['part', 'extra'].forEach((answer) => {
    expect(moneyCategories(plan({ vendors: [caterer({ loggedPart: answer })] }), estimates)[0].spent).toBe(500);
  });
});

test('once she answers, the records are not reported as differing', () => {
  const event = plan({ id: 'e', vendors: [caterer({ balancePaid: true })] });
  ['part', 'extra'].forEach((answer) => {
    const after = { ...event, ...moneyPartPatch(event, 'v1', answer) };
    expect(deriveVendorPromiseConflicts(after).filter((c) => c.kind === 'payment_vs_budget')).toEqual([]);
  });
});

test('every money category is asked about, on every playbook and vendor kind', () => {
  const kinds = PLAYBOOK_KEYS.map((k) => (k === 'other' ? 'Keepsakes' : getVendorPlaybook(k).label || k));
  const misses = [];
  pb.ALL_PLAYBOOKS.forEach(({ type }) => {
    const base = { id: 'e', type, name: type, guestCount: 40, guestCountSource: 'host', guestMode: 'count',
      date: '2027-06-12', foodChoices: {}, guests: [], tasks: [], venueCity: 'Denver', venueState: 'CO' };
    const parts = hostSpending({ ...base, budget: [], vendors: [] }).categories.map((c) => c.label);
    [...new Set([...parts, ...kinds])].forEach((label) => {
      const event = { ...base, budget: [row({ category: label })], vendors: [caterer({ category: label })] };
      const today = hostSpending(event);
      const asked = today.categories.filter((c) => c.ask);
      if (asked.length !== 1) { misses.push(`${type} / ${label}: ${asked.length}`); return; }
      const run = (answer) => hostSpending({ ...event, ...moneyPartPatch(event, 'v1', answer) });
      const [yes, no] = [run('part'), run('extra')];
      if (yes.expected !== today.expected || no.expected !== today.expected + 150 || no.spent !== yes.spent) {
        misses.push(`${type} / ${label}: ${today.expected} ${yes.expected} ${no.expected}`);
      }
    });
  });
  expect(misses).toEqual([]);
});

// ── AFTER "YES" THE LOGGED MONEY IS PAID (owner, 12/31/2026) ────────────────
const due = (vendorMore, more) => ({ id: 'e', type: 'Birthday', name: 'Jordan', date: '2099-06-12', ...plan({ vendors: [caterer({ payDueDate: '2099-06-01', ...vendorMore })], ...more }) });
const answered = (event, answer) => ({ ...event, ...moneyPartPatch(event, 'v1', answer) });
const dated = (e, id) => calendarItems(e, new Date('2099-05-01T12:00:00')).items.filter((i) => i.id === id).map((i) => i.detail);
const balanceItem = (e) => dated(e, 'balance-v1');

test('yes: the vendor is owed the price less the logged money, everywhere it shows', () => {
  const yes = answered(due(), 'part');
  const v = yes.vendors[0];
  expect([vendorPaid(v, yes), vendorBalance(v, yes), vendorOutstanding(yes), hostSpending(yes).vendorOwed]).toEqual([150, 250, 250, 250]);
  expect(balanceItem(yes)).toEqual(['$250']);
  expect(draftVendorPaymentReminder(yes, v).body).toContain('remaining balance of $250');
  expect(getVendorChallengeSummary({ ...v, payDueDate: '' }, yes).financial.note).toContain('$250');
  // The saved record holds no paid amount of ours.
  expect(Object.keys(v).sort()).toEqual([...Object.keys(due().vendors[0]), 'loggedPart', 'loggedRows'].sort());
  expect(yes.budget).toEqual(due().budget);
});

test('unanswered, no, and undone all leave the vendor owed the full price', () => {
  [due(), answered(due(), 'extra'), { ...answered(due(), 'part'), vendors: due().vendors }].forEach((e) => {
    expect([vendorOutstanding(e), balanceItem(e)]).toEqual([400, ['$400']]);
    expect(vendorAsPaid(e.vendors[0], e)).toBe(e.vendors[0]);
  });
});

test('logged money equal to the price pays the vendor off', () => {
  const e = answered(due({ payDueDate: '2020-01-01' }, { budget: [row({ actual: 400 })] }), 'part');
  const v = e.vendors[0];
  expect([vendorOutstanding(e), balanceItem(e)]).toEqual([0, []]);
  expect(isBalanceDueAction({ route: { vendorSection: 'payment', vendorId: 'v1' } }, e)).toBe(false);
  expect(raiseAll(e).filter((r) => r.askKind === 'vendor-pay')).toEqual([]);
  expect(computeDayAlerts({ ...e, vendors: [{ ...v, payDueDate: new Date().toISOString().slice(0, 10) }] }).filter((a) => a.id === 'pay-v1')).toEqual([]);
  expect(getVendorPlanningState(v, e).find((s) => s.key === 'balance').value).toBe('Paid');
  expect(getVendorCloseoutState(v, e).find((s) => s.key === 'finalPayment').value).toBe('Paid');
  expect(getVendorNextAction(v, e).ctaCopy).not.toBe('Record payment');
});

test('logged money covers a deposit, or leaves the rest of it owed', () => {
  const covered = answered(due({ depositAmt: 100, depositDueDate: '2099-05-20' }), 'part');
  expect(isVendorSettled(vendorAsPaid(covered.vendors[0], covered))).toBe(isVendorSettled({ ...covered.vendors[0], depositPaid: true }));
  expect(dated(covered, 'deposit-v1')).toEqual([]);
  expect(balanceItem(covered)).toEqual(['$250']);
  const short = answered(due({ depositAmt: 200, depositDueDate: '2099-05-20' }), 'part');
  expect(dated(short, 'deposit-v1')).toEqual(['$50']);
  expect([balanceItem(short), vendorOutstanding(short)]).toEqual([['$200'], 250]);
  expect(draftVendorPaymentReminder(short, short.vendors[0]).body).toContain('deposit of $50');
});

test('the old "show paid" offer is hidden while the question is open', () => {
  const offers = (e) => deriveVendorPromiseConflicts(e).filter((c) => c.kind === 'payment_vs_budget');
  expect(offers(due({ balancePaid: true }))).toEqual([]);
  expect(offers(due({ balancePaid: true }, { budget: [row({ actual: 401 })] }))).toHaveLength(1);
});

test('after no, the price label names the logged money too', () => {
  expect(bookedPriceLabel(only(answered(due(), 'extra')))).toBe('Booked price + your $150');
  [due(), answered(due(), 'part')].forEach((e) => expect(bookedPriceLabel(only(e))).toBe('Booked price'));
});

test('paid and owed follow the answer on every playbook and vendor kind', () => {
  const kinds = PLAYBOOK_KEYS.map((k) => (k === 'other' ? 'Keepsakes' : getVendorPlaybook(k).label || k));
  const misses = [];
  pb.ALL_PLAYBOOKS.forEach(({ type }) => {
    kinds.forEach((category) => {
      const event = due({ category }, { type, budget: [row({ category })] });
      const got = ['part', 'extra'].map((a) => vendorOutstanding(answered(event, a)));
      if (got[0] !== 250 || got[1] !== 400) misses.push(`${type} / ${category}: ${got}`);
    });
  });
  expect(misses).toEqual([]);
});

// ── REVIEW-money-ask.md, 12/31/2026 ─────────────────────────────────────────
const second = (event, more) => ({ ...event, vendors: [...event.vendors, caterer({ id: 'v2', name: 'Lee', cost: 300, ...more })] });
const kindsOf = () => PLAYBOOK_KEYS.map((k) => (k === 'other' ? 'Keepsakes' : getVendorPlaybook(k).label || k));

test('a saved answer survives a second vendor being booked, on every playbook and kind', () => {
  const misses = [];
  pb.ALL_PLAYBOOKS.forEach(({ type }) => [...kindsOf(), 'Food'].forEach((label) => {
    const vendorKind = label === 'Food' ? 'Food truck' : label;
    ['part', 'extra'].forEach((answer) => {
      const one = answered(due({ category: label }, { type, budget: [row({ category: label })] }), answer);
      const two = second(one, { category: vendorKind });
      const [a, b] = [hostSpending(one), hostSpending(two)];
      const got = [b.spent - a.spent, vendorBalance(two.vendors[0], two) - vendorBalance(one.vendors[0], one), b.expected - a.expected];
      if (got[0] !== 0 || got[1] !== 0 || got[2] !== 300) misses.push(`${type} / ${label} / ${answer}: ${got}`);
    });
  }));
  expect(misses).toEqual([]);
});

test('the second vendor’s own payments still add to what she spent', () => {
  const two = second(answered(plan(), 'part'), { depositPaid: true, depositAmt: 100 });
  expect(figures(only(two))).toEqual([700, 700, 250]);
});

test('two priced vendors are still not asked a new question', () => {
  expect(moneyCategories(second(plan(), {})).filter((c) => c.ask)).toEqual([]);
});

test('a "Drinks" payment and a booked bartender are asked about, on every playbook', () => {
  const bars = ['Bartender', 'Bar', 'Mobile bar', 'Bar / Beverage', 'bar_beverage'];
  const misses = [];
  pb.ALL_PLAYBOOKS.forEach(({ type }) => bars.forEach((category) => {
    const event = due({ category }, { type, budget: [row({ category: ESTIMATE_PART_NAMES['Bar / Beverage'] })] });
    const bare = hostSpending({ ...event, budget: [] });
    const today = hostSpending(event);
    const asked = today.categories.filter((c) => c.ask);
    if (asked.length !== 1 || moneyPartQuestion(asked[0].ask) !== `Is your $150 part of the ${asked[0].ask.role}'s $400?`) {
      misses.push(`${type} / ${category}: asked ${asked.length}`); return;
    }
    const [part, extra] = ['part', 'extra'].map((a) => hostSpending(answered(event, a)));
    const got = [today.expected - bare.expected, part.expected - bare.expected, extra.expected - bare.expected,
      part.spent, extra.spent, vendorOutstanding(answered(event, 'part'))];
    if (String(got) !== String([150, 0, 150, 150, 150, 250])) misses.push(`${type} / ${category}: ${got}`);
    if (part.categories.some((c) => c.label === 'bar_beverage')) misses.push(`${type} / ${category}: raw key shown`);
  }));
  expect(misses).toEqual([]);
});

test('a co-host without money rights cannot answer, and is not asked', () => {
  const event = due();
  const answer = { ...event, ...moneyPartPatch(event, 'v1', 'part') };
  expect(cohostRefusal(event, answer, { money: false }).key).toBe('money');
  expect(cohostRefusal(event, answer, { money: true })).toBeNull();
  expect([null, { money: true }, { money: false }].map(seesMoneyAsk)).toEqual([true, true, false]);
});

// An answer covers only the entries its question named (re-check, 12/31/2026).
test('yes never takes in an entry the question did not name, on every playbook', () => {
  const pairs = [['Catering', 'Food', 'Catering'], ['Bar / Beverage', 'Drinks', 'Bartender']];
  const misses = [];
  pb.ALL_PLAYBOOKS.forEach(({ type }) => pairs.forEach(([own, word, kind]) => {
    const lines = [row({ category: own, actual: 50 }), row({ id: 'r2', category: word })];
    const at = (cost, budget) => due({ category: kind, cost }, { type, budget });
    const see = (e) => [hostSpending(e).expected, hostSpending(e).categories.filter((c) => c.ask).map((c) => c.ask.logged)];
    const check = (why, got, want) => { if (String(got) !== String(want)) misses.push(`${type} / ${own} / ${why}: ${got} want ${want}`); };

    // Too much together for the price: only the $50 is named, so only it moves.
    const small = at(180, lines);
    check('before', see(small)[1], [50]);
    check('yes', see(answered(small, 'part')), [see(small)[0], 50]);
    check('yes then no', see(answered(answered(small, 'part'), 'extra')), [see(small)[0] + 50, 50]);
    // Both fit: the question names $200, and Yes covers both.
    const big = at(400, lines);
    check('joint', see(big)[1], [200]);
    check('joint yes', see(answered(big, 'part')), [see(big)[0] - 150, 200]);
    // A line logged after the answer was never named.
    const first = answered(at(400, [lines[0]]), 'part');
    const later = { ...first, budget: lines };
    check('later line', see(later), [see(first)[0] + see(at(400, lines))[0] - see(at(400, [lines[0]]))[0], 50]);
  }));
  expect(misses).toEqual([]);
});

// ─── LOGGED MONEY IS ASKED ABOUT (owner approved 12/31/2026) ────────────────
// She logged money in a category and a vendor there is booked at a price. The
// app cannot know whether her money is part of that price or on top of it, so
// it asks once. Until she answers, the total is what it was before.
import * as pb from '../playbooks/index';
import { hostSpending } from '../hostSpending';
import { moneyCategories, moneyPartQuestion, moneyPartPatch, MONEY_PART_ANSWERS } from '../vendorMoney';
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
  expect(patch.vendors).toEqual([{ ...event.vendors[0], loggedPart: 'extra' }]);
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

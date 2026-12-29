// Faults found on preview 749311c5f (12/29/2026). Each one was a fact said two ways; each test holds its one reader.
import fs from 'fs';
import path from 'path';
import { ALL_PLAYBOOKS, playbookFoodPlan, playbookDecisionBoard, playbookDecisionOptions, isDietaryChoice } from '../playbooks';
import { buildVendorPlan } from '../vendorPlan';
import { vendorsPathState, foodPathState } from '../partPaths';
import { deriveEventPhaseProgress } from '../phaseProgress';
import { boardDecisionND, foodDecisionND, FOOD_SOURCING_ASK } from '../decisionND';
import { plannedFor } from '../guestCountFor';
import { parseClock, clock12 } from '../clock';
import { shiftIso } from '../sampleDateRebase';
import { _selectEventNextActionInner, eventPlan } from '../../CommandCenter';
import { SAMPLE_EVENTS_EXTRA } from '../../data/sampleEventsExtra';
import { SAMPLE_EVENTS_DMV } from '../../data/sampleEventsDMV';

const NOW = new Date();
const dayIn = (n) => { const d = new Date(NOW); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const near = (type, extra = {}) => ({ id: 'pw', name: 'Near', type, date: dayIn(12), guestCount: 20, guestCountSource: 'host', guestMode: 'count',
  venueKind: 'home', venue: 'Home', guests: [], vendors: [], budget: [], timeline: [], ...extra });
const root = path.join(__dirname, '../../..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');

test('a vendor role’s do-it-yourself words are words or nothing, never true or false', () => {
  const bad = ALL_PLAYBOOKS.flatMap((pb) => (buildVendorPlan(near(pb.type)).categories || [])
    .filter((c) => !(c.altToDIY === null || typeof c.altToDIY === 'string')).map((c) => pb.type + ' · ' + c.category));
  expect(bad).toEqual([]);
});

describe('what a vendor is still owed has one reader', () => {
  const ev = near('Dinner Party', { totalBudget: 1500, venueAddress: '12 Elm St, Springfield, VA 22150', venueCity: 'Springfield', venueState: 'VA', startTime: '18:00', startTimeSource: 'host', vendors: [{ id: 'v1', name: 'Maple Table', category: 'Catering', status: 'Deposit Paid',
    cost: 900, depositAmt: 300, depositPaid: true, payDueDate: dayIn(-9) }] });
  test('the overdue step says the balance, not the whole price', () => {
    expect(_selectEventNextActionInner(ev).consequence).toContain('($600)'); // the ladder's overdue step, the card in the preview picture
  });
  test('a deposit that covered the whole price leaves nothing to chase', () => {
    const paid = { ...ev, vendors: [{ ...ev.vendors[0], depositAmt: 900 }] };
    expect((eventPlan(paid).nextActions || []).filter((x) => /^Send payment/.test(x.title || ''))).toEqual([]);
  });
  test('no file works the balance out for itself', () => {
    const dirs = ['src/lib']; // the shell's own files are swept by its vitest twin, theBalanceHasOneReader
    const files = ['src/CommandCenter.jsx', ...dirs.flatMap((d) => fs.readdirSync(path.join(root, d)).filter((f) => /\.(js|jsx)$/.test(f)).map((f) => d + '/' + f))];
    // planCalendar dates the second installment (price less the deposit, paid or not), a different fact from what is owed today.
    const allowed = ['src/lib/vendorMoney.js', 'src/lib/planCalendar.js'];
    const bad = files.filter((f) => !allowed.includes(f)).flatMap((f) => read(f).split('\n')
      .filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l) && (/\bcost(\s*\|\|\s*0\))?\s*-\s*[^;{}]*(dep\b|depositAmt|balancePaid)/i.test(l) || /outstanding balance[^;]*\.cost/.test(l)))
      .map((l) => f + ': ' + l.trim().slice(0, 100)));
    expect(bad).toEqual([]);
  });
});

describe('the guest number the plan is for has one reader', () => {
  const names = (n) => Array.from({ length: n }, (_, i) => ({ id: 'g' + i, name: 'Guest ' + i }));
  test('a list longer than the typed count is the count', () => {
    expect(plannedFor({ guestCount: 24, guestMode: 'list', guests: names(45) })).toBe(45);
  });
  test('a shorter list, a headcount plan and a locked count keep the typed number', () => {
    expect(plannedFor({ guestEstimate: 24, guestMode: 'list', guests: names(3) })).toBe(24);
    expect(plannedFor({ guestCount: 24, guestMode: 'count', guests: names(45) })).toBe(24);
    expect(plannedFor({ guestCount: 24, guestCountLocked: true, guestMode: 'list', guests: names(45) })).toBe(24);
    expect(plannedFor({})).toBeNull();
  });
  test('the Guests page reads it', () => {
    expect(read('src/guestsKit/GuestsPage.jsx')).toMatch(/const planned = plannedFor\(ev\);/);
  });
});

test('a slot with no name is not a hire', () => {
  const s = vendorsPathState(near('Dinner Party', { vendors: [{ id: 'v1', name: '', category: 'Catering', status: 'Considering' }] }));
  expect(s.roleCover.roles).toBeGreaterThan(0);
  expect([s.roleCover.hired, s.roleCover.covered]).toEqual([0, 0]);
});

describe('the food calls', () => {
  const cases = ALL_PLAYBOOKS.map((pb) => [pb.type, near(pb.type)]);
  test('the menu count is one count: the food reason and the menu step say the same number', () => {
    const bad = [];
    for (const [type, ev] of cases) {
      const plan = playbookFoodPlan(ev);
      if (!plan) continue;
      const food = deriveEventPhaseProgress(ev, NOW).items.find((i) => i.id === 'food');
      const said = food && /^(\d+) menu choices? left/.exec(food.why || '');
      const menu = foodPathState(ev, plan).menuOpen.length;
      if (said && menu > 0 && Number(said[1]) !== menu) bad.push(type + ': ' + said[1] + ' vs ' + menu);
    }
    expect(bad).toEqual([]);
  });
  test('an allergy or diet call is never asked as who is making the food', () => {
    const bad = []; let seen = 0;
    for (const [type, ev] of cases) {
      const board = playbookDecisionBoard(ev) || {};
      const rows = [...(board.open || []), ...(board.locked || [])];
      for (const r of rows.filter((x) => isDietaryChoice(x) && playbookDecisionOptions(ev, x.id))) {
        seen += 1;
        const nd = foodDecisionND(ev, [], rows, [r.id]);
        if (nd.ask === FOOD_SOURCING_ASK || nd.id !== r.id) bad.push(type + ' · ' + r.id + ' → ' + nd.id);
      }
    }
    expect(seen).toBeGreaterThan(0);
    expect(bad).toEqual([]);
  });
});

describe('a sample’s dates and times', () => {
  const strings = (node, out = []) => {
    if (typeof node === 'string') out.push(node);
    else if (node && typeof node === 'object') Object.values(node).forEach((v) => strings(v, out));
    return out;
  };
  test('every value that starts with a date moves with the sample', () => {
    const stuck = strings([SAMPLE_EVENTS_EXTRA, SAMPLE_EVENTS_DMV]).filter((s) => /^\d{4}-\d{2}-\d{2}([ T]\d{2}:\d{2}.*)?$/.test(s) && shiftIso(s, 1) === s);
    expect(stuck).toEqual([]);
  });
  test('a stored date with a time reads as the time', () => {
    expect(parseClock('2026-06-27 09:00')).toBe(540);
    expect(clock12('2026-06-27 13:30')).toBe('1:30 PM');
  });
});

test('the reason under “our pick” is only said of the pick it was written for', () => {
  const bad = []; let said = 0;
  const events = [...SAMPLE_EVENTS_EXTRA, ...SAMPLE_EVENTS_DMV, ...ALL_PLAYBOOKS.map((pb) => near(pb.type))];
  for (const ev of events) {
    const board = (() => { try { return playbookDecisionBoard(ev) || {}; } catch { return {}; } })();
    for (const r of [...(board.open || []), ...(board.locked || [])]) {
      const nd = boardDecisionND(ev, r);
      if (!nd || !nd.proposed || !nd.proposed.why) continue;
      said += 1;
      if (nd.proposed.value !== playbookDecisionOptions(ev, r.id).default) bad.push((ev.id || ev.type) + ' · ' + r.id + ' → ' + nd.proposed.value);
    }
  }
  expect(said).toBeGreaterThan(0);
  expect([...new Set(bad)]).toEqual([]);
});

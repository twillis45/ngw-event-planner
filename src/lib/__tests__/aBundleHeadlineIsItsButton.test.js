// ─── A BUNDLE'S HEADLINE AND ITS BUTTON ARE ABOUT THE SAME THING ─────────────
// (Owner, live 916415ce, 11/30/2026, sample "Test — Dinner (tomorrow, vendors)"
// at 390: "This question and cta or response don't match.") The hero asked
// "Seated dinner or buffet / family-style?" with no options and no Our pick,
// over the lit button "Resolve 6 decisions".
//
// MEASURED: the decisions bundle chose its children twice, by two rules. Its
// `ask` came from the LEAD child, the most consequential one (CommandCenter,
// "AND THE AUTHORED QUESTION"): `format`. Its decision identity came from
// items[0] (decisionIdentityFor's bundle branch): `menu`, which has no options.
// So the selection had no panel, the headline fell back to the bundle's `ask`
// (format's question), and the button fell back to the bundle's own CTA.
//
// THE RULE: a bundle has ONE lead. Its ask, its decision identity and its
// panel all come from that child. When the lead's call has no options to
// answer in place, the bundle is headlined as what it is (its declared
// askKind), never as a single question the button doesn't answer.
import { eventPlan } from '../../CommandCenter';
import { decisionIdentityFor, resolveSelection } from '../selectedAction';
import { heroAskFor, ASK_KINDS } from '../heroAsk';
import { playbookDecisionBoard } from '../playbooks';
import { boardDecisionND } from '../decisionND';
import { localISO } from '../dates';

// The device's own calendar day, as the app reads it (lib/dates localISO), not
// the UTC day: under CI's TZ=Pacific/Kiritimati (UTC+14) from 10:00 UTC,
// toISOString's day is a day behind, so "tomorrow" landed on today.
const iso = (d) => { const x = new Date(); x.setDate(x.getDate() + d); return localISO(x); };
// The owner's sample (hostv2/src/eventPool.js TEST_DAY_BEFORE_VENDORS), made up.
const DINNER_T1 = {
  id: 'hero-bundle-dinner', type: 'Dinner Party', name: 'Test — Dinner (tomorrow, vendors)', date: iso(1),
  guestMode: 'count', guestCount: 24, foodChoices: {}, totalBudget: 6000,
  venue: 'The Ironwood Room', venueKind: 'venue', venueCity: 'Annapolis', venueState: 'MD', rainPlan: 'Indoors — no backup needed.',
  vendors: [
    { id: 'tdv-v1', name: 'Ironwood Room', category: 'Venue', status: 'Confirmed', cost: 2200, depositAmt: 600, depositPaid: true, balancePaid: true, contractSigned: true, arrivalTime: '3:00 PM', coiStatus: 'received', coiVerified: true, contact: 'Lauren Petty', phone: '555-0410' },
    { id: 'tdv-v2', name: 'Fired Up BBQ', category: 'Catering', status: 'Deposit Paid', cost: 4200, depositAmt: 800, depositPaid: true, balancePaid: false, payDueDate: '', contractSigned: true, arrivalTime: '4:00 PM', contact: 'Reggie', phone: '555-0199' },
    { id: 'tdv-v3', name: 'Sable & Sound', category: 'DJ', status: 'Contracted', cost: 900, depositAmt: 0, depositPaid: false, balancePaid: false, contractSigned: false, arrivalTime: '' },
  ],
};
const ev = (type, days, extra) => ({ id: 'hb-' + type, type, date: iso(days), guestMode: 'count', guestCount: 80, foodChoices: {}, totalBudget: 20000, ...extra });
const bundles = (e) => ((eventPlan(e) || {}).nextActions || []).filter((a) => a && a.kind === 'bundle');
// The shell's own resolvers (HostShellV2 heroSelection), for a board call.
const select = (e, a) => {
  const open = (playbookDecisionBoard(e) || {}).open || [];
  const row = (idn) => open.find((r) => r && String(r.id) === String(idn.decisionId)) || null;
  return resolveSelection(a, { boardRow: row, decisionND: (idn) => { const r = row(idn); return r ? boardDecisionND(e, r) : null; }, actionAsk: (x) => heroAskFor(x, e) });
};
const childAsks = (b) => (b.items || []).map((k) => k && k.ask).filter(Boolean);

describe('the owner’s sample: Dinner, tomorrow, vendors', () => {
  const b = bundles(DINNER_T1).find((x) => x.id === 'bundle:decisions');
  test('(premise) the decisions bundle is raised, and its first child is not its lead', () => {
    expect(b).toBeTruthy();
    expect(b.ask).toBeTruthy();
    expect(b.items[0].ask).not.toBe(b.ask);
  });
  test('the bundle’s decision identity is the child its headline names', () => {
    const lead = b.items.find((k) => k.ask === b.ask);
    expect(decisionIdentityFor(b)).toEqual(decisionIdentityFor(lead));
  });
  test('the hero asks that call WITH its panel: options, our pick, and the same id', () => {
    const sel = select(DINNER_T1, b);
    expect(sel.completionState).toBe('open');
    expect(sel.ask).toBe(b.ask);
    expect(sel.decision.options.length).toBeGreaterThan(1);
    expect(sel.decision.proposed).toBeTruthy();
    expect(sel.decisionId).toBe(decisionIdentityFor(b).decisionId);
  });
});

describe('every bundle, every kind: no question without its answer', () => {
  const PLANS = [DINNER_T1, ev('Wedding', 150), ev('Wedding', 30), ev('Wedding', 7), ev('Crab Feast', 6), ev('Birthday Party', 20), ev('Retirement Party', 10), ev('Graduation Party', 3)];
  test('(premise) the sweep sees bundles', () => {
    expect(PLANS.flatMap(bundles).length).toBeGreaterThan(2);
  });
  test('a bundle whose selection has no panel is not headlined by one child’s question', () => {
    const bad = [];
    for (const e of PLANS) {
      for (const b of bundles(e)) {
        const sel = select(e, b);
        if (sel.completionState === 'open') {
          if (sel.decisionId !== String(decisionIdentityFor(b).decisionId)) bad.push(e.type + ' ' + b.id + ': panel for another call');
          continue;
        }
        if (childAsks(b).includes(sel.ask)) bad.push(e.type + ' ' + b.id + ': "' + sel.ask + '" with no panel');
      }
    }
    expect(bad).toEqual([]);
  });
});

describe('a lead with nothing to answer in place', () => {
  const kid = (id, ask) => ({ id: 'decision:' + id, title: 'Resolve "' + id + '".', ask, surface: 'decisions' });
  const B = { id: 'bundle:decisions', kind: 'bundle', askKind: 'decisions', title: 'Resolve 3 decisions', ask: 'Lock the menu?',
    leadId: 'decision:menu', items: [kid('menu', 'Lock the menu?'), kid('format', 'Seated or buffet?'), kid('help', 'Who helps?')] };
  test('is headlined as what the bundle is, by its declared kind', () => {
    const sel = resolveSelection(B, { boardRow: () => ({ id: 'menu' }), decisionND: () => null, actionAsk: (x) => heroAskFor(x, {}) });
    expect(sel.completionState).toBe('none');
    expect(sel.ask).toBe(ASK_KINDS.decisions);
  });
  test('a per-vendor kind is not said over many vendors: the bundle reads its own title', () => {
    const R = { id: 'bundle:vendor-reconfirm', kind: 'bundle', askKind: 'vendor-reconfirm', title: 'Reconfirm 3 vendors for the day', ask: null,
      items: [{ id: 'rc-1', title: 'Reconfirm the DJ.', askKind: 'vendor-reconfirm' }, { id: 'rc-2', title: 'Reconfirm the caterer.' }, { id: 'rc-3', title: 'Reconfirm the tent.' }] };
    const sel = resolveSelection(R, { actionAsk: (x) => heroAskFor(x, {}) });
    expect(sel.ask).toBe('Reconfirm 3 vendors for the day.');
  });
  test('the declared lead, not items[0], is the identity', () => {
    expect(decisionIdentityFor({ ...B, leadId: 'decision:format' }).decisionId).toBe('format');
    expect(decisionIdentityFor({ ...B, leadId: undefined }).decisionId).toBe('menu');
  });
});

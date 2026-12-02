// A COMMON RISK COMES ONCE (owner, 12/2/2026: "Go with your recommendations on
// all six", audit decision 5; "Allow v2-risk-common, start PR (c)").
//
// Six problems recur across playbooks: headcount, ice and drinks, weather,
// vendor no-show, running late, cleanup. Each is now ONE shared risk with one
// wording, one tier and one page, attached by what the event involves. The
// playbook rows that said the same thing in other words are gone; a playbook
// row that is the same problem with its own detail (Juneteenth's red drink)
// carries `topic` and keeps the shared copy away. Tiers (owner, 12/2/2026):
// Worth planning now for headcount, no-show and weather; Keep an eye on it for
// ice and running late; Minor for cleanup.
const { playbookRisks, ALL_PLAYBOOKS, getPlaybook } = require('../playbooks');
const { SHARED_COMMON_RISKS } = require('../playbooks/sharedCommon');
const { riskTargetFor } = require('../stepTarget');

const ev = (type, extra = {}) => ({ id: 'cr-' + type, type, date: '2027-04-10', guestCount: 0, guestEstimate: 30, ...extra });
const items = (e) => ((playbookRisks(e) || {}).items || []);
const ids = (e) => items(e).map((r) => r.id);
const row = (e, id) => items(e).find((r) => r.id === id) || null;
const shared = (topic) => SHARED_COMMON_RISKS.find((r) => r.topic === topic).id;
const BOOKED = [{ id: 'v1', name: 'Rosa Lane Catering', category: 'Catering', status: 'Booked' }];

describe('one shared copy per problem', () => {
  test('six topics, each with its tier, a page, and a fix of two sentences at most', () => {
    const tiers = Object.fromEntries(SHARED_COMMON_RISKS.map((r) => [r.topic, r.severity]));
    expect(tiers).toEqual({ headcount: 'high', 'vendor-no-show': 'high', weather: 'high', ice: 'med', 'running-late': 'med', cleanup: 'low' });
    for (const r of SHARED_COMMON_RISKS) {
      expect(r.id).toMatch(/^r_common_/);
      expect(r.target).not.toBe('none');
      expect(riskTargetFor({ type: 'Birthday' }, { id: r.id })).not.toBeNull();
      const fix = typeof r.mitigation === 'function' ? r.mitigation(3) : r.mitigation;
      expect(fix.split(/(?<=[.!?])\s+(?=[A-Z])/).length).toBeLessThanOrEqual(2);
    }
  });

  test('the reworded copies are gone from the playbooks', () => {
    const GENERIC = /^(Final headcount still not (?:locked|confirmed) \d+ days out|No ice \/ warm (?:drinks|bar)|No cleanup plan|Outdoor party, no rain plan|Rain or extreme heat(?:, no plan| with no plan)$|A key vendor cancels)/;
    const left = ALL_PLAYBOOKS.flatMap((pb) => (pb.risks || []).filter((r) => GENERIC.test(String(r.trigger))).map((r) => pb.type + ':' + r.id));
    expect(left).toEqual([]);
  });

  test('every playbook row tagged with a topic names one of the six', () => {
    const topics = new Set(SHARED_COMMON_RISKS.map((r) => r.topic));
    for (const pb of ALL_PLAYBOOKS) for (const r of pb.risks || []) if (r.topic) expect([pb.type, topics.has(r.topic)]).toEqual([pb.type, true]);
  });
});

describe('headcount', () => {
  test('a dinner party gets the shared headcount risk, with its own days out, filed Worth planning now', () => {
    const r = row(ev('Dinner Party'), shared('headcount'));
    expect(r).not.toBeNull();
    expect(r.severity).toBe('high');
    expect(r.trigger).toBe('Final headcount still not locked 3 days out');
  });
  test('a holiday party keeps its five days', () => {
    expect(row(ev('Holiday Party'), shared('headcount')).trigger).toBe('Final headcount still not locked 5 days out');
  });
  test('it retires on a locked count, as before', () => {
    expect(ids(ev('Dinner Party', { guestCount: 12 }))).not.toContain(shared('headcount'));
  });
  test('a wedding keeps its caterer-count risk and gets no second headcount row', () => {
    const got = ids(ev('Wedding'));
    expect(got).toContain('r_count');
    expect(got).not.toContain(shared('headcount'));
  });
});

describe('ice and drinks', () => {
  test('a birthday with food gets it; the cookout keeps its own red-drink wording instead', () => {
    expect(ids(ev('Birthday'))).toContain(shared('ice'));
    const cookout = ids(ev('The Cookout'));
    expect(cookout).toContain('r_ice');
    expect(cookout).not.toContain(shared('ice'));
  });
  test('a trip with no food plan does not', () => {
    expect(ids(ev('Group Trip'))).not.toContain(shared('ice'));
  });
});

describe('weather comes only with an outdoor part', () => {
  test('an outdoor birthday gets it; indoors it does not', () => {
    expect(ids(ev('Birthday', { indoorOutdoor: 'outdoor' }))).toContain(shared('weather'));
    expect(ids(ev('Birthday', { indoorOutdoor: 'indoor' }))).not.toContain(shared('weather'));
  });
  test('it retires once a rain plan is written', () => {
    expect(ids(ev('Birthday', { indoorOutdoor: 'outdoor', rainPlan: 'Move under the carport' }))).not.toContain(shared('weather'));
  });
});

describe('a vendor no-show needs a booked vendor', () => {
  test('none booked, none shown; one booked, shown', () => {
    expect(ids(ev('Birthday'))).not.toContain(shared('vendor-no-show'));
    expect(ids(ev('Birthday', { vendors: BOOKED }))).toContain(shared('vendor-no-show'));
  });
  test('a sweet 16 keeps its DJ risk instead', () => {
    expect(ids(ev('Sweet 16', { vendors: BOOKED }))).not.toContain(shared('vendor-no-show'));
  });
});

describe('setup and cleanup are the host\'s when the host has the space', () => {
  test('at home: both; at a restaurant: neither', () => {
    const home = ids(ev('Birthday', { venueKind: 'home' }));
    expect(home).toContain(shared('running-late'));
    expect(home).toContain(shared('cleanup'));
    const out = ids(ev('Anniversary', { venue: 'Café Lumen', venueKind: 'restaurant' }));
    expect(out).not.toContain(shared('running-late'));
    expect(out).not.toContain(shared('cleanup'));
  });
  test('a booked caterer sets up and clears, so neither is hers', () => {
    const catered = ids(ev('Birthday', { venueKind: 'home', vendors: BOOKED }));
    expect(catered).not.toContain(shared('running-late'));
    expect(catered).not.toContain(shared('cleanup'));
  });
});

describe('a risk she already covered stays covered', () => {
  test('dismissing the old playbook row also covers the shared copy that replaced it', () => {
    expect(ids(ev('Dinner Party', { riskStatus: { r_ice: 'dismissed' } }))).not.toContain(shared('ice'));
    expect(ids(ev('Dinner Party', { riskStatus: { r_headcount: 'dismissed' } }))).not.toContain(shared('headcount'));
  });
});

describe('across every playbook', () => {
  test('never two rows for one topic', () => {
    for (const pb of ALL_PLAYBOOKS) {
      const its = items(ev(pb.type, { indoorOutdoor: 'outdoor', vendors: BOOKED, venueKind: 'home' }));
      for (const s of its.filter((r) => /^r_common_/.test(r.id))) {
        const twins = its.filter((r) => r.topic === s.topic);
        expect([pb.type, twins.map((r) => r.id)]).toEqual([pb.type, [s.id]]);
      }
    }
  });
  test('the headcount days are declared where they differ from three', () => {
    expect(getPlaybook('Holiday Party').headcountLockDays).toBe(5);
    expect(getPlaybook('Baby Shower').headcountLockDays).toBe(4);
  });
});

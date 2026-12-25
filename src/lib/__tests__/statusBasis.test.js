// P0-2 slice S0: the basis vocabulary, the one write builder, the read-time legacy rule.
// Nothing reads these yet; this pins the contract S1-S9 build on.
import {
  STATUS_BASIS, STATUS_BASIS_FIELD, STATUS_FACTS, countsGreen, settleClaim, legacyBasis, basisFor, greenFrom, parseFact, writeScanSources,
} from '../statusBasis';

const AT = '2026-12-16T12:00:00.000Z';

// A LEAF ON PURPOSE (statusBasis.js header): hostv2/scripts/singleSourceCensus.mjs loads it under plain node,
// where an extensionless import dies with ERR_MODULE_NOT_FOUND (jest and vitest resolve it, so no other gate sees it).
describe('the leaf stays a leaf', () => {
  it('has no import lines', () => {
    const src = require('fs').readFileSync(require('path').join(__dirname, '..', 'statusBasis.js'), 'utf8');
    expect(src.split('\n').filter((l) => /^\s*import\s/.test(l))).toEqual([]);
  });
});

describe('vocabulary', () => {
  it('has the four bases and only act/evidence count green', () => {
    expect(STATUS_BASIS).toEqual(['act', 'evidence', 'host_claim', 'inferred']);
    expect(STATUS_BASIS.filter(countsGreen)).toEqual(['act', 'evidence']);
    expect(countsGreen('host_claim')).toBe(false);
    expect(countsGreen('inferred')).toBe(false);
    expect(countsGreen(undefined)).toBe(false);
  });
  it('registers each family with fields, legal bases and a rule', () => {
    for (const [k, f] of Object.entries(STATUS_FACTS)) {
      expect([k, f.fields.length > 0]).toEqual([k, true]);
      expect([k, f.bases.length > 0]).toEqual([k, true]);
      expect([k, typeof f.rule]).toEqual([k, 'string']);
      expect([k, writeScanSources(k).length > 0]).toEqual([k, true]);
    }
  });
});

describe('settleClaim refuses what it cannot stand behind', () => {
  it('throws on a call with no basis (the basis-less write)', () => {
    expect(() => settleClaim({}, 'risk:r1', 'dismissed')).toThrow(/basis/);
    expect(() => settleClaim({}, 'risk:r1', 'dismissed', undefined, undefined)).toThrow(/basis/);
  });
  it('throws on a basis outside STATUS_BASIS', () => {
    expect(() => settleClaim({}, 'risk:r1', 'dismissed', 'sure')).toThrow(/basis "sure"/);
  });
  it('throws on an unregistered fact', () => {
    expect(() => settleClaim({}, 'mood:r1', 'x', 'host_claim')).toThrow(/not a registered/);
    expect(() => settleClaim({}, '', 'x', 'host_claim')).toThrow(/not a registered/);
  });
  it('throws on act/evidence with no witness, and accepts a reference', () => {
    expect(() => settleClaim({}, 'risk:r1', 'dismissed', 'act')).toThrow(/witness/);
    expect(() => settleClaim({}, 'risk:r1', 'dismissed', 'evidence', '  ')).toThrow(/witness/);
    expect(() => settleClaim({}, 'risk:r1', 'dismissed', 'evidence', {})).toThrow(/witness/);
    expect(() => settleClaim({}, 'risk:r1', 'dismissed', 'evidence', 'receipt:9', { at: AT })).not.toThrow();
    expect(() => settleClaim({}, 'risk:r1', 'dismissed', 'act', { kind: 'email', ref: 'm1' }, { at: AT })).not.toThrow();
  });
  it('throws when the family may not rest on that basis', () => {
    expect(() => settleClaim({}, 'vendorDiy:Florist', true, 'inferred')).toThrow(/cannot rest/);
    expect(() => settleClaim({}, 'guestTold:g1', {}, 'act', 'x', { valuePatch: { guestTold: {} } })).toThrow(/cannot rest/);
  });
  it('throws when a family with no builder gets no valuePatch, or a stray one', () => {
    expect(() => settleClaim({}, 'sendLedger:Menu', {}, 'host_claim')).toThrow(/valuePatch/);
    expect(() => settleClaim({}, 'sendLedger:Menu', {}, 'host_claim', undefined, { valuePatch: { budget: 5 } })).toThrow(/may not write budget/);
  });
});

describe('settleClaim writes the value and its basis in ONE patch', () => {
  it('map family: merges the value, never drops siblings', () => {
    const ev = { riskStatus: { a: 'dismissed' }, statusBasis: { 'risk:a': { basis: 'host_claim', at: 'x' } } };
    const p = settleClaim(ev, 'risk:b', 'dismissed', 'host_claim', undefined, { at: AT });
    expect(p.riskStatus).toEqual({ a: 'dismissed', b: 'dismissed' });
    expect(p[STATUS_BASIS_FIELD]).toEqual({ 'risk:a': { basis: 'host_claim', at: 'x' }, 'risk:b': { basis: 'host_claim', at: AT } });
    expect(ev.riskStatus).toEqual({ a: 'dismissed' });          // input untouched
  });
  it('row family: updates one vendor, keeps the rest; unknown row throws', () => {
    const ev = { vendors: [{ id: 1, depositPaid: false }, { id: 2, depositPaid: false }] };
    const p = settleClaim(ev, 'vendorDeposit:2', true, 'host_claim', undefined, { at: AT });
    expect(p.vendors).toEqual([{ id: 1, depositPaid: false }, { id: 2, depositPaid: true }]);
    expect(p.statusBasis['vendorDeposit:2']).toEqual({ basis: 'host_claim', at: AT });
    expect(() => settleClaim(ev, 'vendorDeposit:9', true, 'host_claim')).toThrow(/no vendors row/);
  });
  it('green bases carry their witness in the sidecar', () => {
    const p = settleClaim({}, 'rosDone:r1', true, 'evidence', 'photo:7', { at: AT });
    expect(p.statusBasis['rosDone:r1']).toEqual({ basis: 'evidence', at: AT, witness: 'photo:7' });
  });
  it('an existing builder composes through opts.valuePatch (invite, scalar fact)', () => {
    const p = settleClaim({}, 'invite', 'delivered', 'act', 'msg:42', { at: AT, valuePatch: { invitesSentAt: AT, invitesSentVia: 'delivered' } });
    expect(p.invitesSentVia).toBe('delivered');
    expect(Object.keys(p.statusBasis)).toEqual(['invite:event']);
  });
  it('parseFact: bare scalar family means id "event"; ids may contain colons', () => {
    expect(parseFact('invite').key).toBe('invite:event');
    expect(parseFact('sendLedger:Menu: draft').id).toBe('Menu: draft');
  });
});

describe('legacyBasis: provable from another fact, else host_claim, never inferred', () => {
  it('nothing recorded is no claim (null), not a host claim', () => {
    expect(legacyBasis('risk:r1', {})).toBeNull();
    expect(legacyBasis('vendorDeposit:1', { vendors: [{ id: 1, depositPaid: false }] })).toBeNull();
  });
  it('an unprovable value is the host\'s word', () => {
    expect(legacyBasis('risk:r1', { riskStatus: { r1: 'dismissed' } })).toBe('host_claim');
    expect(legacyBasis('vendorDeposit:1', { vendors: [{ id: 1, depositPaid: true }] })).toBe('host_claim');
    expect(legacyBasis('guestTold:g1', { guestTold: { g1: { at: AT, attested: true } } })).toBe('host_claim');
  });
  it('sendLedger attested:false accepted is inferred; attested:true is the host\'s word', () => {
    const ev = { sendLedger: { a: { status: 'accepted', attested: false }, b: { status: 'handed_off', attested: true } } };
    expect(legacyBasis('sendLedger:a', ev)).toBe('inferred');
    expect(legacyBasis('sendLedger:b', ev)).toBe('host_claim');
  });
  it('invitesSentVia delivered is NEVER green: the server took it is not the guest got it (NYE-25 #353, #356)', () => {
    const b = legacyBasis('invite', { invitesSentAt: AT, invitesSentVia: 'delivered' });
    expect(countsGreen(b)).toBe(false);
    expect(b).toBe('inferred');
    expect(greenFrom([{ done: true, basis: b }])).toBe('confirm');
  });
  it('link and marked are the host\'s word', () => {
    expect(legacyBasis('invite', { invitesSentAt: AT, invitesSentVia: 'link' })).toBe('host_claim');
    expect(legacyBasis('invite', { invitesSentAt: AT, invitesSentVia: 'marked' })).toBe('host_claim');
    expect(legacyBasis('invite', {})).toBeNull();
  });
  it('a decision reads its choiceSource: host is the host\'s word, an accepted suggestion is inferred, none recorded is the host\'s word', () => {
    const ev = (src) => ({ foodChoices: { c1: 'A' }, ...(src ? { choiceSource: { c1: src } } : {}) });
    expect(legacyBasis('decision:c1', ev('host'))).toBe('host_claim');
    expect(legacyBasis('decision:c1', ev('accepted'))).toBe('inferred');
    expect(legacyBasis('decision:c1', ev(null))).toBe('host_claim');
    expect(legacyBasis('decision:c1', { choiceSource: { c1: 'accepted' } })).toBeNull();
  });
  it('a price typed as the real one is the host\'s word, as is an estimate lock (owner, 12/25/2026)', () => {
    expect(legacyBasis('shopLocked:i1', { foodLocked: { i1: 12.5 }, foodReal: { i1: true } })).toBe('host_claim');
    expect(legacyBasis('shopLocked:i1', { foodLocked: { i1: 12.5 } })).toBe('host_claim');
  });
  it('a send the server did: accepted or delivered is inferred; sending, failed, bounced or unknown is no claim (owner, 12/25/2026)', () => {
    const at = (status) => legacyBasis('sendLedger:a', { sendLedger: { a: { status, attested: false } } });
    for (const s of ['accepted', 'delivered']) expect([s, at(s)]).toEqual([s, 'inferred']);
    for (const s of ['sending', 'failed', 'bounced', 'queued', undefined]) expect([s, at(s)]).toEqual([s, null]);
  });
  it('no read-time rule turns a tile green, in any family', () => {
    const rows = [{ id: 'x', done: true, status: 'Booked', depositPaid: true, balancePaid: true, coiStatus: 'received' }];
    const guests = [{ id: 'x', travel: { lodging: { status: 'booked' }, ground: 'sorted' } }];
    const base = { timeline: rows, vendors: rows, guests, foodLocked: { x: 9 }, foodReal: { x: true }, foodPaidFrom: { x: 'receipt' },
      foodChoices: { x: 'A' }, choiceSource: { x: 'host' }, invitesSentAt: AT, invitesSentVia: 'delivered' };
    for (const status of ['sending', 'accepted', 'delivered', 'bounced', 'failed', 'handed_off']) {
      const ev = { ...base, sendLedger: { x: { status, attested: false } } };
      for (const fam of Object.keys(STATUS_FACTS)) expect([fam, status, countsGreen(legacyBasis(fam + ':x', ev))]).toEqual([fam, status, false]);
    }
  });
  it('returns inferred for no family but an accepted decision, over a messy event', () => {
    const ev = { riskStatus: { x: 'dismissed' }, foodGot: { x: true }, rosDone: { x: true }, foodChoices: { x: 'A' }, timeline: [{ id: 'x', done: true }], vendors: [{ id: 'x', status: 'Booked', balancePaid: true }], sendLedger: { x: { attested: true } } };
    for (const fam of Object.keys(STATUS_FACTS)) expect(legacyBasis(fam + ':x', ev)).not.toBe('inferred');
  });
  it('basisFor prefers the recorded sidecar entry over the legacy rule', () => {
    const ev = { rosDone: { r: true }, statusBasis: { 'rosDone:r': { basis: 'evidence', at: AT, witness: 'photo:1' } } };
    expect(basisFor('rosDone:r', ev)).toBe('evidence');
    expect(basisFor('rosDone:r', { rosDone: { r: true } })).toBe('host_claim');
    expect(basisFor('rosDone:r', { rosDone: { r: true }, statusBasis: { 'rosDone:r': { basis: 'bogus' } } })).toBe('host_claim');
  });
});

describe('greenFrom', () => {
  const c = (done, basis) => ({ done, basis });
  it('done / said / confirm / open', () => {
    expect(greenFrom([c(true, 'act'), c(true, 'evidence')])).toBe('done');
    expect(greenFrom([c(true, 'act'), c(true, 'host_claim')])).toBe('said');
    expect(greenFrom([c(true, 'host_claim'), c(true, 'inferred')])).toBe('confirm');
    expect(greenFrom([c(true, 'act'), c(false, 'host_claim')])).toBe('open');
    expect(greenFrom([])).toBe('open');
    expect(greenFrom(null)).toBe('open');
  });
  it('a claim that is not done never makes the roll-up say confirm', () => {
    expect(greenFrom([c(false, 'inferred'), c(true, 'act')])).toBe('open');
  });
  it('a missing basis on a done claim is not green', () => {
    expect(greenFrom([c(true, undefined)])).toBe('said');
  });
});

// The P0-1 branch (neu-nye25-p0-1) adds src/lib/formPatch.js changedFields: a form saves only the edits that
// differ from what is stored, comparing String()-trimmed values. REQUIREMENT for merging the two: statusBasis is
// an OBJECT map and must pass through any such filter untouched, never be stringified or dropped. The filter below is
// that function's behavior copied by value (not imported: do not depend on that branch).
describe('statusBasis passes through a formPatch-style field filter', () => {
  const clean = (v) => String(v == null ? '' : v).trim();
  const changedFields = (stored, edits, keys) => {
    const out = {};
    for (const k of (keys || Object.keys(edits || {}))) {
      if (!edits || !Object.prototype.hasOwnProperty.call(edits, k)) continue;
      const next = clean(edits[k]);
      if (next !== clean((stored || {})[k])) out[k] = next;
    }
    return out;
  };
  const patch = settleClaim({}, 'rosDone:r1', true, 'host_claim', undefined, { at: AT });
  it('HAZARD, pinned: the filter as written stringifies an object-valued sidecar', () => {
    expect(changedFields({}, patch).statusBasis).toBe('[object Object]');
  });
  it('REQUIREMENT: the sidecar field is exported by name so a filter can pass it through whole', () => {
    expect(STATUS_BASIS_FIELD).toBe('statusBasis');
    const passThrough = (stored, p, keys) => ({ ...changedFields(stored, p, (keys || Object.keys(p)).filter((k) => k !== STATUS_BASIS_FIELD)), ...(p[STATUS_BASIS_FIELD] ? { [STATUS_BASIS_FIELD]: p[STATUS_BASIS_FIELD] } : {}) });
    const out = passThrough({}, patch);
    expect(out.statusBasis).toEqual(patch.statusBasis);
    expect(out.rosDone).toBeDefined();
  });
});

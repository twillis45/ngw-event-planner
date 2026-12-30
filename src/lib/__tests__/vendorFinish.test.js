// Audit batch 8, "Vendors: finish" (handoff/2026-12-28/GAP-RANK.md).
import { arrivalTimeOf, getsHeadCount } from '../vendorKinds';
import { momentsFor, momentFor, vendorMessage, vendorDraft, MOMENTS, MOMENT_WORDS } from '../vendorMessages';
import { withVendorChange, vendorChange, confirmationStale, toldPatch } from '../vendorChange';
import { encodeReply, readReply } from '../vendorBriefConfirm';
import { buildVendorDetailsMessage } from '../vendorDetailsMessage';
import { getVendorChallengeSummary } from '../vendorIntelligence';
import { addGround } from '../tripArrangements';
import { venuePatchFromSite } from '../venueRead';
import { contactOf } from '../contactOf';

const ymd = (days) => { const d = new Date(Date.now() + days * 86400000); return d.toLocaleDateString('en-CA'); };
const ev = (more = {}) => ({ name: 'Dana’s 50th', date: ymd(40), startTime: '18:00', venue: 'Oak Hall', venueCity: 'Denver', guestCount: 60, vendors: [], ...more });
const who = (more = {}) => ({ id: 'v1', name: 'Fired Up BBQ', category: 'Caterer', ...more });

describe('leftover: an order with no pickup or delivery recorded is never late', () => {
  test('no way recorded', () => expect(arrivalTimeOf({ category: 'Caterer or prepared dinner (market or restaurant)', arrivalTime: '14:00' })).toBe(''));
  test('delivery is due', () => expect(arrivalTimeOf({ category: 'Pizza', serviceMode: 'delivery', arrivalTime: '14:00' })).toBe('14:00'));
});

describe('6.13 and 5.10: one rule for who gets the guest count', () => {
  test.each(['DJ', 'Security', 'Servers', 'Babysitter', 'Venue', 'Shuttle', 'Caterer'])('%s', (category) => {
    expect(getsHeadCount({ category })).toBe(true);
    expect(buildVendorDetailsMessage({ vendor: who({ category }), event: ev(), link: 'x' }).body).toMatch(/60 guests/);
  });
  test.each(['Event insurance', 'Hotel room block'])('%s gets none', (category) => {
    expect(getsHeadCount({ category })).toBe(false);
    expect(buildVendorDetailsMessage({ vendor: who({ category }), event: ev(), link: 'x' }).body).not.toMatch(/60 guests/);
  });
});

describe('6.2-6.7, 6.11: the picker offers only what fits', () => {
  test('every moment has a name', () => MOMENTS.forEach((m) => expect(MOMENT_WORDS[m]).toBeTruthy()));
  const offered = (v, e = ev()) => momentsFor(e, v, null);
  test('still deciding', () => {
    expect(offered(who({ cost: 900 }))).toEqual(expect.arrayContaining(['ask', 'askPrice', 'yes', 'no']));
    ['cancel', 'problem', 'noShow', 'where', 'thanks'].forEach((m) => expect(offered(who({ cost: 900 }))).not.toContain(m));
  });
  test('booked, before the day', () => {
    const got = offered(who({ status: 'Confirmed', cost: 900 }));
    expect(got).toEqual(expect.arrayContaining(['cancel', 'problem', 'weekBefore', 'balance', 'time']));
    ['yes', 'ask', 'no', 'noShow', 'where', 'thanks'].forEach((m) => expect(got).not.toContain(m));
  });
  test('on the day', () => expect(offered(who({ status: 'Confirmed', arrivalTime: '00:00' }), ev({ date: ymd(0) }))).toEqual(expect.arrayContaining(['where', 'noShow'])));
  test('each one offered writes something', () => offered(who({ status: 'Confirmed', cost: 900 })).forEach((moment) => expect(vendorDraft(ev(), who({ status: 'Confirmed', cost: 900 }), null, moment).body).toBeTruthy()));
  test('cancel: what she paid and their terms are beside the words', () => {
    const m = vendorMessage({ moment: 'cancel', event: ev(), vendor: who({ status: 'Confirmed', depositAmt: 200, depositPaid: true, cancelTerms: 'No refund inside 30 days.' }) });
    expect(m.notice).toMatch(/Read what you signed first/);
    expect(m.notice).toMatch(/\$200/);
    expect(m.notice).toMatch(/No refund inside 30 days\./);
  });
  test('they didn’t come: the backup is named beside the words', () => {
    expect(vendorMessage({ moment: 'noShow', event: ev(), vendor: who({ backup: 'Sam 555-0100' }) }).notice).toMatch(/Sam 555-0100/);
  });
});

describe('6.2: a change is remembered for the people already told', () => {
  const told = who({ status: 'Confirmed' });
  const before = ev({ vendors: [told, who({ id: 'v2', name: 'Unasked' })] });
  const patch = withVendorChange(before, { startTime: '17:00' }, '2026-06-01T00:00:00Z');
  const after = { ...before, ...patch };
  test('only the told vendor is stamped', () => {
    expect(after.vendors[0].changedAt).toBe('2026-06-01T00:00:00Z');
    expect(after.vendors[1].changedAt).toBeUndefined();
  });
  test('the picker opens on it, with the old and new facts', () => {
    expect(momentFor(after, after.vendors[0])).toBe('changed');
    expect(vendorDraft(after, after.vendors[0], null).body).toMatch(/Start: it was 6:00 PM, now 5:00 PM/);
  });
  test('an old confirmed answer no longer stands', () => {
    expect(confirmationStale({ submitted_at: '2026-05-01T00:00:00Z' }, after.vendors[0])).toBe(true);
    expect(confirmationStale({ submitted_at: '2026-07-01T00:00:00Z' }, after.vendors[0])).toBe(false);
  });
  test('told again: nothing left to say', () => expect(vendorChange(after, { ...after.vendors[0], ...toldPatch() })).toBeNull());
  test('put back: nothing left to say', () => expect(vendorChange({ ...after, startTime: '18:00' }, after.vendors[0])).toBeNull());
  test('a new arrival time counts, the first one ever set does not', () => {
    const set = withVendorChange(before, { vendors: [{ ...told, arrivalTime: '15:00' }] }, 'n');
    expect(set.vendors[0].changedAt).toBeUndefined();
    const b2 = { ...before, ...set };
    const moved = withVendorChange(b2, { vendors: [{ ...b2.vendors[0], arrivalTime: '16:00' }] }, 'n');
    expect(moved.vendors[0].changedAt).toBe('n');
  });
});

describe('6.V1-V3: what a vendor can answer', () => {
  const round = (kind, fields) => readReply({ ...encodeReply(kind, fields), state: encodeReply(kind, fields).state });
  test('confirm with a time', () => {
    const r = encodeReply('confirm', { arrival: '15:00', note: 'Gate code?' });
    expect(r.state).toBe('confirmed');
    expect(readReply(r)).toEqual({ kind: 'confirm', arrival: '15:00', note: 'Gate code?' });
  });
  test.each([['cant', 'Truck broke'], ['question', 'Where do I park?'], ['off', 'Wrong date']])('%s', (kind, note) => {
    expect(encodeReply(kind, { note }).state).toBe('issue_reported');
    expect(round(kind, { note })).toEqual({ kind, arrival: '', note });
  });
});

describe('5.4: one vendor state', () => {
  test('agreed is not called unconfirmed or not expected', () => {
    const s = getVendorChallengeSummary(who({ status: 'Contracted' }), ev());
    expect(s.booking.note).toBe('Agreed, not locked in yet.');
    expect(s.documents.note).not.toBe('Contract not yet expected.');
  });
});

describe('5.T and G6-C4', () => {
  test('a rideshare booking needs no company', () => expect(addGround({}, { kind: 'rideshare', note: 'Curb B' }).groundTransport.providers[0].name).toBe('Rideshare or taxi'));
  test('other rides still do', () => expect(addGround({}, { kind: 'rental' })).toEqual({}));
  test('the venue website she pasted is saved and read back', () => {
    const { patch } = venuePatchFromSite({}, { name: 'Oak Hall', sourceHost: 'oak.example.com' }, { website: 'oak.example.com/visit' });
    expect(patch.venueWebsite).toBe('oak.example.com/visit');
    expect(contactOf(patch, { kind: 'venue' }).website).toBe('oak.example.com/visit');
  });
});

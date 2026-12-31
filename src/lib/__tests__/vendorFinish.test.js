// Audit batch 8, "Vendors: finish" (handoff/2026-12-28/GAP-RANK.md).
import { arrivalTimeOf, getsHeadCount } from '../vendorKinds';
import { momentsFor, momentFor, vendorMessage, vendorDraft, MOMENTS, MOMENT_WORDS } from '../vendorMessages';
import { withVendorChange, vendorChange, confirmationStale, toldPatch, guestsMoved } from '../vendorChange';
import { encodeReply, readReply } from '../vendorBriefConfirm';
import { buildVendorDetailsMessage } from '../vendorDetailsMessage';
import { buildVendorBriefPayload } from '../vendorBrief';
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

// ── Review of 2a7b95d45 (REVIEW-audit-b8.md) ──
const told = (more = {}) => who({ status: 'Confirmed', markedSentAt: '2026-12-01', arrivalTime: '14:00', ...more });
const planned = (more = {}) => ev({ endTime: '21:00', vendors: [told()], ...more });
const FACTS = [
  ['date', { date: ymd(47) }, null, /Date: it was .+, now /],
  ['start', { startTime: '19:00' }, null, /Start: it was 6:00 PM, now 7:00 PM/],
  ['end', { endTime: '22:00' }, null, /End: it was 9:00 PM, now 10:00 PM/],
  ['venue', { venue: 'Elm Court' }, null, /Place: it was Oak Hall, now Elm Court/],
  ['guests', { guestCount: 70 }, null, /People: it was about 60, now about 70/],
  ['arrival', {}, { arrivalTime: '15:30' }, /Arrives: it was 2:00 PM, now 3:30 PM/],
];
const patchFor = (e, eventPatch, vendorPatch) => ({ ...eventPatch, ...(vendorPatch ? { vendors: e.vendors.map((v) => ({ ...v, ...vendorPatch })) } : {}) });
const apply = (e, patch) => ({ ...e, ...withVendorChange(e, patch, '2026-12-20T00:00:00.000Z') });

describe('F1: every fact that can stamp a change gives a note that says it', () => {
  test.each(FACTS)('%s', (_n, eventPatch, vendorPatch, line) => {
    const e = planned();
    const next = apply(e, patchFor(e, eventPatch, vendorPatch));
    const v = next.vendors[0];
    expect(momentFor(next, v)).toBe('changed');
    expect((vendorDraft(next, v, null) || {}).body).toMatch(line);
  });
});

describe('F2 and F3: put it back (Undo or by hand) and the vendor is as they were', () => {
  test.each(FACTS)('%s', (name, eventPatch, vendorPatch) => {
    const e = planned();
    const patch = patchFor(e, eventPatch, vendorPatch);
    const changed = apply(e, patch);
    expect(changed.vendors[0].toldWas).toBeTruthy();
    expect(!!changed.vendors[0].changedAt).toBe(name !== 'guests');
    // Undo writes back the old value of each key the edit touched (patchEvent).
    const back = apply(changed, Object.fromEntries(Object.keys(withVendorChange(e, patch)).map((k) => [k, e[k]])));
    expect(back.vendors[0]).toEqual(e.vendors[0]);
  });
  test('by hand, without the old vendor list', () => {
    const e = planned();
    const back = apply(apply(e, { date: ymd(47) }), { date: e.date });
    expect(vendorChange(back, back.vendors[0])).toBeNull();
    expect(confirmationStale({ submitted_at: '2026-12-10T00:00:00Z' }, back.vendors[0])).toBe(false);
  });
  test('an older change they were told of still ages an older answer', () => {
    const e = planned();
    const once = apply(e, { date: ymd(47) });
    const marked = { ...once, vendors: once.vendors.map((v) => ({ ...v, ...toldPatch() })) };
    const back = apply(apply(marked, { date: ymd(54) }), { date: marked.date });
    expect(back.vendors[0].changedAt).toBe(once.vendors[0].changedAt);
  });
});

describe('5.10: the details say pickup or arrival, and when it ends', () => {
  const body = (v, e = planned()) => buildVendorDetailsMessage({ vendor: v, event: e, link: 'x' }).body;
  test('an order or a cake says its own word', () => expect(body(who({ category: 'Bakery', arrivalTime: '14:00' }))).toContain('Pickup or delivery: 2:00 PM.'));
  test('a vendor who arrives', () => expect(body(who({ arrivalTime: '14:00' }))).toContain('You arrive at 2:00 PM.'));
  test('the end', () => expect(body(who())).toContain('It ends at 9:00 PM.'));
  test('no time saved, no line', () => expect(body(who(), ev())).not.toMatch(/You arrive|It ends/));
  test('the vendor page carries the end', () => expect(buildVendorBriefPayload(who(), planned(), [], {}).endTime).toBe('21:00'));
});


describe('F12: an order or a ride says what changed too', () => {
  test.each(['Grocery', 'Event insurance', 'Caterer or prepared dinner (market or restaurant)'])('%s', (category) => {
    const e = ev({ vendors: [told({ category })] });
    const next = apply(e, { date: ymd(47) });
    expect(vendorDraft(next, next.vendors[0], null, 'changed').body).toMatch(/Date: it was .+, now /);
  });
});

describe('F4 (owner ruling): a new guest count keeps them confirmed and says to check with them', () => {
  const answer = { state: 'confirmed', submitted_at: '2026-12-10T00:00:00Z' };
  test.each([61, 70, 200, 10])('%s guests, any size', (guestCount) => {
    const e = planned();
    const next = apply(e, { guestCount });
    expect(next.vendors[0].status).toBe('Confirmed');
    expect(confirmationStale(answer, next.vendors[0])).toBe(false);
    expect(guestsMoved(next, next.vendors[0])).toBe(true);
    expect(guestsMoved(apply(next, { guestCount: e.guestCount }), apply(next, { guestCount: e.guestCount }).vendors[0])).toBe(false);
  });
  test('a date change still ages the answer, and a count after it does not age a newer one', () => {
    const e = planned();
    const dated = apply(e, { date: ymd(47) });
    expect(confirmationStale(answer, dated.vendors[0])).toBe(true);
    const later = { ...dated, ...withVendorChange(dated, { guestCount: 70 }, '2026-12-25T00:00:00.000Z') };
    expect(confirmationStale({ state: 'confirmed', submitted_at: '2026-12-22T00:00:00Z' }, later.vendors[0])).toBe(false);
  });
  test('the date put back with the count still new: confirmed again, still flagged', () => {
    const e = planned();
    const back = apply(apply(apply(e, { guestCount: 70 }), { date: ymd(47) }), { date: e.date });
    expect(confirmationStale(answer, back.vendors[0])).toBe(false);
    expect(guestsMoved(back, back.vendors[0])).toBe(true);
  });
});

describe('owner ruling: when a vendor confirms again, "Check with them" clears', () => {
  const at = '2026-12-20T00:00:00.000Z';
  const moved = () => { const e = planned(); return { e, next: { ...e, ...withVendorChange(e, { guestCount: 70 }, at) } }; };
  const answer = (updated_at, state = 'confirmed') => ({ vendor_id: moved().e.vendors[0].id, state, updated_at });
  test('their own confirmation after the new count clears it; an older one or a flag does not', () => {
    const { next } = moved();
    expect(guestsMoved(next, next.vendors[0], answer('2026-12-21T00:00:00Z'))).toBe(false);
    expect(guestsMoved(next, next.vendors[0], answer('2026-12-19T00:00:00Z'))).toBe(true);
    expect(guestsMoved(next, next.vendors[0], answer('2026-12-21T00:00:00Z', 'issue_reported'))).toBe(true);
  });
  test('a count that moves after their confirmation flags them again, even back to the first number', () => {
    const { e, next } = moved();
    const a = answer('2026-12-21T00:00:00Z');
    const back = { ...next, ...withVendorChange(next, { guestCount: e.guestCount }, '2026-12-22T00:00:00.000Z', [a]) };
    expect(guestsMoved(back, back.vendors[0], a)).toBe(true);
  });
});

test('a copied event starts with nothing held or changed on its vendors', () => {
  const e = planned();
  const next = apply(e, { guestCount: 70, date: ymd(47) });
  const copy = require('../duplicateEvent').duplicateEvent(next, { id: 'copy-1' });
  ['toldWas', 'changedAt', 'changedBefore', 'guestsChangedAt'].forEach((k) => expect(copy.vendors[0][k]).toBeUndefined());
});

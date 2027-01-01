// Audit batch 4, words approved 1/1/2027 (WORDING-batch4b Part 4): a changed or removed end time
// reaches guests and vendors, and a vendor told it was off hears it is back on. Synthetic data only.
import { withToldFacts, lateChange, lateChangeText, lateChangeToast, changeTextedEdit, isChangeTexted } from '../lateChange';
import { withVendorChange } from '../vendorChange';
import * as vc from '../vendorChange';
import { vendorDraft, momentFor, momentsFor, MOMENT_WORDS } from '../vendorMessages';
import { callOffEdit, backOnEdit } from '../calledOff';
import { duplicateEvent } from '../duplicateEvent';

const BASE = {
  id: 'ev1', name: 'Ana’s 40th', type: 'Birthday', date: '2027-03-06', startTime: '16:00', startTimeSource: 'host', endTime: '19:00',
  venue: 'Pine Hall', venueCity: 'Bowie', venueState: 'MD', host: 'Vida',
  vendors: [{ id: 'v1', name: 'Harvest Table', category: 'Catering', status: 'Confirmed', cost: 500 }],
  guests: [{ id: 'g1', name: 'Ana Ruiz', phone: '301-555-0101', invitedAt: '2027-01-02T10:00:00Z' }],
  invitesSentAt: '2027-01-02T10:00:00Z',
};
const after = (ev, patch) => ({ ...ev, ...withToldFacts(ev, patch) });

describe('guests and the end time', () => {
  test('a new end after the invites went out is flagged, and the text names it', () => {
    const ev = after(BASE, { endTime: '20:00' });
    expect(lateChange(ev).line).toBe('The end time changed since your invites went out.');
    expect(lateChangeText(ev, {})).toContain('It\'s now Saturday, March 6, 4:00 PM to 8:00 PM, Pine Hall');
    expect(lateChangeText(ev, {})).toContain('Can you still make it? Just text me back.');
    expect(lateChangeToast(BASE, { ...ev })).toContain('new end time');
  });
  test('an end she adds is a change too', () => {
    const ev = after({ ...BASE, endTime: '' }, { endTime: '20:00' });
    expect(lateChange(ev).words).toEqual(['end time']);
  });
  test('a removed end has its own approved words', () => {
    const ev = after(BASE, { endTime: '' });
    expect(lateChange(ev).line).toBe('The end time changed since your invites went out.');
    expect(lateChangeText(ev, {}).split('\n')[0]).toBe('there\'s a change to Ana\'s 40th. There\'s no set end time now. It starts at 4:00 PM on Saturday, March 6.');
    expect(lateChangeText(ev, {}).split('\n')[1]).toMatch(/Vida$/);
  });
  test('a removed end with a new day is told as the new details', () => {
    const ev = after(after(BASE, { endTime: '' }), { date: '2027-03-13' });
    expect(lateChangeText(ev, {})).toContain('It\'s now Saturday, March 13, 4:00 PM, Pine Hall');
  });
  test('a text marked sent is not current after the end moves', () => {
    const moved = after(BASE, { date: '2027-03-13' });
    const told = { ...moved, ...changeTextedEdit(moved, BASE.guests[0]).patch };
    expect(isChangeTexted(told, BASE.guests[0])).toBe(true);
    expect(isChangeTexted(after(told, { endTime: '21:00' }), BASE.guests[0])).toBe(false);
  });
  test('a record kept before ends were tracked flags nothing by itself', () => {
    const old = { ...BASE, guestsToldFacts: { date: '2027-03-06', endDate: '', time: '16:00', place: 'Pine Hall, Bowie, MD', off: '' } };
    expect((lateChange(old) || { words: [] }).words).not.toContain('end time');
  });
});

const told = { ...BASE, briefSharedVendorIds: ['v1'] };
const change = (ev, patch) => ({ ...ev, ...withVendorChange(ev, patch) });

describe('vendors and the end time', () => {
  test('a new end shows old and new; a removed end says there is none now', () => {
    const later = change(told, { endTime: '20:00' });
    expect(vendorDraft(later, later.vendors[0], {}, 'changed').body).toContain('• End: it was 7:00 PM, now 8:00 PM');
    const none = change(told, { endTime: '' });
    expect(momentFor(none, none.vendors[0])).toBe('changed');
    const body = vendorDraft(none, none.vendors[0], {}, 'changed').body;
    expect(body).toContain('Something changed for Ana’s 40th:');
    expect(body).toContain('• End: it was 7:00 PM, now there’s no set end time');
  });
  test('putting the same end back clears it', () => {
    const back = change(change(told, { endTime: '' }), { endTime: '19:00' });
    expect(momentFor(back, back.vendors[0])).not.toBe('changed');
  });
});

describe('a vendor told it was off hears it is back on', () => {
  const off = { ...told, ...callOffEdit('') };
  const sent = (ev, moment, channel) => ({ ...ev, vendors: ev.vendors.map((v) => ({ ...v, ...vc.sentPatch(ev, moment, channel) })) });
  const back = (ev) => ({ ...ev, ...backOnEdit() });

  test('nothing to say when she never sent the cancel, or only copied it', () => {
    expect(momentFor(back(off), off.vendors[0])).not.toBe('backOn');
    expect(vc.sentPatch(off, 'cancel', 'copy')).toBeNull();
    expect(vc.sentPatch(told, 'cancel', 'other')).toBeNull();   // a cancel of one vendor, plan still on
  });
  test('the approved words, once it is back on', () => {
    const told1 = sent(off, 'cancel', 'sms');
    expect(momentFor(told1, told1.vendors[0])).not.toBe('backOn');   // still off
    const ev = back(told1);
    const v = ev.vendors[0];
    expect(momentFor(ev, v)).toBe('backOn');
    expect(momentsFor(ev, v, {})).toContain('backOn');
    expect(MOMENT_WORDS.backOn).toBe('It’s back on');
    const d = vendorDraft(ev, v, {}, 'backOn');
    expect(d.body).toContain('Ana’s 40th is back on for Saturday, March 6. Are you still free, and is the price the same? Please write back so I know.');
    expect(d.body.startsWith('Hi ')).toBe(true);
  });
  test('an order or a ride gets it too', () => {
    const ride = { ...told, vendors: [{ id: 'v1', name: 'City Cars', category: 'Transportation', status: 'Confirmed' }], ...callOffEdit('') };
    const ev = back(sent(ride, 'cancel', 'other'));
    expect(vendorDraft(ev, ev.vendors[0], {}, momentFor(ev, ev.vendors[0])).body).toContain('is back on for');
  });
  test('sending it ends it, and a copy of the plan carries none of it', () => {
    const ev = sent(back(sent(off, 'cancel', 'other')), 'backOn', 'other');
    expect(momentFor(ev, ev.vendors[0])).not.toBe('backOn');
    const dup = duplicateEvent(back(sent(off, 'cancel', 'other')), { id: 'ev2' });
    expect((dup.vendors || []).some((v) => v.toldOff)).toBe(false);
  });
});

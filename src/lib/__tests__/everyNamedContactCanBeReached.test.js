// "Make sure we make contact from where that info exists" (owner, GAPS6). One reader for who a host can reach, with one
// phone rule: the day-of number on the day, the main number before it, whichever exists if there is only one.
import { contactOf } from '../contactOf';
const todayIso = () => new Date().toLocaleDateString('en-CA');

const v = { id: 'd', name: 'DJ Marlo', phone: '302-555-0100', dayOfPhone: '302-555-0199', email: 'dj@example.com', website: 'example.com' };
const ev = (more) => ({ id: 'e', date: '2027-12-31', vendors: [v], venue: 'Oak Hall', venueKind: 'venue', venueAddress: '1 Oak St, Denver, CO 80202', venuePhone: '303-555-0111', venueEmail: 'hall@example.com', ...more });
const ref = { kind: 'vendor', id: 'd' };

test('before the day the main number; on the day the day-of number; either one when that is all there is', () => {
  expect(contactOf(ev(), ref).phone).toBe('302-555-0100');
  expect(contactOf(ev({ date: todayIso() }), ref).phone).toBe('302-555-0199');
  expect(contactOf(ev({ vendors: [{ ...v, phone: '' }] }), ref).phone).toBe('302-555-0199');
  expect(contactOf(ev({ date: todayIso(), vendors: [{ ...v, dayOfPhone: '' }] }), ref).phone).toBe('302-555-0100');
});
test('a vendor carries email and website; a missing one is empty, never made up', () => {
  expect(contactOf(ev(), ref)).toMatchObject({ name: 'DJ Marlo', email: 'dj@example.com', website: 'example.com', textOk: true });
  expect(contactOf(ev({ vendors: [{ id: 'd', name: 'X' }] }), ref)).toMatchObject({ phone: '', email: '', website: '' });
  expect(contactOf(ev(), { kind: 'vendor', id: 'nope' })).toBeNull();
});
test('the venue carries phone, email and address; a number read from its website is for calling', () => {
  const c = contactOf(ev(), { kind: 'venue' });
  expect(c).toMatchObject({ name: 'Oak Hall', phone: '303-555-0111', email: 'hall@example.com', textOk: true });
  expect(c.address).toContain('1 Oak St');
  expect(contactOf(ev({ venueContactFrom: 'oakhall.example.com' }), { kind: 'venue' }).textOk).toBe(false);
});
test('a home has no venue to call', () => expect(contactOf(ev({ venue: 'Home', venueKind: 'home' }), { kind: 'venue' })).toBeNull());

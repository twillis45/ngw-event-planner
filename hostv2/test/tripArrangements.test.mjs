// ─── RIDES AND COVER, AS BOOKINGS (owner 12/15/2026: "transportation, air and ground ... build what we don't have") ───
// A trip's ground is a booking with a company, a confirmation number and a time: a rental car, a shuttle or private transfer, a train or bus, a
// parking reservation. And its cover is a policy with an insurer. Each is saved on the plan, and each company reads through lib/companyContacts.
import { describe, it, expect } from 'vitest';
import { GROUND_KINDS, groundBookings, addGround, removeGround, insuranceOf, insurancePatch, arrangementLines } from '@app/lib/tripArrangements';
import { tripCompanies } from '@app/lib/companyContacts';

const ev = (o = {}) => ({ id: 'e', type: 'Couples Trip', vendors: [], ...o });

describe('ground bookings', () => {
  it('names the five kinds a trip books on the ground', () => {
    expect(GROUND_KINDS.map((k) => k.key)).toEqual(['rental', 'transfer', 'train', 'rideshare', 'parking']);
  });
  it('adding one saves kind, company, confirmation and when, and gives it an id', () => {
    const p = addGround(ev(), { kind: 'rental', name: 'Hertz', confirmation: 'H123', when: '2027-03-01T10:00' });
    const [g] = groundBookings({ ...ev(), ...p });
    expect(g).toMatchObject({ kind: 'rental', name: 'Hertz', confirmation: 'H123', when: '2027-03-01T10:00' });
    expect(g.id).toBeTruthy();
  });
  it('a booking with no company is not saved (nothing half-written)', () => {
    expect(addGround(ev(), { kind: 'rental', name: '  ' })).toEqual({});
  });
  it('removing one leaves the others', () => {
    let e = ev(); e = { ...e, ...addGround(e, { kind: 'rental', name: 'Hertz' }) }; e = { ...e, ...addGround(e, { kind: 'train', name: 'Amtrak' }) };
    const first = groundBookings(e)[0].id;
    expect(groundBookings({ ...e, ...removeGround(e, first) }).map((g) => g.name)).toEqual(['Amtrak']);
  });
  it('each company is in the one contact list, with its own kind', () => {
    const e = { ...ev(), ...addGround(ev(), { kind: 'train', name: 'Amtrak' }) };
    const c = tripCompanies(e).find((x) => x.kind === 'ground');
    expect(c.name).toBe('Amtrak'); expect(c.phone).toBe('800-872-7245');
  });
});

describe('travel insurance', () => {
  it('is saved as an insurer and a policy number, and its insurer reads through the contact list', () => {
    const e = { ...ev(), ...insurancePatch(ev(), { name: 'Allianz', policy: 'P-99' }) };
    expect(insuranceOf(e)).toMatchObject({ name: 'Allianz', policy: 'P-99' });
    expect(tripCompanies(e).find((c) => c.kind === 'insurance').name).toBe('Allianz');
  });
  it('none saved reads as none, never a made-up one', () => { expect(insuranceOf(ev())).toEqual({ name: '', policy: '' }); });
});

describe('the count the page leads with', () => {
  it('counts what is saved of the two things this section holds', () => {
    expect(arrangementLines(ev())).toMatchObject({ done: 0, of: 2 });
    const e = { ...ev(), ...addGround(ev(), { kind: 'rental', name: 'Hertz' }), ...insurancePatch(ev(), { name: 'Allianz', policy: 'P' }) };
    expect(arrangementLines(e)).toMatchObject({ done: 2, of: 2 });
  });
});

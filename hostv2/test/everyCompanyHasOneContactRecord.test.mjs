// ─── NO EXTRA GOOGLING (owner 12/15/2026: "any company referenced should have links to the source contact info list") ───
// One function, src/lib/companyContacts.js, answers "how do I reach this company" for every company a trip names: the host's typed
// values first, then a small reviewed table of official pages (each with its source URL and the day it was read). Nothing is guessed.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { companyContact, tripCompanies, contactPatch, missingCount, OFFICIAL } from '@app/lib/companyContacts';

const ev = (o = {}) => ({ id: 'e', type: 'Couples Trip', vendors: [], ...o });

describe('companyContact: typed first, then the reviewed table, never a guess', () => {
  it('a typed phone wins over the table and is marked as the host\'s', () => {
    const c = companyContact('Delta', { phone: '(555) 010-0000' });
    expect(c.phone).toBe('(555) 010-0000');
    expect(c.source.phone).toBe('host');
  });
  it('an airline in the table carries its official page and the day it was read', () => {
    const c = companyContact('Delta');
    expect(c.phone).toBe('800-221-1212');
    expect(c.source.phone).toMatch(/^https:\/\/www\.delta\.com\//);
    expect(c.verifiedOn).toBe('2026-12-15');
  });
  it('a company in no table has no phone, no email, no address: nothing is invented', () => {
    const c = companyContact('Harbor Sunset Sail');
    expect([c.website, c.phone, c.email, c.address]).toEqual(['', '', '', '']);
    expect(c.verifiedOn).toBe(null);
  });
  it('every row of the table names the page it was read from, a verified day and a real number', () => {
    for (const r of OFFICIAL) {
      expect(r.source).toMatch(/^https:\/\//);
      expect(r.phone || r.website).toBeTruthy();
      if (r.phone) expect(r.verifiedOn, r.name + ': a phone is only in the table when it was read off the page').toMatch(/^\d{4}-\d\d-\d\d$/);
      expect(JSON.stringify(r)).not.toMatch(/google\.|bing\.|search\?/i);
    }
  });
});

describe('tripCompanies: every company the plan names, once, from the plan', () => {
  const e = ev({
    flights: { options: [{ id: 'f1', airline: 'Delta', total: 600, status: 'chosen' }, { id: 'f2', airline: 'Frontier', total: 300 }] },
    lodging: { hotelName: 'The Harbor Inn', contact: { name: 'Front desk', phone: '843-555-0100', url: 'harborinn.example.com' }, address: '1 Dock St, Charleston, SC' },
    vendors: [{ id: 'v1', name: 'Husk dinner', category: 'Restaurant', website: 'husk.example.com' }, { id: 'v2', name: 'Sunset sail', isInformal: false }],
    airportOptions: [{ code: 'CHS', name: 'Charleston International' }],
    groundTransport: { providers: [{ id: 'g1', kind: 'Rental car', name: 'Hertz' }] },
  });
  const list = tripCompanies(e);
  it('lists the airlines, the stay, the bookings, the airport and the ground provider', () => {
    expect(list.map((c) => c.kind)).toEqual(['airline', 'airline', 'stay', 'booking', 'booking', 'airport', 'ground']);
    expect(list.map((c) => c.name)).toEqual(['Delta', 'Frontier', 'The Harbor Inn', 'Husk dinner', 'Sunset sail', 'Charleston International', 'Hertz']);
  });
  it('the count of what is missing a phone is read from the same list', () => {
    expect(missingCount(list, 'phone')).toBe(list.filter((c) => !c.phone).length);
    expect(missingCount(list, 'phone')).toBeGreaterThan(0);
  });
  it('typing a phone writes to the one record each company already lives in', () => {
    const stay = list.find((c) => c.kind === 'stay');
    expect(stay).toMatchObject({ phone: '843-555-0100', website: 'harborinn.example.com', address: '1 Dock St, Charleston, SC' });   // read where the cockpit saves them
    expect(contactPatch(e, stay, 'phone', '843-555-0199').lodging.contact.phone).toBe('843-555-0199');
    expect(contactPatch(e, stay, 'email', 'a@b.co').lodging.contact.email).toBe('a@b.co');
    expect(contactPatch(e, stay, 'website', 'x.example.com').lodging.contact.url).toBe('x.example.com');
    const v = list.find((c) => c.name === 'Sunset sail');
    expect(contactPatch(e, v, 'phone', '555').vendors.find((x) => x.id === 'v2').phone).toBe('555');
    const a = list.find((c) => c.name === 'Frontier');
    expect(contactPatch(e, a, 'email', 'a@b.co').flights.contacts.frontier.email).toBe('a@b.co');
    const g = list.find((c) => c.kind === 'ground');
    expect(contactPatch(e, g, 'phone', '555').groundTransport.providers[0].phone).toBe('555');
  });
  it('a plan with no trip things names no company', () => { expect(tripCompanies(ev())).toEqual([]); });
});

describe('no surface formats a company\'s contact on its own', () => {
  const SRC = path.join(__dirname, '..', 'src');
  it('airlineSite (the old second table) reads the one table', () => {
    const t = fs.readFileSync(path.join(__dirname, '..', '..', 'src', 'lib', 'contactLinks.js'), 'utf8');
    expect(t).not.toMatch(/AIRLINE_SITES\s*=\s*Object\.freeze/);
    expect(t).toContain('companyContacts');
  });
  it('the trip bookings page draws the shared block, not its own list', () => {
    const t = fs.readFileSync(path.join(SRC, 'TripBookings.jsx'), 'utf8');
    expect(t).toContain('CompanyContacts');
    expect(t).not.toContain('tb-contacts');
  });
});

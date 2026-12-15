// F-R4-2 (dead-ends audit R4) and the hero re-score of 6322a30bf (item 1): with a vendor conflict or a catering count open, the strip said
// "Plan parts 9 of 9". The Vendors part read only the vendor rows' status, never the two asks the hero ranks first. One source: the ledger
// reads the same raiser (surfaceRegistry 'vendor-conflicts') and the same drift rule (confirmedCovers.cateringDriftVendor) the hero reads.
import { deriveEventPhaseProgress } from '../phaseProgress';
import { planPartsProgress } from '../planProgress';
import { SURFACES } from '../surfaceRegistry';
import { cateringDriftVendor } from '../confirmedCovers';

const iso = (days) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + days); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const guest = (n, over) => ({ id: 'g' + n, name: 'Guest Number' + n, email: `g${n}@example.com`, rsvp: 'Yes', table: 'T1', ...over });
const vend = (id, category, status, extra = {}) => ({ id, name: 'Test ' + category, category, status, email: id + '@example.com', coiStatus: 'n/a', ...extra });
const base = (over = {}) => ({ id: 'e-v', type: 'Cookout', name: 'Cookout', date: iso(20), venue: 'Elm Court Hall', venueAddress: '42 Elm Ct, Springfield, VA 22150', guestMode: 'list',
  guests: [1, 2, 3, 4, 5, 6, 7, 8].map((n) => guest(n)), timeline: [], budget: [], ...over });
const part = (ev, id) => planPartsProgress(deriveEventPhaseProgress(ev, new Date())).parts.find((p) => p.id === id);
const CONFLICT = base({ vendors: [vend('v1', 'Venue', 'Booked', { arrivalTime: '15:00' }), vend('v2', 'DJ', 'Booked', { arrivalTime: '13:00' })] });
const CATER = base({ catererCount: 30, vendors: [vend('v1', 'Catering', 'Booked')] });
const CLEAN = base({ vendors: [vend('v1', 'Venue', 'Booked', { arrivalTime: '13:00' }), vend('v2', 'DJ', 'Booked', { arrivalTime: '15:00' })] });

describe('the Vendors part is not handled while its own asks are open', () => {
  test('premise: the seeds raise the conflict, the catering drift, and neither', () => {
    const conflicts = (ev) => SURFACES.find((s) => s.id === 'vendor-conflicts').raise(ev).length;
    expect(conflicts(CONFLICT)).toBeGreaterThan(0);
    expect(cateringDriftVendor(CATER)).not.toBeNull();
    expect(conflicts(CLEAN)).toBe(0);
    expect(cateringDriftVendor(CLEAN)).toBeNull();
  });
  test('an open vendor conflict keeps the Vendors part open', () => { expect(part(CONFLICT, 'vendors').handled).toBe(false); });
  test('an open catering count keeps the Vendors part open, routed to the caterer', () => {
    const p = part(CATER, 'vendors');
    expect(p.handled).toBe(false);
    expect(p.route).toEqual({ tab: 'Vendors', vendorId: 'v1' });
  });
  test('with neither ask open the part is handled, as before', () => { expect(part(CLEAN, 'vendors').handled).toBe(true); });
});

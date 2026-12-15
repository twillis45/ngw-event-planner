// Round-4 seed library: everything round 3 had, plus seeds that SUPPRESS the asks that outrank the four never-triggered ones
// (food calls answered, shopping timeline pre-completed, dates moved), so each ask is the hero. Made-up plans (@example.com); local e2e build only.
import { SEEDS as R3, quiet, guests, guest, addDays, TODAY } from './zzR3Seeds.mjs';
export { quiet, guests, guest, addDays, TODAY };
const vend = (id, category, status, extra = {}) => ({ id, name: 'Test ' + category, category, status, email: id + '@example.com', coiStatus: 'n/a', ...extra });
export const SEEDS = {
  ...R3,
  // CATERING: the shell's category is 'Catering' (round 3 used 'Caterer', which never matched), booked, and the caterer's count differs from the 8 confirmed.
  'r4-catering-count': { ev: () => quiet({ catererCount: 30, vendors: [vend('v1', 'Catering', 'Booked', { name: 'Test Caterer' })] }) },
  'r4-conflict': { ev: () => quiet({ vendors: [vend('v1', 'Venue', 'Booked', { name: 'Test Venue', arrivalTime: '15:00' }), vend('v2', 'DJ', 'Booked', { name: 'Test DJ', arrivalTime: '13:00' })] }) },
  'r4-vendor-confirm': { ev: () => quiet({ vendors: [vend('v1', 'Catering', 'Inquired', { name: 'Test Caterer' })] }) },
  'r4-reconfirm': { ev: () => quiet({ vendors: [vend('v1', 'Photography', 'Booked', { name: 'Test Photographer' })] }) },
  // Booked but not confirmed ('Contracted'): the one vendor gating readiness, so the board's own ruling lets the confirm ask lead.
  'r4-vendor-confirm-gating': { ev: () => quiet({ vendors: [vend('v1', 'Catering', 'Contracted', { name: 'Test Caterer' })] }) },
  // A trip has no shopping list, so nothing outranks the 72-hour reconfirm inside the window.
  'r4-reconfirm-trip': { ev: () => quiet({ type: 'Couples Trip', name: 'Couples Trip', vendors: [vend('v1', 'Photography', 'Booked', { name: 'Test Photographer' })] }) },
  // FLIGHTS: a destination plan whose guest lands the day after it starts (travelPlan.air.conflicts raises it).
  'r4-flights-late': { ev: () => { const e = quiet({ type: 'Group Trip', name: 'Girls Trip', venueCity: 'Cancun', venueCountry: 'Mexico', isDestination: true, guestsStayOvernight: true, endDate: addDays(TODAY, 24), totalBudget: 3000 }); e.foodChoices = { ...e.foodChoices, dest_lodging: 'Guests book on their own', dest_transport: 'No, guests self-manage', dest_health: 'No', dest_travelmix: 'Most guests are traveling', money_plan: 'Everyone pays a deposit before anything is booked', split_rule: 'Evenly — everyone pays the same share', travel_booking: 'Everyone books their own flight or drive', golf: 'No golf on this trip' }; e.guests = guests(4, 'Yes', { table: 1 }).map((g, i) => ({ ...g, travel: { lodging: { status: 'booked' }, ...(i === 0 ? { air: { arriveDate: addDays(TODAY, 21), departDate: addDays(TODAY, 24) } } : {}) } })); return e; } },
  'r4-flights': { ev: () => quiet({ type: 'Couples Trip', name: 'Couples Trip', venueCity: 'Cancun', venueCountry: 'Mexico', isDestination: true, guests: [], guestMode: 'count', guestEstimate: 2, endDate: addDays(TODAY, 24), totalBudget: 3000 }) },
  'r4-travel-in': { ev: () => quiet({ type: 'Reunion', name: 'Reunion' }) },
  'r4-rain': { ev: () => quiet({ rainPlan: '' }) },
  'r4-diet': { ev: () => quiet({ dietaryNoted: false }) },
  'r4-insurance': { ev: () => quiet({ vendors: [vend('v1', 'Photography', 'Booked', { name: 'Test Photographer', coiStatus: '' })] }) },
};

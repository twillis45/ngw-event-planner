// Seed library for the round-3 dead-ends audit: made-up plans (@example.com), local e2e build only.
const pad = (n) => String(n).padStart(2, '0');
export const addDays = (iso, n) => { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
export const TODAY = '2026-12-14';
export const guest = (n, rsvp, extra = {}) => ({ id: 'g' + n, name: 'Guest Number' + n, rsvp, email: 'g' + n + '@example.com', ...extra });
export const guests = (n, rsvp, extra) => Array.from({ length: n }, (_, i) => guest(i, rsvp, extra));
// A cookout with every ordinary question answered, so the hero has nothing else to ask. A seed mutates one thing.
export const quiet = (over = {}) => ({
  id: 'r3-' + Math.random().toString(36).slice(2, 8), name: 'Todd’s Winter Cookout', type: 'Cookout', createdAt: '2026-10-01', date: addDays(TODAY, 20), startTime: '15:00', startTimeSource: 'host',
  venue: 'Elm Court Hall', venueAddress: '42 Elm Ct, Springfield, VA 22150', venueConfirmed: true, guestMode: 'list', guestEstimate: 8, guestCountSource: 'host',
  guests: guests(8, 'Yes', { table: 1 }), vendors: [], budget: [], timeline: [], totalBudget: 1200, dietaryNoted: true, rainPlan: 'Move it indoors', must_have_moment: 'The toast',
  foodChoices: { fire_type: 'Charcoal grill', grill_master: 'Host grills', cooking_model: 'Host cooks everything', drinks: 'Red drink + soda + water (family-friendly)', music: 'Curated playlist + good speaker', game_day: 'No — cookout only', shade_seating: 'Existing patio/yard shade' },
  ...over,
});
const vend = (id, category, status, extra = {}) => ({ id, name: 'Test ' + category, category, status, email: id + '@example.com', coiStatus: 'n/a', ...extra });
// name -> { ev: mutate(base), days: lead to the event, note }
export const SEEDS = {
  'seat-unseated':   { ev: () => quiet({ guests: guests(8, 'Yes') }) },
  'seat-one':        { ev: () => quiet({ guests: [...guests(7, 'Yes', { table: 1 }), guest(7, 'Yes')] }) },
  'seated-all':      { ev: () => quiet() },
  'rsvp-chase':      { ev: () => quiet({ guests: guests(8, 'Pending', { invitedAt: '2026-12-01T10:00:00Z' }), rsvpDeadline: addDays(TODAY, -2) }) },
  'rsvp-chase-soon': { ev: () => quiet({ guests: guests(8, 'Pending', { invitedAt: '2026-12-01T10:00:00Z' }), rsvpDeadline: addDays(TODAY, 2) }) },
  'unconfirmed':     { ev: () => quiet({ guests: guests(8, 'Maybe') }) },
  'vendor-unbooked-wedding': { ev: () => quiet({ type: 'Wedding', name: 'Wedding', vendors: [vend('v1', 'Caterer', 'Shortlisted')] }) },
  'vendor-unbooked-gala':    { ev: () => quiet({ type: 'Gala', name: 'Gala', vendors: [vend('v1', 'Caterer', 'Shortlisted')] }) },
  'vendor-unbooked-conf':    { ev: () => quiet({ type: 'Conference', name: 'Conference', vendors: [vend('v1', 'Caterer', 'Shortlisted')] }) },
  'vendor-confirm':  { ev: () => quiet({ vendors: [vend('v1', 'Caterer', 'Inquired')] }) },
  'vendor-unpaid':   { ev: () => quiet({ vendors: [vend('v1', 'Caterer', 'Booked', { cost: 2000, payDueDate: addDays(TODAY, -3), balancePaid: false })] }) },
  'vendor-coi':      { ev: () => quiet({ vendors: [vend('v1', 'Venue', 'Booked', { coiStatus: 'requested' })] }) },
  'vendor-reconfirm':{ ev: () => quiet({ vendors: [vend('v1', 'Caterer', 'Booked')] }) },
  'conflict':        { ev: () => quiet({ vendors: [vend('v1', 'Venue', 'Booked', { arrivalTime: '15:00' }), vend('v2', 'DJ', 'Booked', { arrivalTime: '13:00' })] }) },
  'catering-count':  { ev: () => quiet({ catererCount: 30, vendors: [vend('v1', 'Caterer', 'Booked')] }) },
  'budget-over':     { ev: () => quiet({ totalBudget: 300, budget: [{ id: 'b1', item: 'Food', amount: 900, paid: false }, { id: 'b2', item: 'Rentals', amount: 400, paid: false }] }) },
  'lodging':         { ev: () => quiet({ type: 'Group Trip', name: 'Girls Trip', venueCity: 'Cancun', venueCountry: 'Mexico', isDestination: true, guestsStayOvernight: true, endDate: addDays(TODAY, 24) }) },
  'flights':         { ev: () => quiet({ type: 'Couples Trip', name: 'Couples Trip', venueCity: 'Cancun', venueCountry: 'Mexico', isDestination: true, guests: [], guestMode: 'count', guestEstimate: 2, endDate: addDays(TODAY, 24) }) },
  'wedding-plain':   { ev: () => quiet({ type: 'Wedding', name: 'Wedding' }) },
  'birthday-plain':  { ev: () => quiet({ type: 'Birthday', name: 'Birthday' }) },
  'retreat-plain':   { ev: () => quiet({ type: 'Team Retreat', name: 'Team Retreat' }) },
};

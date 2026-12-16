// ─── Demo seed/reset tooling (D-2 §3/§9) ──────────────────────────────────────
// The 3-minute flagship demo needs staged BEFORE-states and a reset a human can
// run between demos without SQL and without polluting real data.
//
// RESET STRATEGY — delete + reseed, never repair-in-place: every seed mints
// FRESH ids (event, vendors), so the demo's vendor-brief link is a brand-new
// server code with zero confirmation rows. The previous demo's code opaquely
// 404s the moment its event row is deleted (live-proven behavior), so no
// backend cleanup is ever needed. The old event is removed through the app's
// normal delete path (cloud sync included).
//
// BEFORE-STATES staged (the demo script's beats, docs/FLAGSHIP_DEMO_AND_PRICING_D2.md):
//   beat 2  — exactly one needs-attention item (the VFW insurance certificate)
//             plus the "Set your budget" next step (budget deliberately unset)
//   beat 3  — caterer with contact, arrival time, a briefNote, and ROS cues so
//             the shared brief has a schedule to show
//   beat 5+ — caterer pre-Confirmed (Contracted) with EMPTY on-site fields so
//             "Save on-site contact" and "Mark confirmed" both light up
//
// All vendors are real-feeling DMV names (never "Vendor A") per the flagship
// standard.

import { localISO } from './dates';

// 'demoqa-' — NOT 'demo-': the app's own sample seeds use demo-* ids
// (e.g. 'demo-jun' Juneteenth Cookout) and the reset must never touch them.
export const DEMO_ID_PREFIX = 'demoqa-';

export const isDemoEvent = (e) =>
  !!(e && typeof e.id === 'string' && e.id.startsWith(DEMO_ID_PREFIX));

// QA fixtures ("Test — Cookout (day of)" …, hostv2/src/eventPool.js) are QA
// chrome: they LIST only while the demo tools are armed. Listing only — they
// still resolve by id, which is how the e2e specs and QA deep links reach them.
export const QA_FIXTURE_PREFIX = 'test-';

export const isQaFixture = (e) =>
  !!(e && typeof e.id === 'string' && e.id.startsWith(QA_FIXTURE_PREFIX));

export const listedSamples = (samples, demoToolsOn) =>
  (demoToolsOn ? samples : samples.filter((e) => !isQaFixture(e)));

// Deterministic given (now); ids carry a run suffix so every seed is a fresh
// identity (fresh vendor ids → fresh brief codes → clean confirmation state).
export function buildDemoEvent(now = Date.now()) {
  const run = now.toString(36);
  const id = `${DEMO_ID_PREFIX}${run}`;
  const vid = (slug) => `${id}-${slug}`;
  const date = new Date(now + 84 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10); // ~12 weeks out

  const catererName = 'Capital Rotisserie Catering — Silver Spring, MD';
  return {
    id,
    recordKind: 'host_event',
    name: '30-Year United States Army Retirement Celebration at the VFW',
    type: 'Retirement Party',
    date,
    timeOfDay: 'Afternoon',
    venueKind: 'venue',
    venue: 'VFW Post 3150 — Alexandria, VA',
    guestMode: 'count',
    guestCount: 120,
    guestEstimate: 120,
    guests: [],
    budget: [],           // budget deliberately UNSET → the "Set your budget" beat
    // One helper with one job (owner's demo, 11/16/2026: "No helpers yet", so
    // the helper link — "Send Renee their job" / "Mark Renee Carter confirmed" —
    // had nothing to show). Synthetic name.
    timeline: [
      { id: vid('t-shadowbox'), task: 'Bring the shadow box and flag case', owner: 'Renee Carter', week: 'Week of' },
    ],
    vendors: [
      {
        id: vid('venue'), name: 'VFW Post 3150 — Alexandria, VA', category: 'Venue',
        status: 'Booked', coiStatus: 'required',                  // beat 2: the one needs-attention item
        contactName: 'Post Quartermaster', arrivalTime: '',
      },
      {
        id: vid('caterer'), name: catererName, category: 'Catering',
        status: 'Contracted', contractSigned: true,               // pre-Confirmed: host action available
        contactName: 'Dana Whitfield', arrivalTime: '14:30',
        briefNote: 'Load in through the side gate; buffet tables ready by 3 PM.',
        onSiteContactName: '', onSitePhone: '',                    // empty → "Save on-site contact" lights up
      },
      { id: vid('photo'),  name: 'Anacostia Frame & Film Co. — Washington, DC', category: 'Photography', status: 'Contracted', contactName: 'Marcus Bell' },
      { id: vid('dj'),     name: 'Beltway Sound Collective — Arlington, VA',    category: 'DJ',          status: 'Quoted' },
      { id: vid('rental'), name: 'Old Town Tent & Party Rentals — Alexandria, VA', category: 'Rentals',  status: 'Quoted' },
      { id: vid('honor'),  name: 'Commonwealth Honor Guard Services — Fairfax, VA', category: 'Recognition Ceremony', status: 'Considering' },
    ],
    // ROS cues assigned to the caterer so the shared brief carries a schedule.
    ros: [
      { id: vid('ros1'), time: '14:30', segment: 'Caterer load-in', location: 'Side gate', notes: 'Ask for the post quartermaster', vendorName: catererName },
      { id: vid('ros2'), time: '15:45', segment: 'Buffet set + tasting check', location: 'Main hall', vendorName: catererName },
      { id: vid('ros3'), time: '17:00', segment: 'Dinner service opens', location: 'Main hall', vendorName: catererName },
    ],
  };
}

// ─── TRIP SAMPLES (owner 12/15/2026: "inject a sample that will show lodging and trips") ───────────────────────────────
// Two made-up trips ride along with the Retirement Party so one tap of Seed shows lodging and trips end to end. Samples only:
//   - every id starts 'demoqa-', so passGate never counts them and withDemoRemoved removes them with the rest;
//   - flights, rides, cover and stays are TYPED values: no lookup, no price from anywhere, nothing collected;
//   - the only phones that appear are the ones lib/companyContacts verified (Delta, Frontier, Amtrak); every other company
//     carries no phone, so the surfaces show "Add a phone" honestly.
// The Couples Trip sits at "Go look" (no stay yet); the Group Trip's stay is booked, with a typed share and deposit.
const dayOut = (now, n) => { const d = new Date(now); d.setDate(d.getDate() + n); return localISO(d); };

export function buildDemoTrips(now = Date.now()) {
  const run = now.toString(36);
  const group = `${DEMO_ID_PREFIX}${run}-group`;
  const couples = `${DEMO_ID_PREFIX}${run}-couples`;
  const base = { recordKind: 'host_event', isDestination: true, guestCountSource: 'host', hostName: 'Pat Example', guests: [], timeline: [], createdAt: new Date(now).toISOString() };
  return [
    {
      ...base, id: couples, name: 'Anniversary in Charleston', type: 'Couples Trip',
      venueCity: 'Charleston', venueState: 'SC',
      date: dayOut(now, 72), endDate: dayOut(now, 76),
      guestMode: 'count', guestEstimate: 2, guestCount: 2, totalBudget: 3000,
      budget: [],
      // No lodging record yet: the stay is at "Go look".
      flights: { from: 'IAD', airports: [{ code: 'CHS', name: 'Charleston Intl' }], options: [{ id: `${couples}-f1`, airline: 'Delta', total: 640, status: 'chosen' }, { id: `${couples}-f2`, airline: 'Frontier', total: 410 }] },
      groundTransport: { providers: [{ id: `${couples}-g1`, kind: 'rental', name: 'Hertz', confirmation: 'H123456', when: 'Arrive Thursday' }, { id: `${couples}-g2`, kind: 'train', name: 'Amtrak', confirmation: 'AMT-4821', when: 'Return Monday' }] },
      insurance: { name: 'Allianz Travel', policy: 'P-99' },
      vendors: [{ id: `${couples}-v1`, name: 'Husk dinner', category: 'Restaurant', status: 'Booked' }, { id: `${couples}-v2`, name: 'Harbor sunset sail', category: 'Activity', status: 'Inquired' }],
    },
    {
      ...base, id: group, name: 'Nashville Weekend', type: 'Group Trip',
      venue: 'Nashville, TN', venueCity: 'Nashville', venueState: 'TN',   // venueCity: "Is anyone traveling in?" is answered yes
      date: dayOut(now, 63), endDate: dayOut(now, 66),
      guestMode: 'count', guestEstimate: 8, guestCount: 8, totalBudget: 4800,
      budget: [{ id: 'trip-stay', category: 'The stay', budgeted: 3200, actual: 0 }],
      lodgingOptions: [{ id: `${group}-o1`, label: 'Lakeside House', url: 'https://www.airbnb.com/rooms/20421338', sleeps: 10, totalPrice: 3200, fees: 0, status: 'chosen' }],
      // Booked: a name typed off the confirmation, the total, a typed deposit each and a pay-by day. Nothing is collected here.
      lodging: { hotelName: 'Lakeside House', url: 'https://www.airbnb.com/rooms/20421338', from: 'typed off the confirmation', code: 'CONF-12345', bookingCode: 'CONF-12345', totalCost: 3200, depositEach: 100, payBy: dayOut(now, 30) },
      flights: { from: 'IAD', airports: [{ code: 'BNA', name: 'Nashville Intl' }], options: [{ id: `${group}-f1`, airline: 'Frontier', total: 380, status: 'chosen' }, { id: `${group}-f2`, airline: 'Delta', total: 450 }] },
      groundTransport: { providers: [{ id: `${group}-g1`, kind: 'transfer', name: 'Music City Shuttle', confirmation: 'MCS-310', when: 'Airport to the house, Friday' }, { id: `${group}-g2`, kind: 'train', name: 'Amtrak', confirmation: 'AMT-9077', when: 'Those coming from the north' }] },
      insurance: { name: 'Allianz Travel', policy: 'G-204' },
      vendors: [{ id: `${group}-v1`, name: 'Pinewood Social bowling', category: 'Activity', status: 'Booked' }, { id: `${group}-v2`, name: 'Biscuit Love brunch', category: 'Restaurant', status: 'Inquired' }],
    },
  ];
}

// Every sample, landing event LAST (the Couples Trip): both shells open the last-seeded sample.
export const buildDemoSamples = (now = Date.now()) => [buildDemoEvent(now), ...buildDemoTrips(now).reverse()];

// Pure list transforms — the caller owns persistence (setEvents in App).
// `removed` is ONLY ever ids that isDemoEvent matched: the 'demoqa-' prefix is the whole fence around a real event.
export function withDemoSeeded(events, now = Date.now()) {
  const cleared = (events || []).filter((e) => !isDemoEvent(e));
  return { events: [...cleared, ...buildDemoSamples(now)], removed: (events || []).filter(isDemoEvent).map((e) => e.id) };
}

export function withDemoRemoved(events) {
  return { events: (events || []).filter((e) => !isDemoEvent(e)), removed: (events || []).filter(isDemoEvent).map((e) => e.id) };
}

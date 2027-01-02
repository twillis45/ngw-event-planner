// THE PLACE RULE (wave 3 batch 5, W6/W7/SP4): what a plan holds depends on where it is. ONE reader of the place
// (`placeSetting`, over venueFor) and ONE stamp on the playbook rows (`withPlaceRule`). The stamp is `atPlace` on the row, kept beside the authored whenChoice;
// every list reads both through playbooks `rowShown`. A place whose kind is not
// known changes nothing: it is asked on the venue page, never guessed.
import { venueFor, isTripEvent } from './venueFor';
import { isSmallTrip } from './cvbIntel';
import { guestNeedsFor, guestAccessText } from './accessNeeds';
import { isSolemnEvent } from './solemn';

// Answers that say what kind of place it is, before any place is named (owner, 1/2/2027).
const PICK_KINDS = Object.freeze({
  Repast: { id: 'place', kinds: { 'Church fellowship hall': 'hall', 'A family home': 'home', 'A restaurant or banquet room': 'restaurant' } },
  'Get-Together': { id: 'shade', kinds: { 'Park shelter': 'park' } },
  'The Cookout': { id: 'shade_seating', kinds: { 'Reserve a park shelter': 'park' } },
  'Gender Reveal': { id: 'venue', kinds: { 'Park / open space': 'park' } },
});
// Answers that mean a space that is not hers, with no kind to name: ask when she can get in (owner, 1/2/2027).
const ASKS_ACCESS = Object.freeze({ 'Fish Fry': ['cooklocation', 'Church lot / pavilion'], 'Day Party': ['venue', 'Rented outdoor space'] });
const saidRentedSpace = (ev) => { const a = ASKS_ACCESS[ev.type]; return !!a && (ev.foodChoices || {})[a[0]] === a[1]; };

/** 'home' | 'restaurant' | 'bar' | 'hotel' | 'hall' | 'park' (a public one) | null when not known, or on a trip. */
export function placeSetting(event) {
  if (!event || isTripEvent(event)) return null;
  const v = venueFor(event);
  if (v.isHome) return 'home';
  if (v.isPublic) return 'park';
  // Her answer to a playbook's own "home or a restaurant?" question, before any place is named.
  const said = String((event.foodChoices || {}).venue || '');
  if (!v.placeKind && said === 'Restaurant private room') return 'restaurant';
  if (!v.placeKind && said === 'Hotel event room') return 'hotel';
  const named = PICK_KINDS[event.type];
  const kind = !v.isSet && named && named.kinds[(event.foodChoices || {})[named.id]];
  if (kind) return kind;
  return ['restaurant', 'bar', 'hotel', 'hall'].includes(v.placeKind) ? v.placeKind : null;
}

// What the house does: at a restaurant or a hotel all of it; at a bar the same for drinks and cleanup, not the food.
const HOUSE_FEEDS = Object.freeze(['restaurant', 'hotel']);
const HOUSE_RUNS = Object.freeze([...HOUSE_FEEDS, 'bar']);
export const houseRunsRoom = (event) => HOUSE_RUNS.includes(placeSetting(event));

export function placeAllows(event, atPlace) {
  if (!atPlace) return true;
  if (Array.isArray(atPlace)) return atPlace.every((a) => placeAllows(event, a));
  const at = placeSetting(event);
  if (atPlace === 'own-work') return !HOUSE_RUNS.includes(at);
  if (atPlace === 'own-food') return !HOUSE_FEEDS.includes(at);
  if (atPlace === 'not-home') return at !== 'home';
  // "If you are renting a room" and the like: off where the place is already a restaurant, a hotel, a bar or a park.
  if (atPlace === 'hiring-a-room') return at === null || at === 'home' || at === 'hall';
  if (atPlace === 'group') return !isSmallTrip(event);
  if (atPlace === 'house') return HOUSE_RUNS.includes(at);
  return true;
}

// Only the plans a host runs herself. A wedding, a gala or a conference is at a venue by nature and keeps its rows.
const HOSTED = /^(host_driven|home_hosted)$/;
// A line about someone's safety is never taken off by the place.
const SAFETY = /chok|safe rides?|rides? home|sober|designated driver|allerg|epinephrine|\b911\b|water watcher|curfew/i;
const OWN_WORK = /\b(cook|bake|fry|grill|marinate|brine|thaw|baste|prep|chill|ice\b|coolers?|trash|recycling|leftovers|clean ?up|clear|pack|to-go|set ?up|station|set the table|decorat|hang|balloons|food out|drinks? out|serve food|paper goods|plates|dishwasher|sink\b|fridge|oven|freezer|dishes|steam|boil|melt|tables? papered|cups|napkins|disposables|propane|charcoal|burner|make-ahead|snack|shop|store run|pick up the food)/i;
const PROGRAM = /\b(cake|song|toasts?|gifts?|speech|blessing|slideshow)\b/i;
const VENUE_ONLY = /renting a room|\btour(?:,| and)? ?(?:compare )?venues?\b|\btour venue|\btour, compare|venue walk-?through/i;
const HUNTS = /\btour(?:,| and)? ?(?:and )?(?:compare )?(?:venues?|venue\/hall)|\btour, compare|\btour\/shortlist|^(?:book|find|reserve) (?:a|the|your) (?:venue|hall|space|party room)\b/i;
const AFTER = /^T0?\s*\+\s*\d+\s*d/i;
const KEEP_BUY = /\b(cake|cupcakes?|candles?|lighter)\b/i;
const HOUSE_SUPPLIES = /plates|\bcups\b|glass|flutes|napkins|cutlery|forks|utensils|tablecloth|table covers|linens|paper (goods|towels)|disposable|dish soap|sponges|containers|\bfoil\b|wipes|trash|cleanup|charcoal|propane|\bice\b|cooler/i;
const HOUSE_HIRE = /cater|\bfood\b|\bbar\b|bartend|rental|server|clean/i;
const ROOM_HIRE = /^(venue|restaurant)\b/i;

function tag(row, atPlace) {
  // `keptAnywhere`: a row the owner keeps at every kind of place (the repast's to-go plates, 1/2/2027).
  if (!atPlace || row.keptAnywhere) return row;
  return { ...row, atPlace };
}

function stepTag(t) {
  const text = String(t.label || '');
  if (VENUE_ONLY.test(text)) return 'hiring-a-room';
  if (AFTER.test(String(t.when || '')) || SAFETY.test(text)) return null;
  // A row that also holds her thank-yous or the gift list stays: taking it off would lose those.
  if (/thank|gift/i.test(text)) return null;
  const phase = String(t.phase || '');
  // A run that buys drinks or paper goods is the house's at a bar too.
  if (phase === 'shopping' && /drinks|paper goods/i.test(text)) return 'own-work';
  if (phase === 'food' || phase === 'shopping') return /^(cake|candles)\b/i.test(text) ? null : 'own-food';
  if (phase === 'setup' || phase === 'beverage' || phase === 'cleanup') return 'own-work';
  return OWN_WORK.test(text) && !/^(send|invite|chase|lock|collect|confirm)/i.test(text) ? 'own-work' : null;
}
function buyTag(p) {
  const name = String(p.item || '');
  if (KEEP_BUY.test(name)) return null;
  if (p.category === 'food') return 'own-food';
  if (['beverage', 'cleanup', 'rental', 'supplies'].includes(p.category)) return 'own-work';
  return HOUSE_SUPPLIES.test(name) ? 'own-work' : null;
}
function cueTag(e) {
  const text = String((e && (e.what != null ? e.what : e.do)) || '');
  if (SAFETY.test(text) || PROGRAM.test(text)) return null;
  return OWN_WORK.test(text) ? 'own-work' : null;
}
function riskTag(r) {
  const text = `${r.id} ${r.trigger || ''} ${r.mitigation || ''}`;
  if (SAFETY.test(text) || /cake/i.test(r.trigger || '')) return null;
  return /\bice\b|drinks? run|food|cleanup|trash|leftover|run(s)? out|grill|thaw|cook|setup|set-up/i.test(text) ? 'own-work' : null;
}

// A park step is left out where the plan already has its own (W7: each once), read from the step's words.
// (A raffle's, a liquor or a noise permit is another thing.)
const spotPermit = (label) => /\b(reservation|special-use) permit\b|\bvenue office\b.*\bpermit\b/i.test(label);
const OWN = Object.freeze({
  permitAsked: spotPermit,
  permitFiled: (label) => /^(submit|apply|file)\b/i.test(label) && spotPermit(label),
  restrooms: (label) => /^(confirm|check)( the)? restrooms\b/i.test(label),
});
// The other way round, where her answer settles it: "no permit needed" takes a permit filing off.
export function stepStandsDownAtPlace(event, task) {
  if (placeSetting(event) !== 'park') return false;
  return event.permitChecked === false && OWN.permitFiled(String((task && task.label) || ''));
}

// ── THE STEPS A PLACE NEEDS (W7, W18, W20; words approved 12/31/2026, WORDING.md part 2). The days are ours. ──
const AT_TABLE = Object.freeze(['restaurant', 'hotel', 'bar']);
const FINAL_COUNT = /(final count|final number|head ?count|guarantee)[^.;]{0,60}\b(venue|restaurant|caterer|hall|hotel)|\b(venue|restaurant|hall|hotel)\b[^.;]{0,60}(final count|head ?count|the count)/i;
export const PLACE_STEPS = Object.freeze([
  { id: 'pl_reserve', at: AT_TABLE, when: 'T-14d', beforeInvites: true, facts: ['venue-booked'], label: 'Reserve the table — Give the date, the time and your count. Ask for a private room if you want one.' },
  { id: 'pl_menu', at: AT_TABLE, when: 'T-14d', beforeInvites: true, label: 'Ask about a set menu and a minimum — Some places ask for one or both. Get the price and the cancellation terms in writing.' },
  { id: 'pl_barfood', at: ['bar'], when: 'T-14d', label: 'Ask what food they serve — If they have none, ask if you can bring it in.' },
  { id: 'pl_cake', at: AT_TABLE, when: 'T-7d', cake: true, party: true, label: 'Ask if you can bring a cake — Ask if there is a fee, and who cuts it.' },
  { id: 'pl_allergy', at: AT_TABLE, when: 'T-7d', label: 'Tell them about allergies — Send the list to the restaurant, not only to the server.' },
  { id: 'pl_count', at: ['restaurant', 'hotel', 'bar', 'hall'], when: 'T-7d', finalCount: true, label: 'Give {place} the final count — Ask which day they need it.' },
  { id: 'pl_decor', at: AT_TABLE, when: 'T-2d', party: true, label: 'Bring your decorations — Ask first what you can put up, and when you can get in.' },
  { id: 'pl_includes', at: ['hall'], when: 'T-21d', label: 'Ask what the hall includes — Tables, chairs, linens, kitchen, trash and cleanup.' },
  // (A meal of mourning brings no decorations, whose row asks this at a table; it is asked in the hall's words.)
  { id: 'pl_access', at: ['hall', ...AT_TABLE, null], when: 'T-7d', asks: (ev) => { const at = placeSetting(ev); return at === null ? saidRentedSpace(ev) : at === 'hall' || isSolemnEvent(ev); }, label: 'Ask when you can get in — And when everything has to be out.' },
  { id: 'pl_bill', at: AT_TABLE, when: 'T0 +3h', label: 'Settle the bill and the tip — Ask if a service charge is already on it.' },
  { id: 'pl_balance', at: ['hall'], when: 'T0 +3h', label: 'Settle the balance and the tip — Ask if a service charge is already on it.' },
  { id: 'pl_permit_ask', at: ['park'], when: 'T-30d', own: OWN.permitAsked, anyPlan: true, asks: (ev) => ev.permitChecked == null, label: 'Ask if you need a permit — Call the parks office. Each city sets its own rule.' },
  { id: 'pl_permit', at: ['park'], when: 'T-30d', own: OWN.permitFiled, anyPlan: true, asks: (ev) => ev.permitChecked === true, label: 'Apply for the permit — Ask for the deadline, and keep a copy with you that day.' },
  { id: 'pl_restrooms', at: ['park'], when: 'T-7d', own: OWN.restrooms, anyPlan: true, label: 'Check the restrooms — Ask if they are open that day, and how far they are from your spot.' },
  { id: 'pl_rain', at: ['park'], when: 'T-7d', anyPlan: true, facts: ['rain-planned'], label: 'Choose a rain plan — Pick a rain date, or a place indoors.' },
  // "No, there are steps" adds this wherever there is a named place to ask (W18).
  { id: 'pl_wayin', at: ['restaurant', 'hotel', 'bar', 'hall', 'park', null], when: 'T-21d', anyPlan: true, asks: (ev) => ev.venueStepFree === false && venueFor(ev).isSet, label: 'Plan another way in — Ask {place} about a ramp or another door. If there is none, look at a different room or place.' },
]);

// The seated evening's two run-of-show rows (words approved 12/31/2026; the times are ours). Added when read,
// not written into the playbooks, so authored row ids and counts stay as they are.
const EVENING = Object.freeze({
  preparation: [{ rowId: 'arrive-table', when: 'T0 -30m', what: 'Arrive and check the table' }],
  cleanup: [{ rowId: 'settle-bill', when: 'End', what: 'Settle the bill, and gather the gifts', party: true }],
});
export const eveningRows = (event, playbook, kind) => (placeAllows(event, 'house') && HOSTED.test(String((playbook && playbook.family) || ''))
  ? (EVENING[kind] || []).filter((r) => !(r.party && isSolemnEvent(event))) : []);

/** Where each place step's work is done (stepTarget reads this, by id). */
export const PLACE_STEP_TARGETS = Object.freeze(Object.fromEntries([...PLACE_STEPS.map((s) => [s.id, 'venue']),
  ['pl_rain', 'rain'], ['pl_needs', 'guests'], ['pl_bill', 'money'], ['pl_balance', 'money']]));

// A step that sends the RSVP date is the invitation too (a bachelorette's says itinerary).
const INVITATION = /^(send|mail|text)\b.*\b(invit|RSVP[- ]by)|^invit/i;
// A table is asked for before anyone is invited to it: where the plan's invitations go out that early, the day before them.
function whenFor(step, tasks) {
  if (!step.beforeInvites) return step.when;
  const day = (w) => Number((/^T-(\d+)d$/.exec(String(w || '')) || [])[1] || 0);
  // The playbooks' invitation steps, whatever their ids (a reunion's is t-send-invite); a dietary or arrival line is not one.
  const invited = Math.max(0, ...tasks.filter((t) => t && t.target === 'invite' && INVITATION.test(String(t.label || ''))).map((t) => day(t.when)));
  return invited >= day(step.when) ? `T-${invited + 1}d` : step.when;
}

// A home's space card and row (W19): elders only when she said elders, and a way in she never answered is said as not checked.
const saidElders = (ev) => [...(Array.isArray(ev.accessNeeds) ? ev.accessNeeds : []).map((n) => (n && n.phrase) || ''),
  ...(Array.isArray(ev.guests) ? ev.guests : []).map(guestAccessText)].some((t) => /elder/i.test(t));
export const homeSpaceWhy = (event) => `Parking, the path to the yard, the step-free way in${saidElders(event || {}) ? ' for the elders' : ''}.`;
export const homeSpaceSaid = (event) => [String((event && (event.parkingNotes || event.parking)) || '').trim() ? 'Parking' : null,
  event && (event.venueStepFree === true || event.venueStepFree === false) ? 'Step-free way in' : 'Step-free way in: not checked.'].filter(Boolean).join(', ');

/** The place steps this plan owes today, as playbook step rows with the place named. */
export function placeStepsFor(event, playbook) {
  const at = placeSetting(event);
  const hosted = !!playbook && HOSTED.test(String(playbook.family || ''));
  const ev = event || {};
  const tasks = (playbook && playbook.tasks) || [];
  const hasCake = ((playbook && playbook.purchases) || []).some((p) => /\bcake|cupcake/i.test(p.item || ''));
  const counts = tasks.some((t) => FINAL_COUNT.test(String(t.label || '')));
  const name = venueFor(ev).name || 'the venue';
  const needs = guestNeedsFor(ev);
  const needsStep = needs.length
    ? [{ id: 'pl_needs', phase: 'logistics', target: 'guests', facts: [], when: 'T-14d', placeStep: true, label: `Plan for what guests need — ${needs.map((n) => n.step).join(' ')}` }]
    : [];
  // A meal of mourning gets no party rows; a bar or a hotel is called by its name, not "the restaurant".
  const solemn = isSolemnEvent(ev);
  const said = (label) => (at === 'restaurant' ? label : label.replace('the restaurant', name)).replace('{place}', name);
  return needsStep.concat(PLACE_STEPS.filter((s) => (s.anyPlan || hosted) && s.at.includes(at) && (!s.asks || s.asks(ev))
    && (!s.cake || hasCake) && (!s.finalCount || !counts) && !(s.party && solemn) && !(s.own && tasks.some((t) => s.own(String(t.label || '')))))
    .map((s) => ({ id: s.id, phase: 'logistics', target: PLACE_STEP_TARGETS[s.id], facts: s.facts || [], when: whenFor(s, tasks), placeStep: true, label: said(s.label) })));
}

const ENDS = /\bcurfew\b|hard.?out/i;
const placeSaved = (event) => { const v = venueFor(event); return !isTripEvent(event) && !v.isHome && v.isSet; };
// A tour step that is the plan's only ask of when it ends is reworded, not taken off (`endTimeAsk`).
const onlyAsksTheEnd = (task, tasks) => ENDS.test(String(task.label || ''))
  && !tasks.some((o) => o !== task && !HUNTS.test(String(o.label || '')) && ENDS.test(String(o.label || '')));

/** A step that looks for a venue is off once she has one saved (SP4). The caller keeps a finished one. */
export function stepHunts(event, task, tasks = []) {
  if (!task) return false;
  // A step that reserves a hall "(or restaurant)" is done by "Reserve the table" once she has a restaurant.
  if (task.restaurantCovers) return placeSetting(event) === 'restaurant' && venueFor(event).isSet;
  if (!HUNTS.test(String(task.label || '')) || onlyAsksTheEnd(task, tasks)) return false;
  return placeSaved(event);
}

/** What that tour step says once the place is saved (words approved 1/2/2027), or null. */
export function endTimeAsk(event, task, tasks = []) {
  if (!task || !HUNTS.test(String(task.label || '')) || !onlyAsksTheEnd(task, tasks) || !placeSaved(event)) return null;
  return `Ask ${venueFor(event).name || 'the venue'} what time the party has to end — Get the time in writing, with what is included and the cancellation terms.`;
}

/** The meal at a restaurant she runs (words approved 1/2/2027): no figure of ours, she asks the price. Else null. */
export function restaurantMeal(event, playbook) {
  if (placeSetting(event) !== 'restaurant' || !HOSTED.test(String((playbook && playbook.family) || ''))) return null;
  const name = venueFor(event).name || 'the restaurant';
  return {
    title: `The meal at ${name}`,
    ask: `Ask ${name} for a price per person and any minimum. Tax, tip and drinks may be extra.`,
    sub: 'Add the price per person when you have it.',
  };
}

/** The playbook with each row stamped by where it belongs. Home and unknown places read as authored. */
export function withPlaceRule(pb) {
  if (!pb || !HOSTED.test(String(pb.family || ''))) return pb;
  const map = (rows, fn) => (Array.isArray(rows) ? rows.map((r) => (r ? tag(r, fn(r)) : r)) : rows);
  const schedules = pb.schedules
    ? Object.fromEntries(Object.entries(pb.schedules).map(([k, v]) => [k, map(v, cueTag)]))
    : pb.schedules;
  return {
    ...pb,
    tasks: map(pb.tasks, stepTag),
    purchases: map(pb.purchases, buyTag),
    rentalsGap: map(pb.rentalsGap, () => 'own-work'),
    vendors: map(pb.vendors, (v) => (ROOM_HIRE.test(v.category || '') ? ['not-home', 'own-work'] : HOUSE_HIRE.test(v.category || '') ? 'own-work' : null)),
    risks: map(pb.risks, riskTag),
    schedules,
    dayOfChecklist: map(pb.dayOfChecklist, (d) => (SAFETY.test(`${d.label} ${d.detail || ''}`) ? null : OWN_WORK.test(`${d.label} ${d.detail || ''}`) || /food safety|trash/i.test(d.label || '') ? 'own-work' : null)),
  };
}

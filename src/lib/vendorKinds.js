// ─── ONE ROW PER KIND OF HIRE (owner, 12/28/2026) ──────────────────────────
// "Host doesn't need certain info. Rideshare gives too much info and options
// not related to rideshare experience." Every kind of hire has one row here:
// what its card draws, the steps it has, its money and papers, whether
// insurance is ever asked, the time it is asked for and the facts its message
// carries. The card, checklist, Hiring steps, drafts, price hint and maps link
// read the row. `everyVendorKindShowsOnlyItsOwn.test.js` walks every playbook
// role through it.
import { normalizeCategory, questionSetFor } from './vendorAccountability/categoryMatch';
import { isOrderVendor, orderWay } from './orderVendor';

// The parts a card can draw. A row lists the ones that belong to its kind.
export const PERSON_PARTS = ['find', 'name', 'what', 'informal', 'status', 'next', 'reach', 'contact', 'outreach', 'time', 'note', 'surprise', 'details', 'said'];
const PLACE_PARTS = PERSON_PARTS.filter((p) => p !== 'informal' && p !== 'surprise');
const ERRAND_PARTS = ['find', 'name', 'what', 'status', 'next', 'reach', 'note', 'said'];
const PAPER_PARTS = ['name', 'what', 'status', 'next', 'reach', 'note'];
const RIDE_PARTS = ['status', 'rideWho', 'ridePickup', 'time', 'ridePays', 'openApp', 'rideBoard', 'rideLine'];

const FULL_MONEY = ['cost', 'deposit', 'balance', 'payDue'];
const ALL_PAPERS = ['insurance', 'contract', 'promises'];
const SHORT_PAPERS = ['insurance', 'contract'];
export const ARRIVAL_QUESTION = 'What time will you arrive, and what do you need from us to get in?';
// `arrives`: the time is when they turn up at the party, so it can be late. True; false (a hall's get-in time, a
// cleaning, a shuttle's pickup, a table); or 'unlessPickup' for an order, which she may go and collect.
const ARRIVES = { label: 'Arrives', question: ARRIVAL_QUESTION, arrives: true };
const LINKS = [['Open Uber', 'https://m.uber.com/'], ['Open Lyft', 'https://ride.lyft.com/']];

const row = (o) => ({
  card: 'person', fields: PERSON_PARTS, status: 'ladder', time: ARRIVES, money: FULL_MONEY,
  papers: ALL_PAPERS, insurance: 'ifVenueAsks', tells: ['address', 'arrival', 'guestCount'],
  search: undefined, price: true, ...o,
});
const FEEDS = ['address', 'arrival', 'guestCount', 'diet'];

export const VENDOR_KINDS = {
  venue: row({ card: 'place', fields: PLACE_PARTS, papers: ['contract', 'promises'], insurance: 'never', time: { label: 'You can get in', question: 'What time can we get in, and what time do we need to be out?', arrives: false } }),
  caterer: row({ tells: FEEDS }),
  chef: row({ tells: FEEDS }),
  foodtruck: row({ tells: FEEDS }),
  cart: row({ tells: FEEDS }),
  bar: row({ tells: FEEDS }),
  baker: row({ papers: SHORT_PAPERS, time: { label: 'Pickup or delivery', question: 'What time will it be ready or delivered?', arrives: 'unlessPickup' }, tells: FEEDS }),
  photographer: row({}),
  entertainment: row({}),
  florist: row({ time: { label: 'Arrives', question: 'What time will you deliver, and what do you need from us to get in?', arrives: true } }),
  rentals: row({ time: { label: 'Drop-off', question: 'What time will you drop off, and when do you pick up?', arrives: true }, search: 'party rental' }),
  bounce: row({ time: { label: 'Drop-off', question: 'What time will you drop off, and when do you pick up?', arrives: true }, search: 'bounce house rental' }),
  photobooth: row({}),
  hired: row({ time: { label: 'Pickup time', question: 'What time will you pick up, and what time do you bring everyone back?', arrives: false }, search: 'shuttle service' }),
  hair: row({ time: { label: 'Arrives', question: 'What time will you start, and when will the last person be done?', arrives: true } }),
  officiant: row({}),
  av: row({}),
  security: row({}),
  staffing: row({}),
  coordinator: row({}),
  sitter: row({ papers: SHORT_PAPERS, time: { label: 'Arrives', question: 'What time will you arrive?', arrives: true } }),
  cleaner: row({ papers: SHORT_PAPERS, time: { label: 'Cleaning starts', question: 'What time can you come, and how would you like to get in?', arrives: false }, tells: ['address', 'arrival'] }),
  lodging: row({ card: 'place', fields: ERRAND_PARTS, time: null, papers: ['contract'], insurance: 'never', tells: [], price: false }),
  restaurant: row({ card: 'place', fields: [...ERRAND_PARTS, 'contact', 'time'], time: { label: 'Table time', arrives: false }, papers: ['contract'], insurance: 'never', price: false }),
  order: row({ card: 'order', fields: [...ERRAND_PARTS, 'time'], time: { label: 'Pickup or delivery', arrives: 'unlessPickup' }, money: ['cost', 'balance'], papers: [], insurance: 'never', price: false }),
  shop: row({ card: 'order', fields: ERRAND_PARTS, time: null, papers: ['contract'], insurance: 'never', tells: [], price: false }),
  paper: row({ card: 'paper', fields: PAPER_PARTS, time: null, money: ['cost', 'balance', 'payDue'], papers: ['contract'], insurance: 'never', tells: [], price: false, search: null }),
  rides: row({
    name: 'Rides home', card: 'plan', fields: RIDE_PARTS, status: ['Confirmed'],
    time: { label: 'Rides home from', at: 'end' }, money: ['setAside'], papers: [], insurance: 'never',
    tells: ['pickup', 'endTime', 'whoPays'], search: null, price: false, links: LINKS,
  }),
  // Unknown and blank kinds keep the full card: the catch-all promise list is all they have.
  other: row({}),
};

// Whole words only: "content" is no tent, "bushel" is no bus.
const RIDES = /\b(ride ?shares?|rides? home|taxis?|uber|lyft)\b/;
// "van" is the vehicle only as the last word: "Van Gogh Florals" and "ice cream van" are not rides.
const HIRED = /\b(shuttles?|limos?|limousines?|party bus|bus|van (service|rental|hire)|transfers?|car services?)\b|^(?!.*\b(cream|food|coffee) vans?$)(.* )?vans?$/;
const NAMED = [
  ['bounce', /\b(bounce houses?|inflatables?)\b/],
  ['paper', /\b(insurance|permits?|liability rider)\b/],
  ['rides', RIDES],
  ['hired', HIRED],
  ['sitter', /\b(babysit(ter|ters|ting)?|childcare|child care|nanny|sitters?)\b/],
  ['cleaner', /\b(clean(ing|er|ers)|custodial|housekeep(er|ing))\b/],
  ['lodging', /\b(lodging|room block|airbnb|hotel(?! (ballroom|banquet|function room|event space)))\b/],
  ['restaurant', /\b(restaurant|private dining|luncheon room)\b/],
  ['chef', /\bchef\b/],
  ['baker', /\b(bakers?|bakery|cakes?)\b/],
];
const BY_QUESTIONS = {
  venue: 'venue', caterer: 'caterer', cart: 'cart', foodtruck: 'foodtruck', bar: 'bar', photographer: 'photographer',
  content: 'photographer', entertainment: 'entertainment', florist: 'florist', rentals: 'rentals', restroom: 'rentals',
  photoBooth: 'photobooth', staging: 'rentals', draping: 'rentals', power: 'rentals', transportation: 'hired',
  hairMakeup: 'hair', officiant: 'officiant', av: 'av', security: 'security', staffing: 'staffing',
  coordinator: 'coordinator', childcare: 'sitter', cake: 'baker', concierge: 'lodging',
};
const SHOP = /\b(shops?|boutique|butcher|jeweler|market|supplier|grocery|sourcing|platform|pupuseria|prepared)\b/;

const squash = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

function kindOfPart(part) {
  const t = squash(part);
  if (!t) return null;
  for (const [key, re] of NAMED) if (re.test(t) && !(key === 'rides' && HIRED.test(t))) return key;
  const q = questionSetFor(t) || (normalizeCategory(t) === 'venue' ? 'venue' : null);
  if (BY_QUESTIONS[q]) return BY_QUESTIONS[q];
  return SHOP.test(t) ? 'shop' : null;
}

/** The kind key of a category label: the first part before "/" or "+" that names a trade; a parenthetical is a note. */
export function categoryKindKey(category) {
  const head = String(category || '').split('(')[0];
  for (const part of head.split(/[/+]/)) {
    const hit = kindOfPart(part);
    if (hit) return hit;
  }
  return kindOfPart(head) || 'other';
}

/** The row for a category label or a vendor record. A food order (orderVendor) is the order row whatever it is called. */
export function vendorKind(vendorOrCategory) {
  const v = vendorOrCategory && typeof vendorOrCategory === 'object' ? vendorOrCategory : null;
  const key = isOrderVendor(v || { category: vendorOrCategory }) ? 'order' : categoryKindKey(v ? (v.category || v.name) : vendorOrCategory);
  return { key, ...VENDOR_KINDS[key] };
}

/** The time saved on the card, to show. A plan (rides home) keeps its own, below. */
export const savedTimeOf = (vendor) => (vendor && vendorKind(vendor).card !== 'plan' && vendor.arrivalTime) || '';
/** When the vendor is due at the party: only this is alerted on, reminded of or listed as an arrival. */
export function arrivalTimeOf(vendor) {
  const at = savedTimeOf(vendor);
  if (!at) return '';
  const { time } = vendorKind(vendor);
  const arrives = time && time.arrives;
  if (arrives === true) return at;
  if (arrives !== 'unlessPickup') return '';
  // An order comes to her only when she recorded a delivery (owner, 12/30/2026); a cake is brought unless she collects it.
  const way = orderWay(vendor);
  return (vendorKind(vendor).key === 'order' ? way === 'delivery' : way !== 'pickup') ? at : '';
}
/** WHO GETS THE GUEST COUNT, one rule (6.13; owner 11/15/2026: every vendor): the kind row's `tells`. */
export const getsHeadCount = (vendorOrCategory) => vendorKind(vendorOrCategory).tells.includes('guestCount');
/** The kind's own name for its time ("Pickup or delivery", "Drop-off"); "Arrives" where it has none. */
export function timeLabelOf(vendor) {
  const k = vendorKind(vendor || {});
  return (k.time && k.time.label) || ARRIVES.label;
}
/** The word in front of a saved time on a card or row: the kind's own label, "arrives" where it has none. */
export function timeWordOf(vendor) {
  const k = vendorKind(vendor || {});
  if (k.card === 'plan') return 'rides from';
  return midSentence(timeLabelOf(vendor));
}
/** When rides home start, in its own field; a record from before kept it as an arrival time. */
export const rideFrom = (vendor) => (vendor && (vendor.rideFrom || vendor.arrivalTime)) || '';

/** No contract, deposit, insurance, promise list or chase: a food order or a plan the host ticks off (rides home). */
export const owesNoPaperwork = (vendor) => !!vendor && (isOrderVendor(vendor) || vendorKind(vendor).card === 'plan');

/** Does this vendor's card keep a list of open promises? */
export const keepsPromises = (vendor) => !owesNoPaperwork(vendor) && vendorKind(vendor).papers.includes('promises');

const has = (x) => x !== undefined && x !== null && x !== false && String(x).trim() !== '';
// KEEP SAVED DATA: a part the kind does not have is still drawn when the record already holds something for it.
const HELD = {
  informal: (v) => v.isInformal, contact: (v) => has(v.contactName), name: (v) => has(v.name) && vendorKind(v).card === 'plan',
  reach: (v) => has(v.phone) || has(v.email), time: (v) => has(savedTimeOf(v)), surprise: (v) => v.surprise, note: (v) => has(v.briefNote),
  cost: (v) => Number(v.cost) > 0, setAside: () => false, deposit: (v) => Number(v.depositAmt) > 0, balance: (v) => v.balancePaid || v.depositPaid,
  payDue: (v) => has(v.payDueDate), insurance: (v) => has(v.coiStatus),
  contract: (v) => !!(v.contractSigned || v.contract_signed || v.contractUrl || v.contractFileName || v.contractStoragePath),
};
/** Does the card draw `part` (a card part, a money field or a paper) for this vendor? */
export function cardShows(vendor, part) {
  const v = vendor || {};
  const k = vendorKind(v);
  if (k.fields.includes(part) || k.money.includes(part) || k.papers.includes(part)) return true;
  return !!(HELD[part] && HELD[part](v));
}

/** Where to search for another of these, as words and as the query: "DJ", "party rental". Null: there is nothing to search for. */
export function vendorSearchWord(vendorOrCategory) {
  const k = vendorKind(vendorOrCategory);
  if (k.search !== undefined) return k.search;
  const raw = typeof vendorOrCategory === 'string' ? vendorOrCategory : String((vendorOrCategory && vendorOrCategory.category) || '');
  const first = raw.replace(/\s*\(.*?\)\s*/g, ' ').split('/')[0].trim();
  return first || null;
}

/** A label word inside a sentence: acronyms keep their capitals ("DJ"), the rest is lower case. */
export const midSentence = (s) => String(s || '').split(' ').map((w) => (w.length > 1 && w === w.toUpperCase() ? w : w.toLowerCase())).join(' ');

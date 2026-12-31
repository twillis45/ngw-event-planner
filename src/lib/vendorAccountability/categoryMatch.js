// A LEAF, on purpose: the vendor-category table and its matcher, moved out of playbooks.js (which is the 68 KB playbook corpus)
// because a guest's invitation reads normalizeCategory (venueFor -> bookedVendor) and must never download the corpus
// (guestPayloadGate.spec.mjs, hostv2/test/inviteStaysLight.test.mjs). playbooks.js re-exports both names, so there is one
// definition. This file imports NOTHING.

// ONE VENDOR-CATEGORY MATCHER (NYE-25 WP-1, root J). Every reader that asks "what kind of vendor is this" —
// the promise playbooks, the vendor question sets, the role mapping in vendorPlan — reads this table and this
// matcher. It used to be two: an alias list here and a substring map in vendorQuestions.js, and the word
// "staging" sent "Rideshare / car service staging" to rentals in both (delivery window, pickup window, final
// inventory list, a subfloor question).
//
// A row is [promise family, question-set key, aliases]. The family is a PLAYBOOKS key; the question-set key is a
// vendorQuestions template (null: the generic questions). The first row of a family is its default question set.
// Aliases are plain words or phrases; punctuation is ignored on both sides ("Tables & chairs" matches).
export const CATEGORY_REGISTRY = [
  ['venue',            'venue',        ['venue', 'venues']],
  ['catering',         'caterer',      ['catering', 'caterer', 'caterers', 'food', 'banquet', 'food & beverage']],
  ['catering',         'cart',         ['coffee cart', 'coffee', 'espresso', 'specialty cart']],
  ['catering',         'foodtruck',    ['food truck', 'foodtruck', 'food trucks']],
  ['bar_beverage',     'bar',          ['bar / beverage', 'bar_beverage', 'bar', 'bartender', 'bartending', 'beverage', 'beverages', 'drinks', 'alcohol', 'liquor', 'spirits', 'mixology', 'mobile bar', 'cocktail', 'beer', 'wine']],
  ['photo_video',      'photographer', ['photo', 'photography', 'photographer', 'videography', 'videographer', 'video', 'photo/video', 'photo + video', 'photo_video']],
  ['photo_video',      'content',      ['content creator', 'content', 'social media']],
  ['dj_entertainment', 'entertainment', ['dj', 'entertainment', 'band', 'musician', 'music', 'live music', 'dj/entertainment', 'dj_entertainment']],
  ['florist_decor',    'florist',      ['florist', 'florals', 'floral', 'flowers', 'decor', 'decorator', 'florist_decor']],
  ['rentals',          'rentals',      ['rentals', 'rental', 'tables & chairs', 'tent', 'tents', 'structures', 'marquee', 'linens', 'furniture']],
  ['rentals',          'restroom',     ['restroom', 'restrooms', 'restroom trailer', 'restroom trailers']],
  ['rentals',          'photoBooth',   ['photo booth', 'photobooth', 'booth']],
  ['rentals',          'staging',      ['dance floor', 'dancefloor', 'staging', 'stage', 'riser']],
  ['rentals',          'draping',      ['draping', 'drape', 'pipe and drape']],
  ['rentals',          'power',        ['generator', 'generators', 'genset', 'power']],
  ['transportation',   'transportation', ['transportation', 'transport', 'shuttle', 'limo', 'limousine', 'rideshare', 'ride share', 'car service', 'ride service', 'taxi', 'rides home', 'ride home', 'party bus']],
  ['hair_makeup',      'hairMakeup',   ['hair_makeup', 'hair / makeup', 'hair/makeup', 'hair', 'hairstylist', 'stylist', 'makeup', 'makeup artist', 'beauty', 'hmu']],
  ['officiant',        'officiant',    ['officiant', 'celebrant', 'minister', 'pastor']],
  ['av_production',    'av',           ['av', 'av production', 'av/production', 'av / tech', 'audio visual', 'audiovisual', 'production', 'sound', 'lighting', 'av_production']],
  ['security',         'security',     ['security', 'guard', 'guards']],
  ['staffing',         'staffing',     ['staffing', 'staff', 'servers', 'server', 'waitstaff', 'valet', 'attendants']],
  ['staffing',         'coordinator',  ['coordinator', 'coordinators', 'day-of coordinator', 'day of coordinator', 'planner']],
  ['staffing',         'childcare',    ['childcare', 'child care', 'nanny', 'babysitting']],
  ['other',            'cake',         ['cake', 'bakery', 'baker', 'desserts', 'pastry']],
  ['other',            'stationery',   ['calligraphy', 'stationery', 'place cards', 'signage']],
  ['other',            'sendoff',      ['sparkler', 'sparklers', 'send-off', 'sendoff', 'pyro', 'fireworks']],
  ['other',            'livepainter',  ['live painter', 'live painting', 'painter']],
  ['other',            'concierge',    ['lodging / concierge', 'concierge', 'lodging', 'room block']],
  ['other',            'animals',      ['animals', 'petting zoo']],
  ['other',            null,           ['other', 'misc', 'miscellaneous']],
];

// A promise family is a playbook key; playbooks.js checks (categoryMatch test) that these are the same set.
const FAMILIES = new Set(CATEGORY_REGISTRY.map((r) => r[0]));

const squash = (s) => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

const ALIAS_INDEX = [];
const DEFAULT_QUESTIONS = {};
CATEGORY_REGISTRY.forEach(([family, questions, aliases]) => {
  if (!(family in DEFAULT_QUESTIONS)) DEFAULT_QUESTIONS[family] = family === 'other' ? null : questions;
  aliases.forEach((a) => {
    const alias = squash(a);
    ALIAS_INDEX.push({ family, questions, alias });
    // A host types "Photographers", "DJs", "Cakes". Every alias also matches its plural and its trailing-"s" stripped
    // form, derived here so no row needs hand-added plurals. Only the LAST word changes ("makeup artist" ->
    // "makeup artists"). Guards: no "-ss" stripping (bass, glass, class), nothing under 4 letters stripped (bus, gas),
    // and whole-word matching still applies, so "Glassware" or "Stagecoach" never hit.
    const sp = alias.lastIndexOf(' ') + 1;
    const head = alias.slice(0, sp);
    const word = alias.slice(sp);
    const forms = new Set();
    if (/^[a-z]+$/.test(word)) {
      if (!word.endsWith('s')) forms.add(word + (/(x|z|ch|sh)$/.test(word) ? 'es' : 's'));
      else if (word.length >= 4 && !word.endsWith('ss')) forms.add(word.slice(0, -1));
    }
    forms.forEach((f) => ALIAS_INDEX.push({ family, questions, alias: head + f }));
  });
});

// The best alias in one piece of text: the whole string, or a whole-word phrase inside it. The one that starts FIRST
// wins ("DJ or PA rental" is a DJ; "Portable restroom rental" is a restroom), and the LONGER alias wins a tie at the
// same start ("photo booth" beats "photo"). A tie after that goes to the earlier row.
function bestAlias(text) {
  if (!text) return null;
  const padded = ' ' + text + ' ';
  let best = null;
  for (const e of ALIAS_INDEX) {
    if (!e.alias) continue;
    const at = text === e.alias ? -1 : padded.indexOf(' ' + e.alias + ' ');
    if (at === -1 && text !== e.alias) continue;
    if (!best || at < best.at || (at === best.at && e.alias.length > best.alias.length)) best = { ...e, at };
  }
  return best;
}

// What the host called the vendor decides it, left to right: the first part before a "/" or "+" that names a trade
// ("Decorator / staging / scenic" is a decorator), and nothing in the parenthetical note ("Catering / F&B (via venue
// BEOs)" is a caterer, not a venue). Only when no part names a trade does the whole string get a look.
function matchCategory(input) {
  if (!input || typeof input !== 'string') return null;
  const lower = input.trim().toLowerCase();
  if (FAMILIES.has(lower)) return { family: lower, questions: DEFAULT_QUESTIONS[lower] || null };
  const head = lower.split('(')[0];
  for (const part of head.split(/[/+]/)) {
    const hit = bestAlias(squash(part));
    if (hit) return hit;
  }
  return bestAlias(squash(lower));
}

/**
 * Normalize a free-form vendor.category string to a playbook key.
 * Returns 'other' when no match.
 */
export function normalizeCategory(input) {
  const hit = matchCategory(input);
  return hit ? hit.family : 'other';
}

/**
 * The vendorQuestions template for a vendor.category string, from the same match. null: the generic questions.
 */
export function questionSetFor(input) {
  const hit = matchCategory(input);
  return hit ? hit.questions : null;
}

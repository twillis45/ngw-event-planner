// airlineMarks — a neutral two-letter tile for an airline, from a small static table. PURE.
// No logo is bundled, fetched or linked: real airline logos are trademarked and copyrighted, and a request to a third party
// would tell it what the host is searching. The mark is the airline's IATA code (a public identifier), set the same way
// for every airline. Real logos need licensed assets: an OWNER ITEM, not decided here.
// ASSUMPTION: the table holds the airlines seen in the real copies plus a few common ones; anything else gets a plain
// tile with its first letter, never a guessed code.
const TABLE = {
  AA: ['American', 'American Airlines'], UA: ['United', 'United Airlines'], DL: ['Delta', 'Delta Air Lines', 'Delta Airlines'],
  WN: ['Southwest', 'Southwest Airlines'], B6: ['JetBlue', 'JetBlue Airways'], F9: ['Frontier', 'Frontier Airlines'],
  NK: ['Spirit', 'Spirit Airlines'], AS: ['Alaska', 'Alaska Airlines'], AM: ['Aeromexico', 'Aeroméxico'],
  AV: ['Avianca'], CM: ['Copa', 'Copa Airlines'], AC: ['Air Canada'], Y4: ['Volaris'], VB: ['Viva Aerobus', 'Viva'],
  BA: ['British Airways'], LH: ['Lufthansa'], AF: ['Air France'], KL: ['KLM'], IB: ['Iberia'],
  VS: ['Virgin Atlantic'], EK: ['Emirates'], QR: ['Qatar Airways', 'Qatar'], TK: ['Turkish Airlines', 'Turkish'],
  G4: ['Allegiant', 'Allegiant Air'], SY: ['Sun Country', 'Sun Country Airlines'], MX: ['Breeze', 'Breeze Airways'], HA: ['Hawaiian', 'Hawaiian Airlines'],
};
const fold = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
const BY_NAME = new Map(); Object.entries(TABLE).forEach(([code, names]) => names.forEach((n) => BY_NAME.set(fold(n), code)));

/** The names in an airline field: "Frontier and jetBlue" is two. */
export const airlineNames = (airline) => String(airline || '').split(/\s+and\s+|\s*\/\s*|\s*&\s*|\s*\+\s*/i).map((s) => s.trim()).filter(Boolean);

/** One tile: { code, name, known }. Unknown airlines get the first letter, never a made-up code. */
export function markFor(name) {
  const n = String(name || '').trim();
  const code = BY_NAME.get(fold(n));
  return code ? { code, name: n, known: true } : { code: n ? n.charAt(0).toUpperCase() : '', name: n, known: false };
}
/** The tiles for an airline field, in order. */
export const marksFor = (airline) => airlineNames(airline).map(markFor).filter((m) => m.code);

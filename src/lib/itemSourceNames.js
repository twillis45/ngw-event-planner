// ─── A QUANTITY'S SOURCE, NAMED THE WAY A HOST WOULD SAY IT ──────────────────
// "Based on …" under "Where this number came from" on an opened shopping item
// (lib/itemHostVoice). Keyed by the source id a line's provenance.sources
// cites; the full citation stays in lib/knowledge/quantityProvenance.
// Each name is true to that citation's org. A store price page (a bare URL in
// provenance.sources) backs a price, not an amount, so it is never named here.

export const SOURCE_NAMES = {
  'bar-provision-2026': 'party-drink planning guides',
  'reddy-ice-2026': 'an ice maker’s party guide',
  'ice-party-2026': 'party-planning ice guides',
  'princeton-drinkguide-2026': 'a university event drink guide',
  'popupevents-drinks-2026': 'a party drink calculator',
  'partypreplist-drinks-2026': 'a party drink calculator',
  'drinks-pace-2026': 'a caterer’s drink calculator',
  'champagne-pours-2026': 'a champagne house’s serving guide',
  'jollychef-disposables-2026': 'a party-supply seller’s guide, so it may run a little high',
  'webstaurant-protein-2026': 'a restaurant-supply portion guide',
  'webstaurant-portions-2026': 'a catering portion guide',
  'wings-serving-2026': 'party-planning wing guides',
  'ufifas-holiday-meal-2026': 'a University of Florida holiday meal guide',
  'almanac-party-planner-2026': 'The Old Farmer’s Almanac party planner',
  'foodnetwork-portion-planner-2026': 'Food Network’s Thanksgiving planner',
  'surlatable-thanksgiving-2026': 'Sur La Table’s Thanksgiving guide',
  'vistaprint-bday-bar-2026': 'a print and party-supply company’s birthday guide',
  'thebash-sweet16-bar-2026': 'a party-vendor marketplace’s planning checklist',
};

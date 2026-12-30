// ─── SEARCH READS THE SAME NAMES THE TILES SHOW (owner 12/17/2026, P4-2: "one search index") ───
// Search (the magnifier, Cmd-K) used to carry its own list of places, typed in the shell, matched on a sentence it wrote for each. So
// "venue" found nothing while a tile was named Venue. This builds the places from what the plan shows: the door rows (sectionGroups:
// their name and note), the plan parts that have no door of their own (named by partTitle(event, id)), and the saved place. A part
// that lives under a door (Guests, Where it happens, Payments...) is searched by its name too, on that door's row, so one place has one
// row. Nothing is added that the plan does not hold: a door the plan does not list, or a part it does not count, is not here, and the
// saved venue is only what the host typed. Guest names are not searched, as before. Pure: the shell gives each result its route.
import { partTitle } from './partTitle.js';
import { sectionOfPart } from './partPathFor.js';

// The words a door was found by before search read the tiles (the old hand-typed notes), kept so "spread", "decisions" and "seating"
// still land where they did. One table, keyed by the door's section, not a second list of places.
export const DOOR_SYNONYMS = {
  venue: 'venue place parking load-in indoors outside destination',
  space: 'space rentals supplies borrowed tables chairs gear',
  food: 'menu shopping drinks supplies rentals the spread',
  lodging: 'where everyone stays',
  budget: 'budget',
  vendors: 'vendors',
  seating: 'seating',
  guests: 'guests replies',
  tasks: 'tasks',
  decisions: 'decisions',
  risks: 'risks',
  meaning: 'the meaning',
  split: 'who owes whom',
  family: 'a view-only link to the plan',
  ask: 'a question, answered from your plan',
};

/**
 * searchPlaces({ event, rows, partIds, venue }) -> [{ id, k?, partId?, label, sub, words }]
 *   rows     the plan's door rows, [{ k, label, sub }], in the order the plan shows them (sectionGroups, flattened)
 *   partIds  the ids of the parts the plan counts (the ribbon's parts); a part with no door becomes its own row
 *   venue    { name, address, isSet } from venueFor(event): the saved place, never a guess
 */
export function searchPlaces({ event, rows = [], partIds = [], venue = null }) {
  const under = {};   // door k -> the names of the parts that live under it
  const loose = [];
  for (const id of partIds) {
    const k = sectionOfPart(id);
    if (k) (under[k] = under[k] || []).push(partTitle(event, id));
    else loose.push(id);
  }
  const place = venue && venue.isSet ? [venue.name, venue.address].filter((x) => x && !/^(tbd|tba)$/i.test(x)) : [];
  const doors = rows.map((r) => ({
    id: 'door:' + r.k, k: r.k, label: r.label,
    // The saved place shows on the Venue row so a result found by its name says why.
    sub: r.k === 'venue' && place.length ? place.join(' · ') + ' · ' + (r.sub || '') : (r.sub || ''),
    words: [DOOR_SYNONYMS[r.k], ...(under[r.k] || [])].filter(Boolean).join(' '),
  }));
  const parts = loose.map((id) => ({ id: 'part:' + id, partId: id, label: partTitle(event, id), sub: '', words: '' }));
  return [...doors, ...parts];
}

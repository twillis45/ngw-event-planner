import { rowVoice } from '@app/lib/sectionDirectory';
import { tripKind } from '@app/lib/tripCopy';
import { isPairEvent } from '@app/lib/playbooks';

// ─── ENGINE KEYS ARE NOT HOST COPY ──────────────────────────────────────────
// `areaLabel` lived inside one render block, and the plan-parts list 300 lines
// below it printed `{c.id}` raw — so a host read "location  handled" and
// "headcount  handled" on the surface that is meant to be their plan in their
// own words. The map was right there and out of scope, which is the whole
// reason the raw id survived.
//
// NOT `cueLabel`, which the audit proposed. Checked against all twelve ids
// phaseProgress can emit: nine carry an IMPERATIVE in their handled state
// ("Add the location" -> "Add the location — handled"), and `vendors`,
// `budget` and `moment` carry NULL, which renders a blank row. The proposed
// remedy was wrong for twelve of twelve.
//
// Unknown ids fall back to a capitalized form rather than to nothing: a
// thirteenth area added tomorrow reads as "Lodging", not as an empty cell.
export const AREA_LABELS = {
  datetime: 'Date & time', date: 'Date', location: 'Where it happens',
  venueaddress: 'Venue address', headcount: 'Guests', food: 'Food',
  dietary: 'Dietary', diet: 'Dietary', rain: 'Rain plan', crabs: 'Crab order',
  vendors: 'Vendors', shopping: 'Shopping', lodging: 'Where everyone stays',
  payments: 'Payments', thankyous: 'Thank-yous', rentals: 'Rentals',
  budget: 'Budget', moment: 'The moment',
};

// ─── ONE FUNCTION NAMES A PLAN PART, AND IT TAKES THE EVENT FIRST (owner 12/17/2026, P2-3) ───
// This was areaLabelFor(id, ev) inside HostShellV2: about 19 calls passed the event and 4 did not, so a trip or a plan for two
// could be named one way by the sidebar and another by a tile. partTitle(event, key) puts the event first, so a call cannot leave
// it out, and test/everyPartHasOneName.test.mjs fails on any call that has one argument. Every surface that names a ledger part
// (the sidebar, Your plan's tiles and their key words, What's counted, the ribbon, the Next bar, the part page's kicker) calls this.
// (A part PAGE's own title is another key space, PartsKitV2's pageTitle(page, ev); it is not this.)
export const voiceLabel = (ev, k, d) => ((rowVoice(ev, k) || {}).label) || d;
// A plan for two stays "where you are staying", never "everyone" (owner 12/10; rule r39). Pass the event.
export const STAY_HERE = (ev) => (ev && isPairEvent(ev) ? 'Where you are staying' : 'Where everyone stays');
// A trip names its plan parts by their door's voiced name (sectionDirectory VOICE): one table, not a second list of labels.
const TRIP_AREA_DOOR = { location: 'venue', headcount: 'guests', vendors: 'vendors', food: 'food' };
export const partTitle = (event, key) => (key === 'lodging' && event && isPairEvent(event) ? STAY_HERE(event) : (tripKind(event) && voiceLabel(event, TRIP_AREA_DOOR[key], null)) || AREA_LABELS[key])
  || (key ? String(key).charAt(0).toUpperCase() + String(key).slice(1) : 'Area');

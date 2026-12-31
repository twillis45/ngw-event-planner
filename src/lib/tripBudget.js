// ─── tripBudget — a trip's big lines in "Your money" (host-entered only) ─────
//
// A group trip runs on what the host types: each person books their own flight,
// the host logs what the stay and the flights cost, and "Who pays for what"
// does the splitting. Nothing here is estimated and nothing is fetched. A line
// exists only once the host has typed its total (owner 12/11/2026: "use the
// group trip infrastructure"; "be systematic and not repeat paths").
//
// ONE helper for every trip line, so the stay and the flights write the same
// row shape every budget line has: { id, category, budgeted, actual }. An
// overall budget the host set is left alone (budgetFor reads it first).
import { typedMoney } from './vendorMoney';
import { STAY_ROLE } from './vendorPlan';

export const TRIP_ROWS = {
  stay: { id: 'trip-stay', category: 'The stay' },
  flights: { id: 'trip-flights', category: 'Flights' },
};

// The Hiring row each trip line prices. Flights are the fare, not a party bus.
const PRICES_ROLE = {
  [TRIP_ROWS.stay.id]: (role) => STAY_ROLE.test(role),
  [TRIP_ROWS.flights.id]: (role) => /^transport$|flights/i.test(role),
};
export const tripRowPrices = (line, role) => !!(line && PRICES_ROLE[line.id] && PRICES_ROLE[line.id](String(role || '')));

const money = (v) => {
  const n = typedMoney(v);
  return n > 0 ? Math.round(n * 100) / 100 : null;
};
export { money as tripMoney };

/** The budget patch that puts `amount` on the trip line `key`, or null when no
 *  amount was typed (no number, no row). Never touches other rows. */
export function withTripRow(event, key, amount) {
  const def = TRIP_ROWS[key];
  const n = money(amount);
  if (!def || n == null) return null;
  const rows = Array.isArray(event && event.budget) ? event.budget : [];
  const has = rows.some((r) => r && r.id === def.id);
  return { budget: has
    ? rows.map((r) => (r && r.id === def.id ? { ...r, budgeted: n } : r))
    : [...rows, { id: def.id, category: def.category, budgeted: n, actual: 0 }] };
}

/** What is prepaid on the trip so far: the stay plus the flights, as entered.
 *  `key`/`typed` overlay the figure being typed right now, before it is saved. */
export function tripPrepaid(event, key, typed) {
  const rows = Array.isArray(event && event.budget) ? event.budget : [];
  const saved = (k) => { const r = rows.find((x) => x && x.id === TRIP_ROWS[k].id); return r ? money(r.budgeted) : null; };
  const n = money(typed);
  return Object.keys(TRIP_ROWS).reduce((sum, k) => sum + ((k === key && n != null ? n : saved(k)) || 0), 0);
}

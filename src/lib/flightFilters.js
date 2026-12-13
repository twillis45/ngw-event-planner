// flightFilters — traveler filters for the pasted drafts. PURE. Every filter reads only fields that were read from the paste.
// ASSUMPTION: a draft whose needed field was NOT read never passes an active filter on that field (we cannot confirm it),
// and a filter whose data was read for no draft is reported unavailable with a reason, never guessed.
// Filters combine with AND. Ranking happens AFTER filtering (see FlightsCockpit). Nothing here saves or changes a total.
import { airlineNames } from './airlineMarks';

export const emptyFilters = () => ({ stops: 'any', maxTotal: null, airlines: [], leaves: [], returns: [], sameDay: false, arriveBy: null, noLong: false, noOvernight: false, bags: false, from: [], to: [] });

export const BANDS = Object.freeze([
  { key: 'early', label: 'Early', hint: 'before 8 am' }, { key: 'morning', label: 'Morning', hint: '8 am to noon' },
  { key: 'afternoon', label: 'Afternoon', hint: 'noon to 5 pm' }, { key: 'evening', label: 'Evening', hint: '5 to 9 pm' },
  { key: 'late', label: 'Late', hint: 'after 9 pm' },
]);
export const ARRIVE_BY = Object.freeze([10, 12, 15, 18]);   // hours offered for "Arrives by"
export const LONG_LAYOVER_MIN = 240;                          // ASSUMPTION: "max layover 4h" means 4h00m passes and 4h01m does not

const mins = (t) => { const m = /T(\d{2}):(\d{2})/.exec(String(t || '')); return m ? Number(m[1]) * 60 + Number(m[2]) : null; };
/** The time band of a pasted clock time ("T07:59:00" is early, "T08:00:00" is morning, "T21:00:00" is late). */
export const bandOf = (t) => { const m = mins(t); return m == null ? null : m < 480 ? 'early' : m < 720 ? 'morning' : m < 1020 ? 'afternoon' : m < 1260 ? 'evening' : 'late'; };
const int = (v) => (Number.isInteger(v) && v >= 0 ? v : null);
export const stopsMax = (d) => { const a = int(d && d.stops); const b = d && d.back ? int(d.back.stops) : a; return a == null || b == null ? null : Math.max(a, b); };
const layoversOf = (d) => {
  const out = d && d.layovers; const back = d && d.back && d.back.layovers;
  if (stopsMax(d) === 0) return [];
  return Array.isArray(out) && Array.isArray(back) ? [...out, ...back] : null;   // null: the page did not say how long
};
const namesOf = (d) => airlineNames(d && d.airline);

const TEST = {
  stops: (d, f) => { const m = stopsMax(d); return m != null && (f.stops === '0' ? m === 0 : f.stops === '1' ? m <= 1 : m >= 2); },
  maxTotal: (d, f) => Number(d.total) <= f.maxTotal,
  airlines: (d, f) => namesOf(d).some((n) => f.airlines.includes(n)),
  leaves: (d, f) => f.leaves.includes(bandOf(d.departAt)),
  returns: (d, f) => !!d.back && f.returns.includes(bandOf(d.back.departAt)),
  sameDay: (d) => d.arriveDayOffset === 0 && (!d.back || d.back.arriveDayOffset === 0),
  arriveBy: (d, f) => { const m = mins(d.arriveAt); return d.arriveDayOffset === 0 && m != null && m < f.arriveBy * 60; },
  noLong: (d) => { const l = layoversOf(d); return l != null && l.every((m) => m <= LONG_LAYOVER_MIN); },
  noOvernight: () => false,   // not derivable: the paste gives how long a layover is, not when it starts
  bags: (d) => !/\bbasic\b/i.test(String(d.fareClass || '')),   // ASSUMPTION: drafts with no fare class read stay; only fares the page calls Basic are hidden
  from: (d, f) => f.from.includes(d.from),
  to: (d, f) => f.to.includes(d.to),
};
const isOn = (key, f) => { const v = f[key]; return Array.isArray(v) ? v.length > 0 : key === 'stops' ? v !== 'any' : v != null && v !== false; };
export const activeKeys = (f) => Object.keys(TEST).filter((k) => isOn(k, f));
export const passes = (d, f, skip) => activeKeys(f).every((k) => k === skip || TEST[k](d, f));
export const applyFilters = (drafts, f) => (Array.isArray(drafts) ? drafts : []).filter((d) => passes(d, f));

const money = (n) => '$' + (Number.isInteger(n) ? n : n.toFixed(2));
const WORDS = {
  stops: (f) => (f.stops === '0' ? 'nonstop' : f.stops === '1' ? '1 stop or fewer' : '2 or more stops'),
  maxTotal: (f) => 'up to ' + money(f.maxTotal),
  airlines: () => 'the chosen airlines',
  leaves: () => 'those leaving times', returns: () => 'those return times',
  sameDay: () => 'arriving the same day', arriveBy: (f) => 'arriving by ' + (f.arriveBy % 12 || 12) + (f.arriveBy < 12 ? ' am' : ' pm'),
  noLong: () => 'layovers of 4h or less', noOvernight: () => 'no overnight layover', bags: () => 'no Basic fares',
  from: () => 'those departure airports', to: () => 'those arrival airports',
};
export const filterWords = (f) => activeKeys(f).map((k) => ({ key: k, label: WORDS[k](f) }));
const without = (f, k) => ({ ...f, ...{ [k]: emptyFilters()[k] } });

/** Why nothing shows, with real counts: what each filter would let through if it alone were dropped. */
export function emptyMessage(drafts, f) {
  const act = filterWords(f);
  if (!act.length) return '';
  const alone = act.map((a) => ({ ...a, n: (drafts || []).filter((d) => passes(d, f, a.key)).length })).filter((a) => a.n > 0);
  const head = 'No options with ' + act.map((a) => a.label).join(' and ') + '.';
  return alone.length ? head + ' ' + alone.map((a) => 'Without “' + a.label + '”, ' + a.n + (a.n === 1 ? ' shows' : ' show')).join('; ') + '.' : head + ' Loosening any one of them does not bring any back.';
}

/** What the filter bar may offer, from the drafts as read. A control with no data behind it says why it is off. */
export function filterOptions(drafts) {
  const L = Array.isArray(drafts) ? drafts : [];
  const totals = L.map((d) => Number(d.total)).filter((t) => t > 0);
  const lo = totals.length ? Math.min(...totals) : 0; const hi = totals.length ? Math.max(...totals) : 0;
  const steps = [...new Set([0, 1, 2, 3, 4].map((i) => Math.ceil((lo + ((hi - lo) * i) / 4) / 10) * 10))].filter((x) => x > 0);
  const stopCounts = { any: L.length, '0': 0, '1': 0, '2+': 0 };
  L.forEach((d) => { const m = stopsMax(d); if (m === 0) stopCounts['0'] += 1; if (m != null && m <= 1) stopCounts['1'] += 1; if (m != null && m >= 2) stopCounts['2+'] += 1; });
  const air = new Map();
  L.forEach((d) => namesOf(d).forEach((n) => { const a = air.get(n) || { name: n, cheapest: Infinity, count: 0 }; a.cheapest = Math.min(a.cheapest, Number(d.total)); a.count += 1; air.set(n, a); }));
  const bandCounts = (get) => Object.fromEntries(BANDS.map((b) => [b.key, L.filter((d) => bandOf(get(d)) === b.key).length]));
  const distinct = (k) => [...new Set(L.map((d) => d[k]).filter(Boolean))];
  const layKnown = L.some((d) => layoversOf(d) != null);
  return {
    stops: { enabled: L.some((d) => stopsMax(d) != null), counts: stopCounts },
    price: { min: lo, max: hi, steps },
    airlines: [...air.values()].sort((a, b) => a.cheapest - b.cheapest || a.name.localeCompare(b.name)),
    leaves: bandCounts((d) => d.departAt), returns: bandCounts((d) => d.back && d.back.departAt),
    sameDay: { count: L.filter((d) => TEST.sameDay(d)).length },
    layovers: { enabled: layKnown, reason: layKnown ? '' : 'The page did not say how long the layovers are.' },
    overnight: { enabled: false, reason: 'The page says how long a layover is, not when it starts.' },
    bags: { enabled: L.some((d) => d.fareClass), reason: L.some((d) => d.fareClass) ? '' : 'The page did not give a fare class.' },
    airports: { from: distinct('from').length > 1 ? distinct('from') : [], to: distinct('to').length > 1 ? distinct('to') : [] },
  };
}

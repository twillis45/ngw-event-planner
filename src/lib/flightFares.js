// flightFares — the fares a host is comparing, as a shortlist with one chosen (owner 12/13/2026). PURE.
// Fares are typed or taken from a pasted link's address; nothing here looks a price up.
import { fareFromOffer } from './fareLookup';
const clean = (s) => String(s || '').trim();

export function addFare(opts, fare) {
  const list = Array.isArray(opts) ? opts : [];
  const total = Number(fare && fare.total);
  if (!Number.isFinite(total) || total <= 0) return list;
  const link = clean(fare.link);
  return [...list, { airline: clean(fare.airline) || 'Another airline', total, ...(link ? { link } : null) }];
}

// exactly one chosen; choosing the chosen one again lets it go
export function chooseFare(opts, i) {
  const list = Array.isArray(opts) ? opts : [];
  if (!(i >= 0 && i < list.length)) return list;
  const was = list[i].status === 'chosen';
  return list.map((o, j) => {
    const { status, ...rest } = o;
    return j === i && !was ? { ...rest, status: 'chosen' } : rest;
  });
}

export const chosenFare = (opts) => (Array.isArray(opts) ? opts.find((o) => o && o.status === 'chosen') : null) || null;

/** Found offers join the shortlist as fare records (source, search time, offer id and expiry kept). The same offer is never added twice. */
export function addFoundFares(opts, offers, searchedAt) {
  const list = Array.isArray(opts) ? opts : [];
  const have = new Set(list.map((o) => o && o.offerId).filter(Boolean));
  const add = (Array.isArray(offers) ? offers : []).filter((o) => o && o.id && !have.has(o.id)).map((o) => fareFromOffer(o, searchedAt));
  return add.length ? [...list, ...add] : list;
}

/** A pasted draft the host kept becomes a fare record: its site and paste time travel with it, and it is never marked as a lookup.
 *  `draft.total` is already per person (see withTravelers); a draft with no traveler count is not kept, because the app never guesses one. */
export function addPastedFare(opts, draft, site, pastedAt) {
  const list = Array.isArray(opts) ? opts : [];
  const total = Number(draft && draft.total);
  if (!draft || !draft.id || !draft.airline || !Number.isFinite(total) || total <= 0) return list;
  if (!Number.isInteger(draft.travelers) || draft.travelers < 1) return list;
  if (list.some((o) => o && o.offerId === draft.id)) return list;
  const { id, currency, from, to, ...rest } = draft;
  return [...list, { ...rest, total, source: 'paste', site, searchedAt: pastedAt, offerId: id, expiresAt: null }];
}

/** The host types a total in place of a fare: it becomes a typed fare, with no source, time or expiry left on it. */
export function retypeFare(opts, i, total) {
  const list = Array.isArray(opts) ? opts : [];
  const t = Number(total);
  if (!(i >= 0 && i < list.length) || !Number.isFinite(t) || t <= 0) return list;
  const { airline, status, link } = list[i];
  return list.map((o, j) => (j === i ? { airline, total: t, ...(link ? { link } : null), ...(status ? { status } : null) } : o));
}

/** The host edits a found fare's total: the typed figure is kept beside it, and the source stays on the record. */
export function overrideFare(opts, i, total) {
  const list = Array.isArray(opts) ? opts : [];
  const t = Number(total);
  if (!(i >= 0 && i < list.length) || !Number.isFinite(t) || t <= 0) return list;
  return list.map((o, j) => (j === i ? { ...o, total: t, typedTotal: t } : o));
}

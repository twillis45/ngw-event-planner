// fareLookup — the contract for a licensed, host-started fare lookup, and the pure rules around it (owner 12/13/2026).
// The app never calls a service from here. It is handed ONE async function:
//   findFares({ from, to, depart, back, travelers }) -> { status: 'ok'|'none'|'unreachable', searchedAt, offers: [
//     { id, airline, departAt, arriveAt, stops, durationMin, total, currency, expiresAt } ] }
// and `normalizeFareResponse` makes whatever comes back safe to show: nothing is repaired or invented, an offer that
// cannot be read is dropped, and an answer that is not understood is "service not reached", never an empty success.
import { travelersOf } from './travelers';
import { spanEnd } from './dates';

// OPEN OWNER QUESTION: is a fare total per person (the boards) or for everyone on the booking? One named constant, so
// the answer is one word to change. 'per_person' means the trip total is the fare times the travelers.
export const FARE_BASIS = 'per_person'; // 'per_person' | 'for_trip'
export const FARE_SOURCE = Object.freeze({ duffel: 'Duffel' });

/** True only for a real http(s) address. The app turns the "Find fares" key on from this one answer and no other. */
export const isFareServiceConfigured = (url) => /^https?:\/\/\S+$/i.test(String(url == null ? '' : url).trim());

const iso = (v) => (/^\d{4}-\d{2}-\d{2}/.test(String(v || '')) ? String(v).slice(0, 10) : null);
const IATA = /^[A-Z]{3}$/;
const cents = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

/** Two on a couples trip (travelers.js); otherwise the host alone, since everyone else books their own flight. */
export const travelerCount = (event) => (/couple/i.test(String((event && event.type) || '')) ? travelersOf(event).length : 1);

/** { perPerson, forTrip } from one typed or found total, by the basis. */
export function fareTotals(total, travelers, basis = FARE_BASIS) {
  const t = Number(total);
  const n = Math.max(1, Number(travelers) || 1);
  if (!Number.isFinite(t)) return { perPerson: null, forTrip: null };
  return basis === 'for_trip' ? { perPerson: cents(t / n), forTrip: cents(t) } : { perPerson: cents(t), forTrip: cents(t * n) };
}

/** The search the app may ask for: both airport codes and a start date, or nothing. Never a guess. */
export function fareSearchFrom(event, planTo = '') {
  const ev = event || {};
  const f = (ev.flights && typeof ev.flights === 'object') ? ev.flights : {};
  const from = String(f.from || '').trim().toUpperCase();
  const air = (Array.isArray(f.airports) ? f.airports : []).find((a) => a && IATA.test(String(a.code || '').trim().toUpperCase()));
  const to = air ? String(air.code).trim().toUpperCase() : (IATA.test(String(planTo || '').trim().toUpperCase()) ? String(planTo).trim().toUpperCase() : '');   // a saved airport wins; else the plan's own town
  const depart = iso(ev.date);
  if (!IATA.test(from) || !to || !depart) return null;
  const endRaw = iso(spanEnd(ev));
  return { from, to, depart, back: endRaw && endRaw !== depart ? endRaw : null, travelers: travelerCount(ev) };
}

const num = (v) => (v === null || v === '' || v === undefined ? NaN : Number(v));
const validTime = (v) => (Number.isFinite(Date.parse(v)) ? String(v) : null);

export function cleanOffer(o) {
  if (!o || typeof o !== 'object') return null;
  const id = String(o.id == null ? '' : o.id).trim();
  const airline = String(o.airline == null ? '' : o.airline).trim();
  const total = num(o.total);
  if (!id || !airline || !(total > 0)) return null;
  if (String(o.currency || 'USD').trim().toUpperCase() !== 'USD') return null; // never show a figure in the wrong money
  const stops = num(o.stops); const dur = num(o.durationMin);
  const bk = o.back && typeof o.back === 'object' && o.back.departAt && o.back.arriveAt ? o.back : null;
  const bStops = bk ? num(bk.stops) : NaN; const bDur = bk ? num(bk.durationMin) : NaN;
  return {
    ...(bk ? { back: { departAt: String(bk.departAt), arriveAt: String(bk.arriveAt), stops: Number.isInteger(bStops) && bStops >= 0 ? bStops : null, durationMin: bDur > 0 ? Math.round(bDur) : null } } : null),
    id, airline, total: cents(total), currency: 'USD',
    departAt: o.departAt ? String(o.departAt) : null, arriveAt: o.arriveAt ? String(o.arriveAt) : null,
    stops: Number.isInteger(stops) && stops >= 0 ? stops : null, durationMin: dur > 0 ? Math.round(dur) : null,
    expiresAt: validTime(o.expiresAt),
  };
}

export function normalizeFareResponse(raw, now = new Date()) {
  const unreached = { status: 'unreachable', searchedAt: null, offers: [], reason: raw && typeof raw === 'object' && raw.status === 'unreachable' ? String(raw.reason || '') : '' };
  if (!raw || typeof raw !== 'object') return unreached;
  if (raw.status !== 'ok' && raw.status !== 'none') return unreached;
  const searchedAt = validTime(raw.searchedAt) || new Date(now).toISOString();
  const offers = raw.status === 'none' ? [] : (Array.isArray(raw.offers) ? raw.offers : []).map(cleanOffer).filter(Boolean)
    .map((o, i) => ({ o, i })).sort((a, b) => a.o.total - b.o.total || a.i - b.i).map((x) => x.o);
  return { status: offers.length ? 'ok' : 'none', searchedAt, offers };
}

/** The saved fare record for a found offer: its source, search time, offer id and expiry travel with it. */
export const fareFromOffer = (offer, searchedAt) => ({
  airline: offer.airline, total: offer.total, source: 'duffel', searchedAt, offerId: offer.id, expiresAt: offer.expiresAt || null,
  departAt: offer.departAt || null, arriveAt: offer.arriveAt || null, stops: offer.stops == null ? null : offer.stops, durationMin: offer.durationMin || null,
  ...(offer.back ? { back: offer.back } : null),
});

/** A found fare past its expiry. A typed fare, or one with no expiry, never expires. */
export const isExpired = (fare, now = Date.now()) => !!(fare && fare.source === 'duffel' && fare.expiresAt && Date.parse(fare.expiresAt) <= now);

/** "3:42 PM", the host's clock (or `zone`). */
export const clockTime = (when, zone) => {
  const d = new Date(when);
  return Number.isFinite(d.getTime()) ? d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', ...(zone ? { timeZone: zone } : null) }) : '';
};

/** "7:05a": the airport's own clock, read from the text, never converted. */
export function localClock(s) {
  const m = String(s || '').match(/T(\d{2}):(\d{2})/);
  if (!m) return '';
  const h = Number(m[1]);
  return (h % 12 || 12) + ':' + m[2] + (h < 12 ? 'a' : 'p');
}

export function legsLine(o) {
  const x = o || {};
  const stops = x.stops == null ? '' : x.stops === 0 ? 'Nonstop' : x.stops + (x.stops === 1 ? ' stop' : ' stops');
  const d = x.durationMin > 0 ? Math.floor(x.durationMin / 60) + 'h' + (x.durationMin % 60 ? ' ' + (x.durationMin % 60) + 'm' : '') : '';
  return [stops, d].filter(Boolean).join(' · ');
}

/** "Back 6:00p → 2:10p · 1 stop · 19h 10m": the return leg in each airport's own clock. Empty for a one-way or typed fare. */
export function backLine(o) {
  const b = o && o.back;
  if (!b || !b.departAt || !b.arriveAt) return '';
  return 'Back ' + localClock(b.departAt) + ' → ' + localClock(b.arriveAt) + (b.arriveDayOffset > 0 ? ' +' + b.arriveDayOffset : '') + (legsLine(b) ? ' · ' + legsLine(b) : '');
}

/** Where to search and where to ask if the backend is set up: an explicit address, else the backend the app already uses. */
export function fareEndpoints(explicit, apiBase) {
  const http = (u) => /^https?:\/\//i.test(String(u || '').trim());
  const e = String(explicit || '').trim();
  if (http(e)) return { search: e, status: e.replace(/\/search\/?$/, '/status') };
  const b = String(apiBase || '').trim().replace(/\/+$/, '');
  if (!http(b) || /\.invalid$/i.test(b.replace(/^https?:\/\//i, '').split('/')[0])) return null;
  return { search: b + '/api/fares/search', status: b + '/api/fares/status' };
}

/** What the backend is sent: the route and the dates. Never the traveler count, a name or anything else. */
export const fareRequestBody = (s) => ({ origin: s.from, destination: s.to, depart: s.depart, back: s.back || null });

/** Why a search did not come back, in words. The reason is a code from our own service (never Duffel's text or a key). */
export function whyNotReached(reason) {
  const r = String(reason || '');
  if (!r) return 'The service didn’t say why.';
  if (r === 'signed_out') return 'Sign in to find fares';   // OUR gate said 401; a relayed Duffel 401 is http_401:… and is not this
  if (/^http_40[13]/.test(r)) return 'The fare service refused the request. Its access may be set up wrongly.';
  if (/^http_429/.test(r)) return 'Too many searches too quickly. Wait a minute and try again.';
  if (/^http_503/.test(r)) return 'The fare service isn’t set up yet.';
  if (/^http_422/.test(r)) return 'The service didn’t accept that route or those dates.';
  if (r === 'network') return 'Your connection to the service dropped.';
  if (/^http_5\d\d/.test(r)) return 'The fare service had a problem on its side.';
  return 'The service did not answer.';
}

/** What to say beside fares when the service is in test mode: they are Duffel's sandbox, not what any airline or site shows. */
export function fareModeNote(mode) {
  return mode === 'test' ? 'Test mode: these are Duffel’s sandbox fares, with made-up airlines and prices. They are not real, and will not match Kayak or an airline.' : '';
}

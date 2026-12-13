// flightResultsText — read the results text a host copied from a Kayak or Skyscanner page (owner 12/13/2026, option 1 for both).
// PURE. Nothing is fetched and nothing leaves the device: the text is already in hand. Whatever cannot be read stays empty
// or the option is skipped and counted; no price, time or airline is ever guessed.
//
// Tested against ONE real copy from each site (BWI to CUN, 1/15/2027 to 1/20/2027, three cards each). Real pages vary: other
// layouts, other currencies, multi-city, basic-economy labels. Anything outside the shapes below is skipped, not forced.
//
// parseFlightResults(text) -> { site: 'Kayak'|'Skyscanner'|null, options: [draft], skipped, reason }
// A draft is the existing offer shape (id, airline, total, currency, departAt, arriveAt, stops, durationMin, back{}) plus what
// the page also said (via, arriveDayOffset, fareClass, note). Times are the airport's own clock with NO date: the pasted text
// carries none, and the plan's dates may not be the dates the host searched, so none is attached.
import { clockTime } from './fareLookup';

export const NOTHING_READ = 'Couldn’t read any fares from that text. Paste the results list from Kayak or Skyscanner.';
const NOT_DOLLARS = 'Couldn’t read any fares from that text. Only dollar prices are read, and these look like another money. Paste the results list from Kayak or Skyscanner with prices in dollars.';

const lines = (text) => String(text == null ? '' : typeof text === 'string' ? text : '')
  .replace(/[   ]/g, ' ').split(/\r\n|\r|\n/).map((l) => l.replace(/\s+/g, ' ').trim()).filter(Boolean);

const to24 = (t) => {
  const m = /^(\d{1,2}):(\d{2}) ?([ap])m$/i.exec(t);
  if (!m) return null;
  const h = Number(m[1]) % 12 + (m[3].toLowerCase() === 'p' ? 12 : 0);
  return 'T' + String(h).padStart(2, '0') + ':' + m[2] + ':00';
};
const money = (s) => { const n = Number(String(s).replace(/,/g, '')); return n > 0 ? n : null; };
const WORD = { one: 1, two: 2, three: 3, four: 4 };
const countOf = (w) => (/^\d+$/.test(w) ? Number(w) : WORD[String(w).toLowerCase()]);
const airlines = (a, b) => (a === b ? a : a + ' and ' + b);
const dayMark = (n) => (n > 0 ? '+' + n : '');

// ── Skyscanner: sentences ("Departing from X at 6:00 AM, arriving in Y at 12:19 PM, one day later.") ──
const SKY_LEG = /^Departing from (.+?) at (\d{1,2}:\d{2} [AP]M), arriving in (.+?) at (\d{1,2}:\d{2} [AP]M)(?:, (\w+) days? later)?\.?$/i;
// ASSUMPTION: "Direct flight" and "Nonstop flight" are zero stops; only "Indirect ... with N stop(s) in A, B" was seen (one stop).
const SKY_STOPS = /^(Direct|Nonstop|Indirect) flight taking (.+?)(?: with (\w+) stops?(?: in (.+?))?)?\.*$/i;
const dur = (s) => {
  const h = /(\d+)\s*(?:hours?|h)\b/i.exec(s); const m = /(\d+)\s*(?:minutes?|m)\b/i.exec(s);
  const bare = !m && h && /(?:hours?|h)\s+(\d+)\s*$/i.exec(s);   // "6h 19"
  const mins = (h ? Number(h[1]) * 60 : 0) + (m ? Number(m[1]) : bare ? Number(bare[1]) : 0);
  return mins > 0 ? mins : null;
};

function skyLeg(head, detail) {
  const a = SKY_LEG.exec(head || ''); const s = SKY_STOPS.exec(detail || '');
  if (!a || !s) return null;
  const direct = /^(Direct|Nonstop)$/i.test(s[1]);
  const stops = direct ? 0 : s[3] ? countOf(s[3]) : null;
  const day = a[5] ? (countOf(a[5]) || 0) : 0;
  const dep = to24(a[2]); const arr = to24(a[4]);
  if (!dep || !arr || stops == null) return null;
  const via = s[4] ? s[4].split(/, | and /).map((x) => x.replace(/\.+$/, '').trim()).filter(Boolean) : [];
  return { from: a[1], to: a[3], leg: { departAt: dep, arriveAt: arr, arriveDayOffset: day, stops, via, durationMin: dur(s[2]) } };
}

function skyscanner(all) {
  const starts = all.map((l, i) => (/^Flight option \d+:/i.test(l) ? i : -1)).filter((i) => i >= 0);
  const options = []; let skipped = 0;
  starts.forEach((s, k) => {
    const c = all.slice(s, starts[k + 1] == null ? all.length : starts[k + 1]);
    const text = c.join('\n');
    const o = c.findIndex((l) => /^Outbound flight with /i.test(l)); const b = c.findIndex((l) => /^Inbound flight with /i.test(l));
    const out = o >= 0 && skyLeg(c[o + 1], c[o + 2]); const back = b >= 0 && skyLeg(c[b + 1], c[b + 2]);
    // ASSUMPTION: "4 deals from $452" is the price the card shows, so it wins over the sentence's "Total cost"; they agreed in the sample.
    const fromP = /deals? from\s+\$([\d,]+(?:\.\d{1,2})?)/i.exec(text); const totP = /Total cost \$([\d,]+(?:\.\d{1,2})?)/i.exec(text);
    const total = money(fromP ? fromP[1] : totP ? totP[1] : '');
    const air = (re, i) => { const m = i >= 0 && re.exec(c[i]); return m ? m[1].replace(/\.+$/, '').trim() : ''; };
    const a1 = air(/^Outbound flight with (.+)$/i, o); const a2 = air(/^Inbound flight with (.+)$/i, b);
    if (!out || !back || !total || !a1 || !a2) { skipped += 1; return; }
    const note = /Self-transfer[^\n]*(?:\nYou may need to check in again)?/i.exec(text);
    options.push({
      id: '', airline: airlines(a1, a2), total, currency: 'USD', from: out.from, to: out.to, ...out.leg, back: back.leg,
      ...(note ? { note: note[0].replace(/\n/g, '. ') } : null),
    });
  });
  return { options, skipped };
}

// ── Kayak: lines ("9:25 pm – 10:05 am+1", airline, "1 stop", "ATL", "7h 28m layover, ...", "12h 40m", "BWI", "-", "CUN") ──
const K_TIME = /^(\d{1,2}:\d{2} ?[ap]m) ?[–—-] ?(\d{1,2}:\d{2} ?[ap]m)(?: ?\+(\d))?$/i;
const K_DUR = /^(?:(\d+)h)?(?: ?(\d+)m)?$/;
const K_PRICE = /^\$([\d,]+(?:\.\d{1,2})?)$/;
const K_AD = /^Ad$/i;                       // Kayak's own "Ad" line, on its own
const K_ADWORDS = /book on|sponsored|view deal/i;
const K_LABEL = /^(Best|Cheapest|Quickest)$/i;

function kayakLeg(L, i, end) {
  const t = K_TIME.exec(L[i]);
  const air = L[i + 1]; const st = /^(?:(Nonstop)|(\d+) stops?)$/i.exec(L[i + 2] || '');
  if (!t || !air || !st || i + 2 >= end) return null;
  let j = i + 3; const via = []; const layovers = [];
  while (j < end && !(K_DUR.test(L[j]) && L[j])) {
    // two layouts seen: a code on its own line then "7h 28m layover, Atlanta ...", or one line "CLT 1h 19m layover, Charlotte Douglas"
    const code = /^,? ?([A-Z]{3})(?: .*layover.*)?$/.exec(L[j]);
    if (code) via.push(code[1]); else if (!/layover/i.test(L[j])) return null;
    const lay = /(?:(\d+)h)?(?: ?(\d+)m)? layover/i.exec(L[j]);   // "7h 28m layover", "1h 00m layover", "45m layover"
    if (lay && (lay[1] || lay[2])) layovers.push((lay[1] ? Number(lay[1]) * 60 : 0) + (lay[2] ? Number(lay[2]) : 0));
    j += 1;
  }
  const from = L[j + 1]; const dash = L[j + 2]; const to = L[j + 3];
  if (j + 3 >= end) return null;
  if (!/^[A-Z]{3}$/.test(from || '') || dash !== '-' || !/^[A-Z]{3}$/.test(to || '')) return null;
  const d = K_DUR.exec(L[j]); const mins = (d[1] ? Number(d[1]) * 60 : 0) + (d[2] ? Number(d[2]) : 0);
  const dep = to24(t[1].replace(/ ?([ap]m)/i, ' $1')); const arr = to24(t[2].replace(/ ?([ap]m)/i, ' $1'));
  if (!dep || !arr) return null;
  return { next: j + 4, from, to, airline: air, leg: { departAt: dep, arriveAt: arr, arriveDayOffset: t[3] ? Number(t[3]) : 0, stops: st[1] ? 0 : Number(st[2]), via, durationMin: mins > 0 ? mins : null, layovers } };
}

function kayak(L) {
  const starts = L.map((l, i) => (K_TIME.test(l) ? i : -1)).filter((i) => i >= 0);
  const legs = starts.map((s, k) => ({ s, ...kayakLeg(L, s, starts[k + 1] == null ? L.length : starts[k + 1]) })).map((x) => (x.leg ? x : { s: x.s, bad: true }));
  const used = new Set(); const options = []; let skipped = 0;
  // What follows a card: bag counts, then its price, within five lines. An "Ad" line first means it is an ad; another flight or
  // anything that is not a price ends the look. Returns null when no price is there.
  const priceAfter = (from, stop) => {
    let ad = false;
    for (let p = from; p < Math.min(from + 5, stop); p += 1) {
      if (K_AD.test(L[p])) { ad = true; used.add(p); continue; }
      const m = K_PRICE.exec(L[p]);
      if (m) return { p, total: money(m[1]), ad };
      if (K_TIME.test(L[p])) return null;
      if (K_ADWORDS.test(L[p])) ad = true;
    }
    return null;
  };
  for (let k = 0; k < legs.length; k += 1) {
    const a = legs[k]; const b = legs[k + 1];
    const stopAt = (n) => (legs[n + 1] ? legs[n + 1].s : L.length);
    // the return leg may start with the airline's name again (second layout); nothing else may sit between the legs
    const gap = !a.bad && b && !b.bad ? b.s - a.next : -1;
    const paired = gap >= 0 && gap <= 1 && (gap === 0 || L[a.next] === b.airline) && b.from === a.to && b.to === a.from;
    const endOf = paired ? b.next : a.bad ? a.s + 1 : a.next;
    const pr = priceAfter(endOf, paired ? stopAt(k + 1) : stopAt(k));
    if (pr) used.add(pr.p);
    if (paired && pr && pr.total && !pr.ad) {
      const fc = L[pr.p + 1] && !/^(select|go to|compare)/i.test(L[pr.p + 1]) ? L[pr.p + 1] : null;
      // a "Best", "Cheapest" or "Quickest" label sits just before the card (before the airline's bare name, in the second layout)
      const before = L[a.s - 1] === a.airline ? L[a.s - 2] : L[a.s - 1];
      const label = before && K_LABEL.test(before) ? before : null;
      options.push({
        id: '', airline: airlines(a.airline, b.airline), total: pr.total, currency: 'USD', from: a.from, to: a.to, ...a.leg, back: b.leg,
        ...(fc ? { fareClass: fc } : null), ...(label ? { label } : null),
      });
    } else skipped += 1;
    if (paired) k += 1;
  }
  // an "Ad" line no card claimed is a promo block with no flights; each is one skipped ad, not one per line
  L.forEach((l, i) => { if (K_AD.test(l) && !used.has(i)) { skipped += 1; used.add(i); } });
  // the older ad row: a price on its own right after "Book on ..." or "Sponsored", with no "Ad" line near
  L.forEach((l, i) => {
    if (K_PRICE.test(l) && !used.has(i) && L.slice(Math.max(0, i - 3), i).some((x) => K_ADWORDS.test(x))
      && !L.slice(Math.max(0, i - 6), i + 7).some((x) => K_AD.test(x))) skipped += 1;
  });
  return { options, skipped };
}

/** How many travelers the search was for, when the page says. Only the form seen on a real copy is read ("1 adult", "2 adults");
 *  children, infants, "travelers" and any clash between lines read as unknown. Never a guess. */
function travelersIn(L) {
  // ASSUMPTION: only the "N adult(s)" line was seen (Kayak, 1 adult). Anything else that names travelers makes the count unreadable.
  const adults = [...new Set(L.map((l) => /^(\d+) adults?$/i.exec(l)).filter(Boolean).map((m) => Number(m[1])))];
  const other = L.some((l) => /^\d+ (children|child|infants?|seniors?|students?|youths?|travell?ers?|passengers?)\b/i.test(l) || /^\d+ adults?,/i.test(l));
  return adults.length === 1 && !other && adults[0] >= 1 ? adults[0] : null;
}

/** The draft with its total counted per person: listed total / travelers, the listed figure kept beside it. Unchanged when the count is not a whole number of at least 1. */
export function withTravelers(d, n) {
  const t = Number(n);
  if (!d || !Number.isInteger(t) || t < 1) return d;
  const listed = d.listedTotal != null ? d.listedTotal : d.total;
  return { ...d, listedTotal: listed, total: Math.round((listed / t + Number.EPSILON) * 100) / 100, travelers: t };
}

export function parseFlightResults(text) {
  const L = lines(text);
  const empty = (reason) => ({ site: null, options: [], skipped: 0, reason, travelers: null });
  // Long text that yields nothing is a layout we do not know, not a pile of skipped ads: say how much was read.
  const none = () => (/[€£]\s?\d/.test(L.join(' ')) ? NOT_DOLLARS : NOTHING_READ) + (L.length >= 10 ? ' Read 0 of ' + L.length + ' lines; the page layout may differ.' : '');
  if (!L.length) return empty(NOTHING_READ);
  const site = L.some((l) => /^Flight option \d+:/i.test(l)) ? 'Skyscanner' : L.some((l) => K_TIME.test(l)) ? 'Kayak' : null;
  if (!site) return empty(none());
  const r = site === 'Skyscanner' ? skyscanner(L) : kayak(L);
  const travelers = travelersIn(L);
  const options = r.options.map((o, i) => ({ ...o, travelers, id: ['paste', site.toLowerCase(), i + 1, o.total, o.departAt, o.back.departAt].join('-') }));
  const reason = options.length ? '' : none();
  return { site, options, skipped: r.skipped, reason, travelers };
}

/** The field decides: a lone address is a link; two or more lines of text are a results list. */
export function looksLikeResults(raw) {
  const L = lines(raw);
  return L.length >= 2;
}

/** "From Kayak, pasted · 3:42 PM": where it came from and when it was pasted. Never a service we asked. */
export const pasteSourceLine = (o, zone) => 'From ' + (o && o.site ? o.site : 'a site') + ', pasted · ' + clockTime(o && o.searchedAt, zone).replace(/[  ]/g, ' ');

export { dayMark };

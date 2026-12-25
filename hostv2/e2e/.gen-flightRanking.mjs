// flightRanking — a SUGGESTED ORDER for fare drafts, explainable from the numbers read and nothing else (owner 12/13/2026).
// PURE. Works on the offer shape (total, durationMin, stops, back{durationMin, stops, ...}), so a found-fare list can reuse it
// later; it is not wired there. It never changes a total, never saves anything, and never says "best" or gives a score.
//
// FORMULAS (all over the options read, ranks start at 1, equal values share a rank: 1, 1, 3):
//   priceRank  = 1 + (number of drafts with a lower total)
//   timeRank   = 1 + (number of drafts, among those with both durations, with a lower out+back travel time)
//   suggested  = priceRank + timeRank, lowest first; ties go to fewer stops (out+back), then lower total, then the earlier draft
//   cheapest   = lower total, then shorter travel time, then earlier draft
//   fastest    = shorter travel time (unknown times last), then lower total, then earlier draft
//   stops      = fewer stops out+back (unknown last), then lower total, then earlier draft
// ASSUMPTION: a draft with no durations read cannot earn a time rank, so its suggested sum is priceRank * 2 (its time rank is taken
// as equal to its price rank). It is labeled "no times read" and ranks on price only. No dollar value is put on time.
// ASSUMPTION: equal weight for price rank and time rank; the owner's rule was a rank-sum, so there are no hidden weights.

export const RANK_MODES = Object.freeze([
  { key: 'suggested', label: 'Suggested' }, { key: 'cheapest', label: 'Cheapest' },
  { key: 'fastest', label: 'Fastest' }, { key: 'stops', label: 'Fewest stops' },
]);

const num = (v) => (v === null || v === undefined || v === '' ? NaN : Number(v));
const travelOf = (d) => { const a = num(d && d.durationMin); const b = num(d && d.back && d.back.durationMin); return a > 0 && b > 0 ? a + b : null; };
const stopsOf = (d) => { const a = num(d && d.stops); const b = num(d && d.back && d.back.stops); return Number.isInteger(a) && Number.isInteger(b) ? a + b : Number.isInteger(a) && !(d && d.back) ? a : null; };
const rankIn = (vals, v) => 1 + vals.filter((x) => x < v).length;
const ord = (n) => (n % 100 >= 11 && n % 100 <= 13 ? n + 'th' : n + (['th', 'st', 'nd', 'rd'][n % 10] || 'th'));
export const minutesText = (m) => { const h = Math.floor(m / 60); const r = Math.round(m % 60); return (h ? h + 'h' : '') + (h && r ? ' ' : '') + (r ? r + 'm' : '') || '0m'; };
const dollars = (n) => '$' + (Number.isInteger(n) ? n : n.toFixed(2));

/** Small factual tags, each from a field read in the text. Nothing is flagged that the text did not say. */
export function draftFlags(d) {
  const out = [];
  if (d && /\bbasic\b/i.test(String(d.fareClass || ''))) out.push('Basic fare (bags may cost extra)');   // ASSUMPTION: "Basic + Main Base" is flagged too; one of its legs is basic
  const lay = [...((d && d.layovers) || []), ...((d && d.back && d.back.layovers) || [])].filter((m) => m >= 300);
  if (lay.length) out.push('Long layover ' + minutesText(Math.max(...lay)));   // 5h00m flags, 4h59m does not
  if (d && d.arriveDayOffset > 0) out.push('Arrives next day');
  if (d && d.back && d.back.arriveDayOffset > 0) out.push('Return arrives next day');   // ASSUMPTION: the return arriving next day is named apart from the outbound
  const mx = Math.max(num(d && d.stops) || 0, num(d && d.back && d.back.stops) || 0);
  if (mx >= 2) out.push(mx + ' stops');
  return out;
}

/** rankDrafts(drafts, mode) -> { count, ordered: [{ draft, reason, flags, priceRank, timeRank, noTimes }] }. Does not change `drafts`. */
export function rankDrafts(drafts, mode = 'suggested', { read } = {}) {
  const list = Array.isArray(drafts) ? drafts.filter((d) => d && num(d.total) > 0) : [];
  const n = list.length;
  // ASSUMPTION: when the list was narrowed by filters, ranks count over what is SHOWN and the wording names the unfiltered count ("of 6 shown, 12 read").
  const ofN = n + (read > n ? ' shown, ' + read + ' read' : '');
  const totals = list.map((d) => Number(d.total));
  const times = list.map(travelOf); const knownTimes = times.filter((t) => t != null);
  const stops = list.map(stopsOf);
  const minTotal = Math.min(...totals); const minTime = knownTimes.length ? Math.min(...knownTimes) : null;
  const rows = list.map((d, i) => {
    const priceRank = rankIn(totals, totals[i]);
    const timeRank = times[i] == null ? null : rankIn(knownTimes, times[i]);
    const tiedPrice = totals.filter((x) => x === totals[i]).length > 1;
    const tiedTime = times[i] != null && knownTimes.filter((x) => x === times[i]).length > 1;
    return { draft: d, i, total: totals[i], time: times[i], stops: stops[i], priceRank, timeRank, tiedPrice, tiedTime, sum: timeRank == null ? priceRank * 2 : priceRank + timeRank };
  });
  const big = Infinity;
  const cmp = {
    suggested: (a, b) => a.sum - b.sum || (a.stops ?? big) - (b.stops ?? big) || a.total - b.total || a.i - b.i,
    cheapest: (a, b) => a.total - b.total || (a.time ?? big) - (b.time ?? big) || a.i - b.i,
    fastest: (a, b) => (a.time ?? big) - (b.time ?? big) || a.total - b.total || a.i - b.i,
    stops: (a, b) => (a.stops ?? big) - (b.stops ?? big) || a.total - b.total || a.i - b.i,
  }[mode] || null;
  const sorted = [...rows].sort(cmp || ((a, b) => a.sum - b.sum || a.i - b.i));

  const cheapWord = (r) => (r.priceRank === 1 ? (r.tiedPrice ? 'tied cheapest' : 'cheapest') : ord(r.priceRank) + ' cheapest');
  const quickWord = (r) => (r.timeRank === 1 ? (r.tiedTime ? 'tied quickest' : 'quickest') : ord(r.timeRank) + ' quickest');
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const moreThanCheapest = (r) => (r.total > minTotal ? dollars(Math.round((r.total - minTotal) * 100) / 100) + ' more than the cheapest' : 'the cheapest price');
  const longerThanQuickest = (r) => (r.time == null ? 'no times read' : r.time > minTime ? minutesText(r.time - minTime) + ' longer than the quickest' : 'quickest');
  const reason = (r) => {
    if (n === 1) return read > 1 ? 'Only option shown, ' + read + ' read.' : 'Only option read.';
    if (mode === 'cheapest') return cap(cheapWord(r)) + ' of ' + ofN + ' · ' + longerThanQuickest(r);
    if (mode === 'fastest') return r.time == null ? 'No times read · ' + cheapWord(r) + ' of ' + ofN : cap(quickWord(r)) + ' of ' + (knownTimes.length < n ? knownTimes.length + ' with times' : ofN) + ' · ' + moreThanCheapest(r);
    if (mode === 'stops') return r.stops == null ? 'Stops not read · ' + cheapWord(r) + ' of ' + ofN
      : r.stops + (r.stops === 1 ? ' stop' : ' stops') + ' in all · ' + (r.stops === Math.min(...rows.map((x) => x.stops ?? big)) ? 'fewest of ' + ofN : 'more than the fewest') + ' · ' + moreThanCheapest(r);
    return 'Suggested: ' + cheapWord(r) + ' of ' + ofN + (r.timeRank == null ? ' · no times read, ranked on price only'
      : ' and ' + quickWord(r) + (knownTimes.length < n ? ' of ' + knownTimes.length + ' with times' : ''));
  };
  return { count: n, ordered: sorted.map((r) => ({ draft: r.draft, reason: reason(r), flags: draftFlags(r.draft), priceRank: r.priceRank, timeRank: r.timeRank, noTimes: r.timeRank == null })) };
}

/** rankDraftsCounted: rankDrafts, except a draft with NO traveler count ("as listed") ranks after every counted draft, in every mode, and
 *  is never first of anything. ASSUMPTION (flights redesign, owner item 4, ruled 12/13/2026): a price that cannot be counted per person is not
 *  comparable with one that can, so it cannot be a "Cheapest" answer; it is ranked among its own kind after the counted ones.
 *  With nobody or everybody counted this IS rankDrafts. */
export function rankDraftsCounted(drafts, mode = 'suggested', opts = {}) {
  const list = Array.isArray(drafts) ? drafts : [];
  const has = (d) => !!d && d.travelers != null;
  const a = list.filter(has);
  if (!a.length || a.length === list.length) return rankDrafts(list, mode, opts);
  const x = rankDrafts(a, mode, opts); const y = rankDrafts(list.filter((d) => !has(d)), mode, opts);
  return { count: x.count + y.count, ordered: [...x.ordered, ...y.ordered] };
}

/** The words a sort tab puts beside its price: total travel time (out + back) for suggested, cheapest and fastest, stops in all for
 *  "Fewest stops" ("Nonstop", "1 stop", "2 stops"). Empty when the page did not give it: nothing is guessed. Works on drafts and kept fares. */
export function tabDetail(d, mode) {
  if (mode === 'stops') { const s = stopsOf(d); return s == null ? '' : s === 0 ? 'Nonstop' : s + (s === 1 ? ' stop' : ' stops'); }
  const t = travelOf(d); return t == null ? '' : minutesText(t);
}

/** The adapter from kept fare records (typed, pasted or found) into the ranker above, so Compare reuses it instead of forking it.
 *  Returns { count, ordered: [{ index, reason, flags }] } where `index` is the fare's place in `opts`; every fare comes back once.
 *  ASSUMPTION: a kept fare needs both its outbound and return durations to earn a time rank; a typed fare, or a one-way found fare,
 *  ranks on price alone and says "no times read". Only price, durations and stops are passed on: a site label or source never is. */
export function rankKept(opts, mode = 'suggested') {
  const list = Array.isArray(opts) ? opts : [];
  const input = list.map((o, i) => ({
    id: 'kept-' + i, total: o && o.total, durationMin: o && o.durationMin, stops: o && o.stops,
    back: o && o.back ? { durationMin: o.back.durationMin, stops: o.back.stops } : undefined,
  }));
  const r = rankDrafts(input, mode);
  const seen = new Set();
  const ordered = r.ordered.map((x) => { const index = Number(x.draft.id.slice(5)); seen.add(index); return { index, reason: x.reason, flags: [] }; });
  list.forEach((_, i) => { if (!seen.has(i)) ordered.push({ index: i, reason: '', flags: [] }); });
  return { count: r.count, ordered };
}

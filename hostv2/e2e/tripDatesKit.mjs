// ─── THE TRIP DATES KIT: ONE SEED, EVERY EXPECTED SPAN DERIVED (owner rules, 12/23/2026) ──
// Specs that check a trip's dates used to type "Jun 14–17 (3 nights)", "4 days" and each ISO day again
// in every test. The seed sentence and its two dates live here once; the span words, the day count and
// the list of days are DERIVED from dates, so a change of seed moves every expectation with it.
// No browser import: vitest guards this file (test/tripDatesKit.test.mjs).
export const SANTA_FE = "Mom's 80th birthday in Santa Fe New Mexico on June 14 2027, about 30 people flying in for 3 nights, dinner at an adobe courtyard, she uses a walker and the altitude is hard on her";
export const SANTA_FE_DATES = { date: '2027-06-14', endDate: '2027-06-17' };
const noon = (iso) => new Date(iso + 'T12:00:00');
const nextDay = (d) => { const n = new Date(d); n.setDate(n.getDate() + 1); return n; };
/** Every ISO day from `from` to `to`, both ends. */
export const eachDay = (from, to) => {
  const out = [];
  for (let d = noon(from); d <= noon(to); d = nextDay(d)) out.push(d.toLocaleDateString('en-CA'));
  return out;
};
/** Days an event spans, both ends counted: Jun 14 to Jun 17 is 4. */
export const daysIn = (from, to) => eachDay(from, to).length;
/** The span as every screen words it: "Jun 14–17 (3 nights)", or "Dec 30–Jan 2 (3 nights)" across a month. */
export const spanWords = (from, to) => {
  const f = noon(from); const t = noon(to); const n = daysIn(from, to) - 1;
  const mon = (d) => d.toLocaleDateString('en-US', { month: 'short' });
  const end = mon(f) === mon(t) ? String(t.getDate()) : mon(t) + ' ' + t.getDate();
  return `${mon(f)} ${f.getDate()}–${end} (${n} night${n === 1 ? '' : 's'})`;
};

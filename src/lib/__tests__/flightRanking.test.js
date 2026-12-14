// ─── A SUGGESTED ORDER FOR PASTED DRAFTS (owner 12/13/2026), explainable from the numbers read and nothing else ───
import { rankDrafts, draftFlags, RANK_MODES, rankDraftsCounted, tabDetail } from '../flightRanking';
import { parseFlightResults } from '../flightResultsText';
import fs from 'fs';
import path from 'path';

// a draft with a known total travel time (out + back minutes), and stops split evenly
const mk = (id, total, time, stops = 1, extra = {}) => ({ id, airline: 'X', total, currency: 'USD', stops, durationMin: time == null ? null : time - 100, back: { stops, durationMin: time == null ? null : 100, via: [], arriveDayOffset: 0 }, arriveDayOffset: 0, via: [], ...extra });
const ids = (r) => r.ordered.map((x) => x.draft.id);

describe('suggested order = price rank + travel-time rank', () => {
  test('ties on the sum go to fewer stops, then the lower price, then the earlier draft', () => {
    const d = [mk('D1', 300, 900, 2), mk('D2', 400, 600, 1), mk('D3', 350, 800, 1), mk('D4', 500, 1000, 1)];
    // price ranks D1 1, D3 2, D2 3, D4 4; time ranks D2 1, D3 2, D1 3, D4 4; sums D1 4, D2 4, D3 4, D4 8
    expect(ids(rankDrafts(d, 'suggested'))).toEqual(['D3', 'D2', 'D1', 'D4']);
  });
  test('a later draft never beats an earlier one it ties with on everything', () => {
    const d = [mk('A', 400, 600), mk('B', 400, 600), mk('C', 400, 600)];
    expect(ids(rankDrafts(d, 'suggested'))).toEqual(['A', 'B', 'C']);
  });
  test('the reason line is built from the real ranks', () => {
    const d = [300, 400, 500, 600, 700, 800].map((t, i) => mk('P' + i, t, [700, 500, 400, 300, 600, 900][i]));
    const r = rankDrafts(d, 'suggested');
    expect(r.count).toBe(6);
    expect(r.ordered.find((x) => x.draft.id === 'P1').reason).toBe('Suggested: 2nd cheapest of 6 and 3rd quickest');
  });
  test('input is not changed and the same input gives the same order', () => {
    const d = [mk('D1', 300, 900, 2), mk('D2', 400, 600)]; const copy = JSON.stringify(d);
    expect(ids(rankDrafts(d))).toEqual(ids(rankDrafts(d)));
    expect(JSON.stringify(d)).toBe(copy);
  });
});

describe('the other orders', () => {
  const d = [mk('A', 300, 700, 2), mk('B', 400, 300, 0), mk('C', 350, 500, 1)];
  test('cheapest, fastest, fewest stops', () => {
    expect(ids(rankDrafts(d, 'cheapest'))).toEqual(['A', 'C', 'B']);
    expect(ids(rankDrafts(d, 'fastest'))).toEqual(['B', 'C', 'A']);
    expect(ids(rankDrafts(d, 'stops'))).toEqual(['B', 'C', 'A']);
    expect(RANK_MODES.map((m) => m.key)).toEqual(['suggested', 'cheapest', 'fastest', 'stops']);
  });
  test('reasons carry the real gap to the cheapest and the quickest', () => {
    const c = rankDrafts(d, 'cheapest').ordered;
    expect(c[0].reason).toBe('Cheapest of 3 · 6h 40m longer than the quickest');
    expect(c[2].reason).toBe('3rd cheapest of 3 · quickest');
    const f = rankDrafts(d, 'fastest').ordered;
    expect(f[0].reason).toBe('Quickest of 3 · $100 more than the cheapest');
  });
});

describe('ties, missing times, one option', () => {
  test('equal prices share a rank and say so', () => {
    const r = rankDrafts([mk('A', 400, 600), mk('B', 400, 700), mk('C', 500, 650)], 'cheapest');
    expect(r.ordered[0].reason).toMatch(/^Tied cheapest of 3/);
    expect(r.ordered[1].reason).toMatch(/^Tied cheapest of 3/);
    expect(r.ordered[2].reason).toMatch(/^3rd cheapest of 3/);
  });
  test('all the same price: every draft is tied cheapest', () => {
    const r = rankDrafts([mk('A', 400, 600), mk('B', 400, 500), mk('C', 400, 700)], 'suggested');
    for (const x of r.ordered) expect(x.reason).toMatch(/tied cheapest of 3/);
    expect(ids(r)).toEqual(['B', 'A', 'C']);
  });
  test('a draft with no times is ranked on price alone and says "no times read"', () => {
    const r = rankDrafts([mk('A', 300, null), mk('B', 400, 300), mk('C', 500, 400)], 'suggested');
    const a = r.ordered.find((x) => x.draft.id === 'A');
    expect(a.reason).toBe('Suggested: cheapest of 3 · no times read, ranked on price only');
    expect(ids(r)[0]).toBe('A');
    expect(rankDrafts([mk('A', 300, null), mk('B', 400, 300)], 'fastest').ordered[1].draft.id).toBe('A');   // unknown times go last when sorting by time
  });
  test('one draft: only option read', () => {
    const r = rankDrafts([mk('A', 300, 500)], 'suggested');
    expect(r.ordered[0].reason).toBe('Only option read.');
    expect(rankDrafts([]).ordered).toEqual([]);
  });
  test('no reason line ever uses a verdict word', () => {
    const d = [mk('A', 300, 700, 2), mk('B', 400, 300, 0), mk('C', 350, null), mk('D', 350, 500)];
    for (const m of RANK_MODES) for (const x of rankDrafts(d, m.key).ordered) expect(x.reason).not.toMatch(/best|recommend|top pick|score|\/10/i);
  });
});

describe('flags are facts from the text, nothing more', () => {
  const lay = (m) => mk('L', 400, 600, 1, { back: { stops: 1, durationMin: 100, via: ['X'], arriveDayOffset: 0, layovers: [m] } });
  test('a layover of 5h00m is flagged, 4h59m is not, and the longest is named', () => {
    expect(draftFlags(lay(299))).toEqual([]);
    expect(draftFlags(lay(300))).toEqual(['Long layover 5h']);
    expect(draftFlags(lay(448))).toEqual(['Long layover 7h 28m']);
  });
  test('basic fares, a next-day arrival and two stops', () => {
    expect(draftFlags(mk('B', 400, 600, 1, { fareClass: 'Basic Economy' }))).toEqual(['Basic fare (bags may cost extra)']);
    expect(draftFlags(mk('B', 400, 600, 1, { fareClass: 'Main Base' }))).toEqual([]);
    expect(draftFlags(mk('N', 400, 600, 1, { arriveDayOffset: 1 }))).toEqual(['Arrives next day']);
    expect(draftFlags(mk('N', 400, 600, 1, { back: { stops: 1, durationMin: 100, arriveDayOffset: 1 } }))).toEqual(['Return arrives next day']);
    expect(draftFlags(mk('S', 400, 600, 1, { back: { stops: 2, durationMin: 100, arriveDayOffset: 0 } }))).toEqual(['2 stops']);
  });
  test('nothing is flagged when the text did not say it', () => {
    expect(draftFlags(mk('Z', 400, 600, 1))).toEqual([]);
    expect(draftFlags({ total: 400 })).toEqual([]);
  });
});

describe('on the real copies', () => {
  const fx = (n) => fs.readFileSync(path.join(__dirname, 'fixtures', n), 'utf8');
  test('layover durations are read from Kayak and flagged from them; ranking covers every option read', () => {
    const r = rankDrafts(parseFlightResults(fx('kayak-real-owner-paste-1adult.txt')).options, 'suggested');
    expect(r.count).toBe(10);
    expect(r.ordered).toHaveLength(10);
    const long = r.ordered.filter((x) => x.flags.some((f) => /Long layover/.test(f)));
    expect(long.length).toBeGreaterThan(0);   // CLT 5h 18m and others in the copy
    expect(r.ordered.some((x) => x.flags.includes('Basic fare (bags may cost extra)'))).toBe(true);
    expect(r.ordered.some((x) => x.flags.includes('Return arrives next day'))).toBe(true);
  });
});

describe('ranking over what is shown names the unfiltered count', () => {
  const d = [mk('A', 300, 700), mk('B', 400, 300), mk('C', 350, 500)];
  test('"of 3 shown, 12 read" in every order', () => {
    for (const m of RANK_MODES) for (const x of rankDrafts(d, m.key, { read: 12 }).ordered) expect(x.reason).toMatch(/of 3 shown, 12 read/);
  });
  test('the rank is over the shown ones only, and nothing changes when none are hidden', () => {
    expect(rankDrafts(d, 'cheapest', { read: 12 }).ordered[0].reason).toMatch(/^Cheapest of 3 shown, 12 read/);
    expect(rankDrafts(d, 'cheapest', { read: 3 }).ordered[0].reason).toBe('Cheapest of 3 · 6h 40m longer than the quickest');
    expect(rankDrafts([mk('A', 300, 700)], 'suggested', { read: 12 }).ordered[0].reason).toBe('Only option shown, 12 read.');
  });
});

// ─── the Compare order for fares already kept (owner 12/13/2026): one adapter into the same ranker ───
describe('rankKept', () => {
  const { rankKept } = require('../flightRanking');
  const kept = [
    { airline: 'Frontier', total: 461, stops: 1, durationMin: 760, back: { stops: 2, durationMin: 784 }, source: 'paste', label: 'Cheapest' },
    { airline: 'American', total: 670, stops: 1, durationMin: 379, back: { stops: 1, durationMin: 360 }, source: 'paste' },
    { airline: 'United', total: 590, stops: 1, durationMin: 515, back: { stops: 1, durationMin: 512 }, source: 'duffel' },
    { airline: 'Flybondi', total: 500 },                                   // typed: no times, no stops
    { airline: 'JetBlue', total: 933, stops: 0, durationMin: 360, back: { stops: 0, durationMin: 390 } },
  ];
  const order = (mode) => rankKept(kept, mode).ordered.map((x) => kept[x.index].airline);
  test('every kept fare comes back exactly once, in each order, and the input is untouched', () => {
    const copy = JSON.stringify(kept);
    for (const m of RANK_MODES) expect([...order(m.key)].sort()).toEqual(kept.map((k) => k.airline).sort());
    expect(JSON.stringify(kept)).toBe(copy);
  });
  test('the orders follow price, travel time and stops from the fares themselves', () => {
    expect(order('cheapest')).toEqual(['Frontier', 'Flybondi', 'United', 'American', 'JetBlue']);
    expect(order('fastest')).toEqual(['American', 'JetBlue', 'United', 'Frontier', 'Flybondi']);
    expect(order('stops')).toEqual(['JetBlue', 'United', 'American', 'Frontier', 'Flybondi']);
    expect(order('suggested')).toEqual(['Flybondi', 'American', 'Frontier', 'United', 'JetBlue']);
  });
  test('a fare with no times is ranked on price and says so; the others give real numbers', () => {
    const r = rankKept(kept, 'suggested').ordered;
    expect(r.find((x) => kept[x.index].airline === 'Flybondi').reason).toBe('Suggested: 2nd cheapest of 5 · no times read, ranked on price only');
    expect(r.find((x) => kept[x.index].airline === 'American').reason).toBe('Suggested: 4th cheapest of 5 and quickest of 4 with times');
    for (const m of RANK_MODES) for (const x of rankKept(kept, m.key).ordered) expect(x.reason).not.toMatch(/best|recommend|top pick|score|\/10/i);
  });
  test('a site label on a kept fare never changes the order', () => {
    const bare = kept.map(({ label, ...rest }) => rest);
    expect(rankKept(bare, 'suggested').ordered.map((x) => x.index)).toEqual(rankKept(kept, 'suggested').ordered.map((x) => x.index));
  });
  test('a fare the ranker cannot read is still returned (nothing is hidden), at the end', () => {
    const odd = [...kept, { airline: 'Odd', total: 0 }];
    const r = rankKept(odd, 'cheapest').ordered;
    expect(r).toHaveLength(6);
    expect(r[5]).toMatchObject({ index: 5, reason: '' });
  });
});

// ─── a fare with no traveler count is "as listed": never the source of a tab answer, ranked after the counted fares (flights redesign ruling 6, 12/13/2026) ───
describe('rankDraftsCounted: an as-listed fare ranks after counted fares and never answers a tab', () => {
  const counted = (id, total, time, stops = 1) => mk(id, total, time, stops, { travelers: 2 });
  const asListed = (id, total, time, stops = 1) => mk(id, total, time, stops, { travelers: null });
  test('an as-listed fare that is cheapest, quickest and fewest-stops still comes after every counted fare in every mode', () => {
    const d = [counted('C1', 500, 900, 2), asListed('L1', 100, 100, 0), counted('C2', 600, 800, 1)];
    for (const m of RANK_MODES) {
      const r = rankDraftsCounted(d, m.key).ordered.map((x) => x.draft.id);
      expect([m.key, r.slice(0, 2).sort()]).toEqual([m.key, ['C1', 'C2']]); expect([m.key, r[2]]).toEqual([m.key, 'L1']);
    }
    expect(rankDraftsCounted(d, 'cheapest').ordered[0].draft.id).toBe('C1');
  });
  test('with nobody counted it is rankDrafts unchanged, and with everybody counted too', () => {
    const none = [asListed('A', 300, 900), asListed('B', 200, 800)]; const all = [counted('A', 300, 900), counted('B', 200, 800)];
    for (const m of RANK_MODES) { expect(ids(rankDraftsCounted(none, m.key))).toEqual(ids(rankDrafts(none, m.key))); expect(ids(rankDraftsCounted(all, m.key))).toEqual(ids(rankDrafts(all, m.key))); }
  });
});

describe('tabDetail: what a tab says beside the price', () => {
  test('travel time for suggested, cheapest and fastest; stops for fewest stops; nothing when it was not read', () => {
    const d = mk('A', 300, 739, 1);
    expect(tabDetail(d, 'cheapest')).toBe('12h 19m'); expect(tabDetail(d, 'fastest')).toBe('12h 19m'); expect(tabDetail(d, 'suggested')).toBe('12h 19m');
    expect(tabDetail(d, 'stops')).toBe('2 stops'); expect(tabDetail(mk('B', 300, 600, 0), 'stops')).toBe('Nonstop'); expect(tabDetail(mk('C', 300, 600, 1), 'stops')).toBe('2 stops');
    expect(tabDetail(mk('E', 300, null), 'fastest')).toBe('');
    expect(tabDetail({ total: 300, stops: 1 }, 'stops')).toBe('1 stop');          // a one-way fare: one stop
  });
});

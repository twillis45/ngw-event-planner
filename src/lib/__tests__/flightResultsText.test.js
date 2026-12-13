// ─── PASTE WHAT KAYAK OR SKYSCANNER SHOWS (owner 12/13/2026, option 1 for both sites) ───
// The host copies the results text from the site's page and pastes it. The parser is pure: no fetch, no site is called.
// The fixtures are real page text copied from each site on 12/13/2026 (BWI to CUN, 1/15/2027 to 1/20/2027).
// This is what the parser was tested against: three cards from each site, and no more.
import fs from 'fs';
import path from 'path';
import { parseFlightResults, looksLikeResults, pasteSourceLine, NOTHING_READ, withTravelers } from '../flightResultsText';
import { cleanOffer } from '../fareLookup';

const fx = (n) => fs.readFileSync(path.join(__dirname, 'fixtures', n), 'utf8');
const SKY = fx('skyscanner-bwi-cun.txt');
const KAYAK = fx('kayak-bwi-cun.txt');

describe('Skyscanner (sentence-structured)', () => {
  const r = parseFlightResults(SKY);
  test('reads the site and three options, none skipped', () => {
    expect(r.site).toBe('Skyscanner');
    expect(r.options).toHaveLength(3);
    expect(r.skipped).toBe(0);
    expect(r.reason).toBe('');
  });
  test('option 1: one airline, both legs, one stop in Charlotte', () => {
    const o = r.options[0];
    expect(o.airline).toBe('American Airlines');
    expect(o.total).toBe(670);
    expect([o.departAt, o.arriveAt, o.arriveDayOffset]).toEqual(['T06:00:00', 'T12:19:00', 0]);
    expect([o.stops, o.via, o.durationMin]).toEqual([1, ['Charlotte Douglas'], 379]);
    expect(o.back).toEqual({ departAt: 'T17:15:00', arriveAt: 'T23:15:00', arriveDayOffset: 0, stops: 1, via: ['Charlotte Douglas'], durationMin: 360 });
    expect(o.from).toBe('Baltimore Washington International');
  });
  test('option 2: two airlines, arrives the next day, the from-price, and the self-transfer warning is kept', () => {
    const o = r.options[1];
    expect(o.airline).toBe('Frontier Airlines and jetBlue');
    expect(o.total).toBe(452);
    expect([o.departAt, o.arriveAt, o.arriveDayOffset]).toEqual(['T21:25:00', 'T10:05:00', 1]);
    expect([o.stops, o.via, o.durationMin]).toEqual([1, ['Atlanta Hartsfield-Jackson'], 760]);
    expect(o.back.via).toEqual(['Fort Lauderdale International']);
    expect([o.back.departAt, o.back.arriveAt, o.back.durationMin]).toEqual(['T17:20:00', 'T23:50:00', 390]);
    expect(o.note).toMatch(/Self-transfer/i);
  });
  test('option 5 (numbers are the site\'s own): United, trailing dots on the airport name removed', () => {
    const o = r.options[2];
    expect([o.airline, o.total, o.stops, o.via]).toEqual(['United', 684, 1, ['Houston George Bush Intercntl']]);
    expect([o.arriveAt, o.durationMin, o.back.durationMin]).toEqual(['T13:34:00', 454, 466]);
    expect(o.note).toBeUndefined();
  });
  test('"4 deals from $452" takes the from-price, also when the sentence has no total', () => {
    const t = 'Flight option 2: Total cost $999.\nOutbound flight with Frontier Airlines.\nDeparting from BWI at 9:25 PM, arriving in Cancun at 10:05 AM, one day later.\nIndirect flight taking 12 hours 40 minutes with one stop in Atlanta.\nInbound flight with jetBlue.\nDeparting from Cancun at 5:20 PM, arriving in BWI at 11:50 PM.\nIndirect flight taking 6 hours 30 minutes with one stop in Fort Lauderdale.\n9:25 PM\nBWI\n+7% CO₂e\n4 deals from\n$452\nSelect\n';
    expect(parseFlightResults(t).options[0].total).toBe(452);
    expect(parseFlightResults(t.replace('Total cost $999.', '')).options[0].total).toBe(452);
  });
  test('a nonstop reads as zero stops and no layover', () => {
    const t = 'Flight option 1: Total cost $300.\nOutbound flight with Delta.\nDeparting from BWI at 7:05 AM, arriving in Cancun at 10:20 AM.\nDirect flight taking 3 hours 15 minutes.\nInbound flight with Delta.\nDeparting from Cancun at 1:09 PM, arriving in BWI at 5:38 PM.\nDirect flight taking 3 hours 29 minutes.\n';
    const o = parseFlightResults(t).options[0];
    expect([o.stops, o.via, o.back.stops, o.durationMin]).toEqual([0, [], 0, 195]);
  });
  test('an option with no inbound leg, or no price, is skipped and counted, never filled in', () => {
    const oneWay = 'Flight option 3: Total cost $400.\nOutbound flight with Delta.\nDeparting from BWI at 7:05 AM, arriving in Cancun at 10:20 AM.\nDirect flight taking 3 hours 15 minutes.\n';
    const noPrice = SKY.split('Flight option 5')[1].replace('Total cost $684', 'Total cost');
    const r2 = parseFlightResults(SKY + '\n' + oneWay);
    expect(r2.options).toHaveLength(3);
    expect(r2.skipped).toBe(1);
    expect(parseFlightResults('Flight option 5' + noPrice).options).toHaveLength(0);
  });
});

describe('Kayak (line-structured)', () => {
  const r = parseFlightResults(KAYAK);
  test('reads the site and three cards', () => {
    expect(r.site).toBe('Kayak');
    expect(r.options).toHaveLength(3);
    expect(r.skipped).toBe(0);
  });
  test('card 1: two airlines, +1 arrival, layover airport codes, the fare class as Kayak printed it', () => {
    const o = r.options[0];
    expect(o.airline).toBe('Frontier and JetBlue');
    expect(o.total).toBe(556);
    expect(o.fareClass).toBe('Basic + Main Base');
    expect([o.departAt, o.arriveAt, o.arriveDayOffset, o.stops, o.via, o.durationMin]).toEqual(['T21:25:00', 'T10:05:00', 1, 1, ['ATL'], 760]);
    expect(o.back).toEqual({ departAt: 'T13:05:00', arriveAt: 'T21:27:00', arriveDayOffset: 0, stops: 1, via: ['FLL'], durationMin: 502, layovers: [219] });
    expect([o.from, o.to]).toEqual(['BWI', 'CUN']);
  });
  test('card 2: the two-stop return, with both layover codes and a +1 arrival', () => {
    const o = r.options[1];
    expect([o.airline, o.total, o.fareClass]).toEqual(['Frontier', 461, 'Basic']);
    expect(o.back).toEqual({ departAt: 'T11:35:00', arriveAt: 'T00:39:00', arriveDayOffset: 1, stops: 2, via: ['ORD', 'MCO'], durationMin: 784, layovers: [142, 60] });
  });
  test('card 3: $1,011 reads as 1011, and the bag counts between the legs and the price are not a price', () => {
    const o = r.options[2];
    expect([o.airline, o.total, o.stops, o.fareClass]).toEqual(['Aeromexico', 1011, 1, 'Classic']);
    expect([o.departAt, o.arriveAt]).toEqual(['T07:19:00', 'T13:45:00']);
    expect([o.back.departAt, o.back.arriveAt]).toEqual(['T16:30:00', 'T22:41:00']);
  });
  test('an ad row ("Book on Expedia" and a price, no flights) is skipped and counted', () => {
    const r2 = parseFlightResults(KAYAK + 'Book on Expedia\n$489\nSelect\n');
    expect(r2.options).toHaveLength(3);
    expect(r2.skipped).toBe(1);
  });
  test('an ad between two cards does not steal the price of the card before it', () => {
    const cards = KAYAK.split('Compare flights once the results have fully loaded.\n');
    const t = cards[0] + 'Compare flights once the results have fully loaded.\nSponsored\nBook on Expedia\n$489\nSelect\n' + cards.slice(1).join('Compare flights once the results have fully loaded.\n');
    const r2 = parseFlightResults(t);
    expect(r2.options.map((o) => o.total)).toEqual([556, 461, 1011]);
    expect(r2.skipped).toBe(1);
  });
  test('a card with an outbound leg and no return, or a pair with no price, is skipped', () => {
    const outOnly = '9:25 pm – 10:05 am+1\nFrontier\n1 stop\nATL\n7h 28m layover, Atlanta Hartsfield-Jackson\n12h 40m\nBWI\n-\nCUN\n$300\nSelect\n';
    expect(parseFlightResults(KAYAK + outOnly).options).toHaveLength(3);
    expect(parseFlightResults(KAYAK + outOnly).skipped).toBeGreaterThanOrEqual(1);
    const pair = KAYAK.split('Compare flights')[0].replace('$556', '');
    expect(parseFlightResults(pair).options).toHaveLength(0);
  });
  test('a return that does not run back along the outbound is not a pair', () => {
    const t = KAYAK.split('Compare flights')[0].replace(/CUN\n-\nBWI\n0/, 'CUN\n-\nMIA\n0');
    expect(parseFlightResults(t).options).toHaveLength(0);
  });
  test('a nonstop card reads as zero stops', () => {
    const t = '7:05 am – 10:20 am\nDelta\nNonstop\n3h 15m\nBWI\n-\nCUN\n1:09 pm – 5:38 pm\nDelta\nNonstop\n3h 29m\nCUN\n-\nBWI\n$612\nMain\nSelect\n';
    const o = parseFlightResults(t).options[0];
    expect([o.stops, o.via, o.back.stops, o.durationMin, o.total]).toEqual([0, [], 0, 195, 612]);
  });
});

describe('what comes in', () => {
  test('garbage reads nothing and says why', () => {
    const r = parseFlightResults('hello there\nthis is not a flight list\nmilk, eggs');
    expect(r.options).toEqual([]);
    expect(r.reason).toBe(NOTHING_READ);
    expect(NOTHING_READ).toBe('Couldn’t read any fares from that text. Paste the results list from Kayak or Skyscanner.');
  });
  test('empty and non-text input read nothing and say why', () => {
    for (const x of ['', '   \n  ', null, undefined, 42]) expect(parseFlightResults(x)).toEqual({ site: null, options: [], skipped: 0, reason: NOTHING_READ, travelers: null });
  });
  test('prices in another money are not read as dollars, and the reason says so', () => {
    const r = parseFlightResults(KAYAK.replace(/\$/g, '€'));
    expect(r.options).toEqual([]);
    expect(r.reason).toMatch(/dollar/i);
  });
  test('CRLF, tabs, trailing spaces and non-breaking spaces read the same as the original', () => {
    const messy = (s) => s.replace(/\n/g, '\r\n').replace(/ (AM|PM|am|pm)\b/g, ' $1').replace(/^/gm, ' \t').replace(/$/gm, '  ');
    for (const t of [SKY, KAYAK]) {
      const a = parseFlightResults(t); const b = parseFlightResults(messy(t));
      expect(b.options).toEqual(a.options);
      expect(b.site).toBe(a.site);
    }
  });
  test('a long page with chrome around the cards still reads the cards', () => {
    const t = 'Skip to main content\nFilters\nStops\nNonstop\n$300\n\n' + KAYAK + '\nShow more results\nPrivacy\n';
    const r = parseFlightResults(t);
    expect(r.options.map((o) => o.total)).toEqual([556, 461, 1011]);
  });
  test('ids are unique per option and stable for the same paste', () => {
    const a = parseFlightResults(KAYAK).options.map((o) => o.id);
    expect(new Set(a).size).toBe(3);
    expect(parseFlightResults(KAYAK).options.map((o) => o.id)).toEqual(a);
  });
  test('every option passes the existing offer cleaner (same shape as a found fare)', () => {
    for (const t of [SKY, KAYAK]) for (const o of parseFlightResults(t).options) {
      const c = cleanOffer(o);
      expect(c).not.toBeNull();
      expect(c.back.departAt).toBe(o.back.departAt);
      expect(c.total).toBe(o.total);
    }
  });
});

describe('the field decides', () => {
  test('a link is a link; many lines of text are results; one stray line is neither', () => {
    expect(looksLikeResults('https://www.kayak.com/flights/IAD-CUN/2027-03-13')).toBe(false);
    expect(looksLikeResults('  https://www.skyscanner.com/transport/flights/dca/cun/270313/  ')).toBe(false);
    expect(looksLikeResults(KAYAK)).toBe(true);
    expect(looksLikeResults(SKY)).toBe(true);
    expect(looksLikeResults('just one line')).toBe(false);
    expect(looksLikeResults('')).toBe(false);
  });
  test('the source tag says where it came from and when, and never Duffel', () => {
    expect(pasteSourceLine({ source: 'paste', site: 'Kayak', searchedAt: '2026-12-13T20:42:00Z' }, 'America/New_York')).toBe('From Kayak, pasted · 3:42 PM');
    expect(pasteSourceLine({ source: 'paste', site: 'Skyscanner', searchedAt: '2026-12-13T20:42:00Z' }, 'America/New_York')).toBe('From Skyscanner, pasted · 3:42 PM');
    expect(pasteSourceLine({ source: 'paste', site: 'Kayak', searchedAt: '2026-12-13T20:42:00Z' }, 'America/New_York')).not.toMatch(/duffel/i);
  });
});

describe('the return line carries a next-day arrival', () => {
  const { backLine } = require('../fareLookup');
  test('"+1" shows after the arrival clock when the page said it, and not otherwise', () => {
    expect(backLine({ back: { departAt: 'T11:35:00', arriveAt: 'T00:39:00', arriveDayOffset: 1, stops: 2, durationMin: 784 } })).toBe('Back 11:35a → 12:39a +1 · 2 stops · 13h 4m');
    expect(backLine({ back: { departAt: 'T13:05:00', arriveAt: 'T21:27:00', arriveDayOffset: 0, stops: 1, durationMin: 502 } })).toBe('Back 1:05p → 9:27p · 1 stop · 8h 22m');
  });
});

// ─── THE OWNER'S REAL KAYAK COPY (12/13/2026, 1 adult), a second layout from the same site ───
// Each leg starts with a bare airline line, then the time range, then the airline again; the layover is one line
// ("CLT 1h 19m layover, Charlotte Douglas"); bag counts and a fare class follow the legs; ads and promos are mixed in.
describe('Kayak, the owner\'s real copy (second layout)', () => {
  const REAL = fx('kayak-real-owner-paste-1adult.txt');
  const r = parseFlightResults(REAL);
  const by = (airline, total) => r.options.filter((o) => o.airline === airline && o.total === total);
  test('reads ten organic cards and counts four ads, and the site is Kayak', () => {
    expect(r.site).toBe('Kayak');
    expect(r.options).toHaveLength(10);
    expect(r.skipped).toBe(4);   // Expedia card, JustFly promo, Puerto Rico promo, CheapTicketsDeal promo: ad blocks, not lines
    expect(r.reason).toBe('');
  });
  test('the first organic card: American, out 6:00 am to 12:19 pm via CLT, back 5:15 pm to 11:15 pm via CLT, $670 Basic Economy', () => {
    const o = r.options[0];
    expect([o.airline, o.total, o.fareClass, o.label]).toEqual(['American Airlines', 670, 'Basic Economy', 'Best']);
    expect([o.departAt, o.arriveAt, o.stops, o.via, o.durationMin]).toEqual(['T06:00:00', 'T12:19:00', 1, ['CLT'], 379]);
    expect(o.back).toEqual({ departAt: 'T17:15:00', arriveAt: 'T23:15:00', arriveDayOffset: 0, stops: 1, via: ['CLT'], durationMin: 360, layovers: [100] });
    expect([o.from, o.to]).toEqual(['BWI', 'CUN']);
  });
  test('the "Cheapest" card: Frontier and JetBlue, $534, back through FLL', () => {
    const o = r.options[1];
    expect([o.airline, o.total, o.fareClass, o.label]).toEqual(['Frontier and JetBlue', 534, 'Basic + Main Base', 'Cheapest']);
    expect(o.back).toMatchObject({ departAt: 'T17:20:00', arriveAt: 'T23:50:00', via: ['FLL'], durationMin: 390 });
  });
  test('United $674, Southwest $737 Basic, JetBlue $933 Main Base: bag counts are not fares or fare classes', () => {
    expect(by('United Airlines', 674)[0]).toMatchObject({ fareClass: 'Basic Economy', via: ['IAH'] });
    expect(by('Southwest', 737)[0].fareClass).toBe('Basic');
    expect(by('JetBlue', 933)[0]).toMatchObject({ fareClass: 'Main Base', departAt: 'T08:00:00' });
    for (const o of r.options) expect(['0', '1']).not.toContain(o.fareClass);
  });
  test('a next-day return and a two-airport name are read', () => {
    const o = r.options.find((x) => x.back.via[0] === 'ORD');
    expect(o.back).toMatchObject({ departAt: 'T16:07:00', arriveAt: 'T00:15:00', arriveDayOffset: 1 });
  });
  test('ads and promos are never fares: Expedia $556, JustFly $401, CheapTicketsDeal $944', () => {
    const totals = r.options.map((o) => o.total);
    for (const bad of [556, 401, 944]) expect(totals).not.toContain(bad);
    expect(r.options.every((o) => o.airline !== 'Expedia' && o.airline !== 'JustFly')).toBe(true);
  });
  test('header filters ("Fri 1:00 AM / 11:00 PM", price-by-airline) and hotel cards ($365 / night) are not fares', () => {
    const totals = r.options.map((o) => o.total);
    for (const bad of [365, 165, 801, 380, 678, 687, 45]) expect(totals).not.toContain(bad);
    expect(totals.sort((a, b) => a - b)).toEqual([534, 655, 670, 670, 670, 670, 674, 683, 737, 933]);
  });
  test('the old Kayak and Skyscanner copies still read as before', () => {
    expect(parseFlightResults(KAYAK).options.map((o) => o.total)).toEqual([556, 461, 1011]);
    expect(parseFlightResults(SKY).options.map((o) => o.total)).toEqual([670, 452, 684]);
  });
  test('long text that reads nothing says how many lines it read, not that it skipped them', () => {
    const lost = REAL.replace(/ – /g, ' to ');
    const x = parseFlightResults(lost);
    expect(x.options).toEqual([]);
    expect(x.reason).toMatch(/Read 0 of \d+ lines; the page layout may differ/);
    expect(x.skipped).toBe(0);
  });
});

// ─── HOW MANY TRAVELERS THE SEARCH WAS FOR (owner ruling 12/13/2026): read when the page says, asked when it does not ───
describe('the traveler count', () => {
  const REAL = fx('kayak-real-owner-paste-1adult.txt');
  test('"1 adult" on the real Kayak copy is read, and every option carries it', () => {
    const r = parseFlightResults(REAL);
    expect(r.travelers).toBe(1);
    expect(r.options.every((o) => o.travelers === 1)).toBe(true);
  });
  test('SYNTHETIC (not a real copy): "2 adults" is read as 2, and the per-person figure is the listed total divided by 2', () => {
    const r = parseFlightResults(REAL.replace(/1 adult/g, '2 adults'));
    expect(r.travelers).toBe(2);
    const o = withTravelers(r.options[0], r.options[0].travelers);
    expect([o.listedTotal, o.total, o.travelers]).toEqual([670, 335, 2]);
    expect(withTravelers({ ...r.options[0], total: 1011 }, 2).total).toBe(505.5);
  });
  test('a count we have not seen the page write is never guessed: children, other words, a clash, or no count at all read as unknown', () => {
    for (const swap of ['2 adults, 1 child', '1 adult, 1 child', '3 travelers', '1 passenger']) {
      const r = parseFlightResults(REAL.replace(/1 adult/g, swap));
      expect(r.travelers).toBeNull();
      expect(r.options.every((o) => o.travelers === null)).toBe(true);
    }
    expect(parseFlightResults(REAL.replace(/1 adult\n/g, '1 adult\n1 child\n')).travelers).toBeNull();   // adults plus a child line: the count is not just adults
    expect(parseFlightResults(REAL.replace('1 adult', '2 adults')).travelers).toBeNull();   // one line says 1, the other 2: a clash
    expect(parseFlightResults(KAYAK).travelers).toBeNull();                                  // the first Kayak copy carries no count
    expect(parseFlightResults(SKY).travelers).toBeNull();                                    // nor does the Skyscanner copy
  });
  test('withTravelers leaves a draft alone when there is no usable count, and keeps the listed total', () => {
    const o = parseFlightResults(KAYAK).options[0];
    expect(withTravelers(o, null)).toBe(o);
    expect(withTravelers(o, 0)).toBe(o);
    expect(withTravelers(o, 2.5)).toBe(o);
    expect(withTravelers(o, 1)).toMatchObject({ total: 556, listedTotal: 556, travelers: 1 });
  });
});

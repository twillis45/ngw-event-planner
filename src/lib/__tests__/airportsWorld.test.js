// ─── AIRPORT SEARCH FINDS THE WORLD, BY CITY OR BY CODE (owner 12/13/2026) ───
// The curated U.S. list stays first-class and sync. The world list (OurAirports, public domain: every airport with
// airline service and an IATA code) loads on demand, and search then covers both.
const { airportSearch, airportByCodeOrName, airportPicks, loadWorldAirports, nearestAirports } = require('../airports');

beforeAll(async () => { await loadWorldAirports(); });

const codes = (q, n = 8) => airportSearch(q, n).map((a) => a.code);

test('by code, anywhere', () => {
  expect(codes('LHR')[0]).toBe('LHR');
  expect(codes('cdg')[0]).toBe('CDG');
  expect(codes('NRT')[0]).toBe('NRT');
  expect(codes('SYD')[0]).toBe('SYD');
  expect(codes('JNB')[0]).toBe('JNB');
});

test('by city, anywhere', () => {
  expect(codes('london')).toContain('LHR');
  expect(codes('paris')).toEqual(expect.arrayContaining(['CDG']));
  expect(codes('tokyo')).toEqual(expect.arrayContaining(['HND']));
  expect(codes('sydney')).toContain('SYD');
  expect(codes('dubai')).toContain('DXB');
});

test('accents do not get in the way, either direction', () => {
  expect(codes('zurich')).toContain('ZRH');
  expect(codes('zürich')).toContain('ZRH');
  expect(codes('sao paulo')).toContain('GRU');
});

test('a country name finds its airports', () => {
  expect(codes('japan', 100)).toEqual(expect.arrayContaining(['NRT', 'HND']));
});

test('the U.S. list still leads for U.S. queries and is not duplicated', () => {
  expect(codes('orlando')[0]).toBe('MCO');
  expect(codes('BWI')[0]).toBe('BWI');
  expect(airportSearch('BWI', 20).filter((a) => a.code === 'BWI')).toHaveLength(1);
});

test('exact resolve and the field suggestions work for a world airport', () => {
  expect(airportByCodeOrName('lhr').name).toMatch(/Heathrow/);
  const p = airportPicks('heathrow', 'code')[0];
  expect(p.value).toBe('LHR');
  expect(p.hint).toMatch(/London/);
  expect(p.hint).toMatch(/United Kingdom|GB/);
});

test('a city shows without its district note', () => {
  const a = airportSearch('CDG')[0];
  expect(a.city).toBe('Paris');
});

test('nearest airports now cover a venue abroad', () => {
  // Lisbon, Portugal
  expect(nearestAirports(38.72, -9.14, 1)[0].code).toBe('LIS');
});

test('every world row is well-formed', () => {
  const all = airportSearch('a', 5000);
  expect(all.length).toBeGreaterThan(100);
  for (const a of airportSearch('international', 300)) {
    expect(a.code).toMatch(/^[A-Z]{3}$/);
    expect(Math.abs(a.lat)).toBeLessThanOrEqual(90);
    expect(Math.abs(a.lon)).toBeLessThanOrEqual(180);
  }
});

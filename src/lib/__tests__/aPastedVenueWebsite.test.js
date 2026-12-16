// ─── A PASTED VENUE WEBSITE: READ, OFFERED, CONFIRMED (owner 12/15/2026: "find nizuc.com for venue") ──
// The server reads one page and returns facts (backend/tests/test_venue_read.py guards the fetch). This file is the
// client's half: the read is a pure ask that writes nothing; the facts become a venue ONLY through the one venue
// writer, and only when the host confirms. Facts below are the shapes the endpoint returns for the hand-written
// fixtures (backend/tests/fixtures/venue); nizuc.com is the facts-only record of its home page.
import { looksLikeWebsite, readVenueSite, siteSummary, venuePatchFromSite, NOTHING_FOUND } from '../venueRead';
import { venueFor } from '../venueFor';
import { phoneHref } from '../contactFormat';
import { countryCodeOf } from '../abroadPlace';

const FACTS = (o = {}) => ({ name: '', kind: '', street: '', city: '', region: '', postcode: '', country: '', addressText: '',
  phone: '', email: '', sourceHost: 'www.example-resort.test', found: [], ...o });
const CASA = FACTS({ name: 'Casa Example Resort & Spa', kind: 'Hotel', street: 'Carretera Ejemplo km 12', city: 'Playa Ejemplo',
  region: 'Quintana Roo', postcode: '77500', country: 'MX', phone: '+52 984 555 0100', email: 'reservas@example-resort.test',
  found: ['name', 'address', 'phone', 'email'] });
const NIZUC = FACTS({ name: 'Nizuc Resort & Spa', phone: '1-855-696-4982', sourceHost: 'www.nizuc.com', found: ['name', 'phone'] });

describe('a. what counts as a website', () => {
  test.each(['nizuc.com', 'www.nizuc.com', 'https://www.nizuc.com/', 'http://nizuc.com/en/contact?x=1'])('%s is', (t) => expect(looksLikeWebsite(t)).toBe(true));
  test.each(['Nizuc', 'Elm Court Hall', '42 Elm Ct, Springfield', 'a b.com', '', 'ftp://x.com'])('%j is not', (t) => expect(looksLikeWebsite(t)).toBe(false));
});

describe('b. the read asks and writes nothing', () => {
  const ok = (body) => jest.fn(async () => ({ ok: true, status: 200, json: async () => body }));
  test('it posts only the link, to the venue route', async () => {
    const f = ok(CASA);
    const r = await readVenueSite('www.nizuc.com', { base: 'https://api.test', fetchImpl: f });
    expect(f).toHaveBeenCalledTimes(1);
    const [url, init] = f.mock.calls[0];
    expect(url).toBe('https://api.test/api/venue/read');
    expect(JSON.parse(init.body)).toEqual({ url: 'https://www.nizuc.com' });
    expect(init.credentials).toBeUndefined();
    expect(r.ok).toBe(true);
  });
  test('a page with nothing in it is said in plain words', async () => {
    const r = await readVenueSite('https://venue-example.com', { base: 'https://api.test', fetchImpl: ok(FACTS()) });
    expect(r).toEqual({ ok: false, reason: NOTHING_FOUND });
    expect(NOTHING_FOUND).toBe('We couldn’t read that page. Type the venue instead.');
  });
  test('a refusal from the server keeps its own sentence', async () => {
    const f = jest.fn(async () => ({ ok: false, status: 502, json: async () => ({ detail: 'That site wouldn’t let us read the page.' }) }));
    const r = await readVenueSite('https://venue-example.com', { base: 'https://api.test', fetchImpl: f });
    expect(r.ok).toBe(false);
    expect(r.reason).toBe('That site wouldn’t let us read the page. Type the venue instead.');
  });
  test('offline is its own sentence, and not switched on is another', async () => {
    const off = await readVenueSite('https://venue-example.com', { base: 'https://api.test', fetchImpl: jest.fn(async () => { throw new Error('net'); }) });
    expect(off.reason).toBe('We couldn’t reach the app just now. Type the venue instead.');
    const none = await readVenueSite('https://venue-example.com', { base: '', fetchImpl: jest.fn() });
    expect(none.reason).toBe('Reading a website isn’t switched on here. Type the venue instead.');
  });
  test('a link that is not a website is not sent at all', async () => {
    const f = jest.fn();
    const r = await readVenueSite('Elm Court Hall', { base: 'https://api.test', fetchImpl: f });
    expect(f).not.toHaveBeenCalled();
    expect(r.ok).toBe(false);
  });
});

describe('c. the card shows the facts with their source', () => {
  test('a full read: name, address, phone and email, each from the page', () => {
    const c = siteSummary(CASA);
    expect(c.name).toBe('Casa Example Resort & Spa');
    expect(c.address).toBe('Carretera Ejemplo km 12, Playa Ejemplo, Quintana Roo, Mexico');
    expect(c.phone).toBe('+52 984 555 0100');
    expect(c.phoneHref).toBe('tel:+529845550100');
    expect(c.source).toBe('www.example-resort.test');
  });
  test('nizuc.com: a name and one phone, no address, and the card says so', () => {
    const c = siteSummary(NIZUC);
    expect(c.name).toBe('Nizuc Resort & Spa');
    expect(c.address).toBe('');
    expect(c.phone).toBe('1-855-696-4982');
    expect(c.source).toBe('www.nizuc.com');
  });
  test('no phone on the page: none is made up', () => {
    const c = siteSummary(FACTS({ name: 'Hall', found: ['name'] }));
    expect(c.phone).toBe('');
    expect(c.phoneHref).toBe(null);
  });
  test('a phone that is not a number gets no tel link', () => expect(phoneHref('call us')).toBe(null));
  test('countries are read from a name or a code; unknown is left alone', () => {
    expect(countryCodeOf('Mexico')).toBe('MX');
    expect(countryCodeOf('mx')).toBe('MX');
    expect(countryCodeOf('United States')).toBe('US');
    expect(countryCodeOf('Narnia')).toBe('');
  });
});

describe('d. Use these writes through the one venue writer', () => {
  test('a place in Mexico: country and region land as fields, the phone with its source', () => {
    const { patch } = venuePatchFromSite({}, CASA);
    expect(patch.venue).toBe('Casa Example Resort & Spa');
    expect(patch.venueCountry).toBe('MX');
    expect(patch.venueRegion).toBe('Quintana Roo');
    expect(patch.venueStreet).toBe('Carretera Ejemplo km 12');
    expect(patch.venuePhone).toBe('+52 984 555 0100');
    expect(patch.venueEmail).toBe('reservas@example-resort.test');
    expect(patch.venueContactFrom).toBe('www.example-resort.test');
    const vf = venueFor(patch);
    expect(vf.townLine).toBe('Playa Ejemplo, Quintana Roo, Mexico');
    expect(vf.fullAddress).toBe('Carretera Ejemplo km 12, Playa Ejemplo, Quintana Roo, Mexico');
    expect(vf.isSet).toBe(true);
  });
  test('a US place reads its state and ZIP the way a lookup pick does', () => {
    const f = FACTS({ name: 'The Example Hall', street: '12 Sample Row', city: 'Exampleton', region: 'Maryland', postcode: '21401', country: 'United States', found: ['name', 'address'] });
    const { patch } = venuePatchFromSite({}, f);
    expect(patch.venueState).toBe('MD');
    expect(patch.venueZip).toBe('21401');
    expect(patch.venueCountry).toBeUndefined();
    expect(venueFor(patch).fullAddress).toBe('12 Sample Row, Exampleton, MD 21401');
  });
  test('an address the page only wrote as one line is kept as that line', () => {
    const f = FACTS({ name: 'Harbor Room', addressText: '1 Wharf Lane, Exampleport, Nova Scotia B0J 1A0, Canada', found: ['name', 'address'] });
    const { patch } = venuePatchFromSite({}, f);
    expect(patch.venue).toBe('Harbor Room');
    expect(patch.venueAddress).toBe('1 Wharf Lane, Exampleport, Nova Scotia B0J 1A0, Canada');
  });
  test('nizuc.com alone: the name and the phone, no town invented', () => {
    const { patch } = venuePatchFromSite({}, NIZUC);
    expect(patch.venue).toBe('Nizuc Resort & Spa');
    expect(patch.venuePhone).toBe('1-855-696-4982');
    expect(patch.venueContactFrom).toBe('www.nizuc.com');
    expect(patch.venueCity).toBeUndefined();
    expect(patch.venueCountry).toBeUndefined();
    expect(venueFor(patch).isSet).toBe(true);
  });
  test('a phone the host adds herself carries no site as its source', () => {
    const { patch } = venuePatchFromSite({}, FACTS({ name: 'Hall', found: ['name'] }), { phone: '(410) 555-0100' });
    expect(patch.venuePhone).toBe('(410) 555-0100');
    expect(patch.venueContactFrom).toBe('');
  });
  test('nothing found writes nothing', () => expect(venuePatchFromSite({}, FACTS())).toBe(null));
});

describe('e. the saved contact is read back through venueFor, with where it came from', () => {
  test('phone, email and source are published by the one reader', () => {
    const vf = venueFor(venuePatchFromSite({}, NIZUC).patch);
    expect(vf.phone).toBe('1-855-696-4982');
    expect(vf.contactFrom).toBe('www.nizuc.com');
    expect(vf.email).toBe('');
  });
  test('a venue with none has none', () => expect(venueFor({ venue: 'The Hall' }).phone).toBe(''));
});

describe('f. a page cannot smuggle anything through the email or the phone (security review 12/15/2026)', () => {
  test.each(['a?cc=attacker@evil.com', 'a%3Fcc=x@evil.com', 'a,b@evil.com', 'x"<img>@e.com', 'a b@e.com'])('email %j is dropped', (e) => {
    const f = FACTS({ name: 'Hall', email: e, found: ['name', 'email'] });
    expect(siteSummary(f).email).toBe('');
    expect(venuePatchFromSite({}, f).patch.venueEmail).toBeUndefined();
  });
  test('a plain address passes', () => expect(siteSummary(FACTS({ name: 'Hall', email: 'events@harbor-room.test' })).email).toBe('events@harbor-room.test'));
  test.each(['Call 555 or visit evil.example/pay', 'javascript:alert(1)', 'call us'])('phone %j is dropped', (p) => {
    const f = FACTS({ name: 'Hall', phone: p, found: ['name'] });
    expect(siteSummary(f).phone).toBe('');
    expect(venuePatchFromSite({}, f).patch.venuePhone).toBeUndefined();
  });
});

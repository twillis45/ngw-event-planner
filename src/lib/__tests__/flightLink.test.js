// ─── A PASTED FLIGHT LINK FILLS IN WHAT THE LINK ITSELF SAYS (owner 12/13/2026) ───
// Google forbids automated reads of its pages, so the app NEVER opens the link. It reads the address only: route and dates.
// A fare or a time is not in an address, so it is never invented: those stay empty for the host to type.
import { readFlightLink } from '../flightLink';

const TFS = 'Gh4SCjIwMjYtMTItMjBqBwgBEgNJQURyBwgBEgNNQ08aHhIKMjAyNi0xMi0yN2oHCAESA01DT3IHCAESA0lBRA';

test('our own Google Flights door round-trips', () => {
  const r = readFlightLink('https://www.google.com/travel/flights?q=Flights%20from%20IAD%20to%20MCO%20on%202026-12-20%20returning%202026-12-27');
  expect(r).toMatchObject({ from: 'IAD', to: 'MCO', depart: '2026-12-20', back: '2026-12-27', source: 'Google Flights' });
});

test('a Google Flights tfs link: airports and dates come out of the address', () => {
  const r = readFlightLink('https://www.google.com/travel/flights/search?tfs=' + TFS + '&hl=en');
  expect(r).toMatchObject({ from: 'IAD', to: 'MCO', depart: '2026-12-20', back: '2026-12-27' });
});

test('Kayak and Skyscanner links', () => {
  expect(readFlightLink('https://www.kayak.com/flights/IAD-MCO/2026-12-20/2026-12-27?sort=bestflight_a'))
    .toMatchObject({ from: 'IAD', to: 'MCO', depart: '2026-12-20', back: '2026-12-27', source: 'Kayak' });
  expect(readFlightLink('https://www.skyscanner.com/transport/flights/iad/mco/261220/261227/?adults=2'))
    .toMatchObject({ from: 'IAD', to: 'MCO', depart: '2026-12-20', back: '2026-12-27', source: 'Skyscanner' });
});

test('one way: no return date', () => {
  expect(readFlightLink('https://www.kayak.com/flights/IAD-MCO/2026-12-20').back).toBeNull();
});

test('it never returns a price or a time, because an address has none', () => {
  const r = readFlightLink('https://www.google.com/travel/flights/search?tfs=' + TFS + '&price=199');
  expect(r).not.toHaveProperty('total');
  expect(r).not.toHaveProperty('price');
  expect(r).not.toHaveProperty('times');
});

test('not a flight link, or nothing readable: null, never a guess', () => {
  expect(readFlightLink('https://www.airbnb.com/rooms/123')).toBeNull();
  expect(readFlightLink('hello')).toBeNull();
  expect(readFlightLink('')).toBeNull();
  expect(readFlightLink('https://www.google.com/travel/flights')).toBeNull();
});

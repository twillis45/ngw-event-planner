// ─── CONTACT AND WEBSITE FOR EVERY NAMED BUSINESS (owner 12/13/2026: "contact website information for any referenced org company") ───
// Only what the host stored, plus an airline's own site for the seven airlines the flights card offers. Nothing is looked up or
// guessed, a phone number is never invented, and only http(s) addresses become links.
import { contactLinks, airlineSite } from '../contactLinks';

test('a website, phone and email become three links, in that order', () => {
  const l = contactLinks({ website: 'lebl.example.com/menu', phone: '(555) 010-2030', email: 'hi@lebl.example.com' });
  expect(l.map((x) => x.kind)).toEqual(['website', 'phone', 'email']);
  expect(l[0].href).toBe('https://lebl.example.com/menu');
  expect(l[0].label).toBe('lebl.example.com');
  expect(l[1].href).toBe('tel:+5550102030'.replace('+', ''));
  expect(l[2].href).toBe('mailto:hi@lebl.example.com');
});
test('the day-of phone is used when there is no main phone', () => {
  expect(contactLinks({ dayOfPhone: '555-010-9999' }).map((x) => x.kind)).toEqual(['phone']);
});
test('only http(s) addresses are links: javascript:, data: and junk are dropped', () => {
  expect(contactLinks({ website: 'javascript:alert(1)' })).toEqual([]);
  expect(contactLinks({ website: 'data:text/html,hi' })).toEqual([]);
  expect(contactLinks({ website: 'http://ok.example.org' })[0].href).toBe('http://ok.example.org');
  expect(contactLinks({ website: 'not a site' })).toEqual([]);
});
test('a malformed email or an empty record gives nothing', () => {
  expect(contactLinks({ email: 'nope' })).toEqual([]);
  expect(contactLinks(null)).toEqual([]);
  expect(contactLinks({})).toEqual([]);
});
test('the seven airlines on the flights card have their own site; any other name has none', () => {
  expect(airlineSite('Delta')).toEqual({ kind: 'website', label: 'delta.com', href: 'https://www.delta.com' });
  expect(airlineSite('alaska')).toMatchObject({ label: 'alaskaair.com' });
  for (const a of ['American', 'United', 'Southwest', 'JetBlue', 'Frontier']) expect(airlineSite(a)).toBeTruthy();
  expect(airlineSite('Spirit')).toBeNull();   // ceased operations 5/2/2026
  expect(airlineSite('Another airline')).toBeNull();
  expect(airlineSite('')).toBeNull();
});

// 911 is not the number in most countries. Every host-facing safety line reads one rule (lib/knowledge/emergencyNumber).
import { incidentPlanFor } from '../knowledge/incidentContext';
import { playbookRisks } from '../playbooks';

const base = { type: 'Cookout', date: '2027-07-10', notes: 'pool', venue: 'Pool deck', indoorOutdoor: 'outdoor', guestCount: 20 };
const US = { ...base, venueCity: 'Baltimore', venueState: 'MD' };
const ABROAD = { ...base, venueCity: 'Cancún', venueCountry: 'MX' };
const NOWHERE = { ...base };
const textOf = (ev) => incidentPlanFor(ev).lines.map((l) => l.label + ' ' + l.text).join('\n');
const BOTH_WORDS = 'your local emergency number (911 in the US)';

test('in the US the lines say 911', () => {
  expect(textOf(US)).toMatch(/call 911/i);
  expect(textOf(US)).not.toMatch(/local emergency number/);
});

test.each([ABROAD, { ...base, venueCountry: 'Mexico' }, { ...base, venue: 'Nizuc Resort, Cancún, Mexico' }])('abroad no line says 911', (ev) => {
  expect(textOf(ev)).not.toMatch(/911/);
  expect(textOf(ev)).toMatch(/the local emergency number/);
});

test('an unknown country says both, never a bare 911', () => {
  const t = textOf(NOWHERE);
  expect(t).toContain(BOTH_WORDS);
  expect(t.split(BOTH_WORDS).join('')).not.toMatch(/911/);
});

test.each([{ venueZip: '21201' }, { venueCountry: 'US' }, { venue: 'VFW Post 3150 — Alexandria, VA' }, { venueCity: 'Upper Marlboro, MD' }])('%o is clearly US', (place) => {
  expect(textOf({ ...base, ...place })).not.toMatch(/local emergency number/);
});

test('the shared heat risk follows the same rule', () => {
  const heat = (ev) => (playbookRisks(ev).items || playbookRisks(ev)).find((r) => r.id === 'r_shared_heat');
  const said = (ev) => JSON.stringify(heat(ev));
  expect(said(US)).toMatch(/call 911/);
  expect(said(ABROAD)).not.toMatch(/911/);
  expect(said(ABROAD)).toMatch(/call the local emergency number/);
});

// A price area says where prices are read from, not where the plan is.
test('a US price area does not make a named, unplaced town US', () => {
  expect(textOf({ ...base, market: 'dc', venue: 'Casa Azul', venueCity: 'Tulum' })).toContain(BOTH_WORDS);
});

test('a US price area alone, with no town or venue named, still reads as US', () => {
  expect(textOf({ type: 'Cookout', date: '2027-07-10', market: 'dc', indoorOutdoor: 'outdoor' })).not.toMatch(/local emergency number/);
});

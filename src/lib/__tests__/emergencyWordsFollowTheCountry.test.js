// 911 is not the number in most countries. Every host-facing safety line reads one rule (lib/knowledge/emergencyNumber).
import { incidentPlanFor } from '../knowledge/incidentContext';
import { ALL_PLAYBOOKS, playbookRisks } from '../playbooks';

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

// EVERY PLAYBOOK, AS SHOWN (release review of f434f49f9, 12/31/2026): a fix swapped twice
// read "your local emergency number (your local emergency number (911 in the US) in the US)",
// and the grill fire line said its fire call a second time. Read through playbookRisks, for
// every playbook, every single answer, and each kind of place.
const PLACES = {
  nowhere: {},
  us: { venueCity: 'Baltimore', venueState: 'MD' },
  abroad: { venueCity: 'Cancún', venueCountry: 'MX' },
};
const summer = { date: '2027-07-10', venue: 'Pool deck', indoorOutdoor: 'outdoor', notes: 'pool', guestCount: 20 };
const answersOf = (pb) => {
  const picks = [{}];
  for (const d of pb.decisions || []) {
    for (const o of d.options || []) picks.push({ [d.id]: typeof o === 'string' ? o : (o.value || o.label || o.id) });
  }
  for (const r of pb.risks || []) {
    for (const part of Object.values(r.copyByAnswer || {})) {
      for (const [ask, by] of Object.entries(part || {})) for (const answer of Object.keys(by)) picks.push({ [ask]: answer });
    }
  }
  return picks;
};
const sentences = (t) => String(t).trim().split(/(?<=[.!?])\s+(?=[A-Z0-9])/).length;
const faults = (place, text) => {
  const out = [];
  const rest = text.split(BOTH_WORDS).join('');
  if (/\(your local emergency number|\(911 in the US\) in the US/.test(text)) out.push('number words inside number words');
  if (place === 'nowhere' && (/911/.test(rest) || /local emergency number/.test(rest))) out.push('not the both-words line');
  if (place === 'abroad' && /911/.test(text)) out.push('says 911 abroad');
  if (place === 'us' && /local emergency number/.test(text)) out.push('not bare 911 in the US');
  if ((text.match(/get everyone away and call/gi) || []).length > 1) out.push('fire call said twice');
  if (sentences(text) > 2 || text.length > 250) out.push(`${text.length} chars, ${sentences(text)} sentences`);
  return out;
};

test.each(Object.keys(PLACES))('every playbook’s shown fixes read right (%s)', (place) => {
  const bad = new Set();
  let read = 0;
  for (const pb of ALL_PLAYBOOKS) {
    for (const foodChoices of answersOf(pb)) {
      const shown = playbookRisks({ type: pb.type, ...summer, ...PLACES[place], foodChoices });
      for (const r of (shown && shown.items) || []) {
        read += 1;
        for (const f of faults(place, r.mitigation)) bad.add(`${pb.type}:${r.id}: ${f}: ${r.mitigation}`);
      }
    }
  }
  expect(read).toBeGreaterThan(ALL_PLAYBOOKS.length);
  expect([...bad]).toEqual([]);
});

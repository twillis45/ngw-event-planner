// Owner 12/30/2026: ask when unsure instead of guessing (two events named; a bare "passed"). And REVIEW-create round 3.
import { parseSmartEventText, unusedClauses, twoEventsIn } from '../smartParseEvent';
import { eventFromSentence } from '../eventFromSentence';
import { heardNotUsedFor } from '../heardClauses';
import { passedOnly } from '../griefWords.mjs';
import { isSolemnEvent } from '../solemn';

const now = new Date('2026-12-30T10:00:00');
const read = (s, o) => parseSmartEventText(s, { now, ...o });
const build = (text, answers) => eventFromSentence({ text, parsed: read(text, answers), said: { answers }, id: 'e', rsvpCode: 'r', now });

describe('two events named', () => {
  it.each([
    ['Our wedding June 12, brunch June 13 for 30', ['wedding', 'brunch']],
    ['Rehearsal dinner June 11, 25 people, wedding June 12', ['wedding', 'rehearsal dinner']],
    ['Day-after brunch for 40, wedding June 12', ['wedding', 'brunch']],
    ['Wedding June 12, rehearsal dinner June 11, brunch Sunday', ['wedding', 'rehearsal dinner', 'brunch']],
  ])('asked: %s', (s, events) => expect(twoEventsIn(s)).toEqual(events));
  it.each([
    'Backyard wedding and after party for 80',
    'Our wedding is a Sunday brunch for 60',
    'Brunch the day after the wedding',
    'Rehearsal dinner for Sam’s wedding Saturday, 20 people',
    'Hosting the rehearsal dinner June 11 for 25, wedding June 12',
    'Wedding June 12 for 100',
  ])('not asked: %s', (s) => expect(twoEventsIn(s)).toBe(null));

  const s = 'Our wedding June 12, rehearsal dinner June 11 for 20';
  it('her answer is what gets read, either way', () => {
    const w = read(s, { plan: 'wedding' });
    expect([w.type, w.guests, w.date]).toEqual(['Wedding', null, '2027-06-12']);
    const d = read(s, { plan: 'rehearsal dinner' });
    expect([d.type, d.guests, d.date]).toEqual(['Dinner Party', 20, '2027-06-11']);
  });
  it('the other event is listed, on the page and on the saved plan', () => {
    expect(unusedClauses(s, { now, plan: 'rehearsal dinner' }).join(' | ')).toMatch(/wedding June 12/);
    const ev = build(s, { plan: 'rehearsal dinner' });
    const left = heardNotUsedFor(ev).join(' | ');
    expect(ev.type).toBe('Dinner Party');
    expect(left).toMatch(/wedding June 12/);
    expect(left).not.toMatch(/rehearsal dinner/);
  });
  it('the wedding’s count stays the wedding’s', () => {
    const p = read('We’re planning the rehearsal dinner and wedding June 12 for 100', { plan: 'rehearsal dinner' });
    expect([p.type, p.guests]).toEqual(['Dinner Party', null]);
  });
});

describe('a bare "passed" is the only sign', () => {
  it.each([
    'My mom passed, small party at the house',
    'My mom passed. Party Saturday',
    'My dad passed last week, gathering at the house Saturday',
  ])('asked: %s', (s) => expect(passedOnly(s)).toBe(true));
  it.each([
    'My dad passed away, gathering Saturday',
    'My dad passed peacefully, party Saturday',
    'Funeral for my dad who passed last week',
    'Eli passed! NCLEX party',
    'My daughter passed the bar, party Saturday',
    'My daughter passed! Party Saturday',
  ])('not asked: %s', (s) => expect(passedOnly(s)).toBe(false));

  const s = 'My mom passed, small party at the house';
  it('yes is a memorial: quiet, and named one', () => {
    const ev = build(s, { memorial: true });
    expect([ev.type, isSolemnEvent(ev)]).toEqual(['Repast', true]);
    expect(ev.name).toMatch(/Memorial/);
  });
  it('no is not one', () => {
    const t = 'My dad passed last week, gathering at the house Saturday';
    expect(isSolemnEvent(build(t))).toBe(true);
    expect(isSolemnEvent(build(t, { memorial: false }))).toBe(false);
    expect(isSolemnEvent(build(s, { memorial: false }))).toBe(false);
  });
});

describe('round 3', () => {
  it.each([
    'Rehearsal dinner for 25 the night before my son’s wedding June 12',
    'Brunch for 40 the day after my daughter’s wedding June 12',
  ])('the wedding’s day is not the day: %s', (s) => {
    expect(read(s).date).toBe(null);
    expect(unusedClauses(s, { now }).join(' | ')).toMatch(/June 12/);
  });
  it('a side event with its count in the next phrase comes first', () => {
    const p = read('Rehearsal dinner June 11, 25 people, wedding June 12');
    expect([p.type, p.guests, p.date]).toEqual(['Dinner Party', 25, '2027-06-11']);
  });
  it.each(['RSVP to Dana party June 12', 'RSVP to birthday dinner June 12', 'Text me by June 1, party June 12'])('%s', (s) => expect(read(s).date).toBe('2027-06-12'));
  it.each(['Memorial Day weekend at a hotel in Atlanta', 'Party on the weekend at a hotel in Atlanta'])('not a stay: %s', (s) => expect(read(s).overnight).toBe(null));
  it('for the weekend still is one', () => expect(read('Party for the weekend at a hotel in Atlanta').overnight).toBe(true));
});

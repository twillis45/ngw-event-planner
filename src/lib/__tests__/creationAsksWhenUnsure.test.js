// Owner 12/30/2026: ask when unsure instead of guessing (two events named; a bare "passed"). And REVIEW-create round 3.
import { parseSmartEventText, unusedClauses, twoEventsIn } from '../smartParseEvent';
import { eventFromSentence } from '../eventFromSentence';
import { heardNotUsedFor } from '../heardClauses';
import { passedOnly } from '../griefWords.mjs';
import { isSolemnEvent } from '../solemn';
import { griefGatheringFor } from '../eventTaxonomyAdapter';

const now = new Date('2026-12-30T10:00:00');
const read = (s, o) => parseSmartEventText(s, { now, ...o });
const build = (text, answers) => eventFromSentence({ text, parsed: read(text, answers), said: { answers }, id: 'e', rsvpCode: 'r', now });
const asksMemorial = (s) => passedOnly(s) && !!griefGatheringFor(s, true);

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

// Round 4.
describe('the brunch gets nothing of the wedding’s', () => {
  it.each([
    ['Wedding at Ruby Hall June 12 for 100, brunch June 13 for 30', ''],
    ['Wedding June 12 at Ruby Hall for 100, brunch June 13 at Olive Garden for 30', 'Olive Garden'],
    ['Wedding June 12 at 4pm for 100, brunch June 13 for 30', ''],
    ['Wedding June 12 in Austin for 100, brunch June 13 for 30', ''],
    ['Wedding on June 12 with 100 guests, brunch June 13 with 30', ''],
    ['Wedding June 12 for 100, $20,000, brunch at my house June 13', null],
    ['Brunch June 13 for 30, wedding June 12 at Ruby Hall for 100', ''],
  ])('%s', (s, venue) => {
    const p = read(s, { plan: 'brunch' });
    expect([p.type, p.date, p.budget]).toEqual(['Brunch', '2027-06-13', null]);
    if (venue !== null) expect([p.guests, p.venue]).toEqual([30, venue]);
    const ev = build(s, { plan: 'brunch' });
    expect(JSON.stringify({ ...ev, createdFromText: '' })).not.toMatch(/Ruby Hall|Austin/);
    expect(ev.name).not.toMatch(/wedding/i);
    expect(unusedClauses(s, { now, plan: 'brunch' }).join(' | ')).toMatch(/wedding/i);
  });
  it('and the wedding gets nothing of a dinner named before it', () => {
    expect(read('Rehearsal dinner June 11, 25 people, wedding June 12', { plan: 'wedding' }).guests).toBe(null);
  });
});

describe('the memorial question is asked only where the answers differ', () => {
  it.each([
    'Birthday for my mom, my dad passed last year',
    'Wedding June 12, my mom passed so keep it small',
    'Graduation party, grandma passed in May',
    'Reunion for 40, uncle Ray passed this spring',
  ])('not asked: %s', (s) => expect(asksMemorial(s)).toBe(false));
  it.each([
    'My mom passed, small party at the house',
    'My mom passed. Party Saturday',
    'My dad passed last week, gathering at the house Saturday',
    'My daughter passed, party Saturday',
  ])('yes and no build different plans: %s', (s) => {
    expect(asksMemorial(s)).toBe(true);
    const of = (memorial) => { const e = build(s, { memorial }); return [e.type, e.name, isSolemnEvent(e)]; };
    expect(of(true)).not.toEqual(of(false));
  });
  it('her daughter’s memorial is named for her', () => expect(build('My daughter passed, party Saturday', { memorial: true }).name).toBe('Daughter’s Memorial'));
});

describe('a reply date with a two-word name', () => {
  it.each([
    ['RSVP to Aunt Rosa June 1, party June 12', '2027-06-12'],
    ['RSVP to Mike Jones May 1, birthday for Eli May 20', '2027-05-20'],
    ['Reply to Dana Smith June 1. Cookout June 12', '2027-06-12'],
  ])('%s', (s, date) => {
    expect(read(s).date).toBe(date);
    expect(unusedClauses(s, { now }).join(' ')).toMatch(/(June|May) 1\b/);
  });
});

describe('round 4, the rest', () => {
  it.each([
    'Rehearsal dinner the day before my son’s wedding June 12, 25 people',
    'Rehearsal dinner the night before the wedding, June 12',
    'Rehearsal dinner the evening before the wedding June 12',
  ])('the wedding’s day is not hers: %s', (s) => expect(read(s).date).toBe(null));
  it.each([
    'Wedding, no rehearsal dinner, 60 guests',
    'Wedding, brunch instead of dinner',
    'Bridal shower brunch, wedding is in June',
  ])('not asked which: %s', (s) => expect(twoEventsIn(s)).toBe(null));
  it('the after party is not a birthday', () => {
    const s = 'Wedding June 12, the after-party June 12 at my house';
    expect(twoEventsIn(s)).toEqual(['wedding', 'after-party']);
    expect(read(s, { plan: 'after-party' }).type).toBe('Get-Together');
    expect(build(s, { plan: 'after-party' }).name).toMatch(/After-Party/);
  });
  it('a holiday weekend with friends is a stay', () => expect(read('Labor Day weekend at a hotel in Miami, 6 friends').overnight).toBe(true));
});

// Round 5.
describe('two occasions keep their "&" in the built name', () => {
  it.each([
    ['50th birthday and housewarming June 12 for 40', 'Housewarming & 50th Birthday'],
    ['50th birthday and graduation party June 12', 'Graduation & 50th Birthday'],
  ])('%s', (s, name) => expect(build(s).name).toContain(name));
});

describe('the welcome party is its own gathering, like the after party', () => {
  it.each(['welcome party', 'welcome drinks'])('%s', (plan) => {
    const s = `Our wedding is June 12 so the ${plan} is June 11 with 40`;
    expect(read(s, { plan }).type).toBe('Get-Together');
    expect(build(s, { plan }).name).toMatch(/Welcome (Party|Drinks)/);
  });
});

describe('"RSVP to the graduation June 12" is the party, not a reply date', () => {
  it.each(['RSVP to the graduation June 12', 'RSVP to Dana graduation June 12', 'RSVP to Dana baptism June 12', 'RSVP to the baby shower June 12'])('%s', (s) => expect(read(s).date).toBe('2027-06-12'));
  it.each(['RSVP to Mary Ann Smith June 1, party June 12', 'RSVP to the graduation by June 1, party June 12'])('%s', (s) => {
    expect(read(s).date).toBe('2027-06-12');
    expect(unusedClauses(s, { now }).join(' ')).toContain('June 1');
  });
});

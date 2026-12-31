// ─── THE ONE HELPER MESSAGE (owner, 12/18/2026) ──────────────────────────────
// "we shouldn't have several paths doing different things." One composer
// (doItForMe.draftHelperMessage), fed by the one reader of who has what
// (helperResponsibility), writes the message to ONE helper: their name, their
// own jobs (what they help with AND what they bring), their own times from the
// run of show, and their confirm link when there is one. All names synthetic.
import { draftHelperMessage, helperDayRows, helperAllergyNote } from '../doItForMe';
import { helperMessageFor } from '../helperJob';
import { deriveHelperResponsibilities } from '../helperResponsibility';
import { useFrozenClock } from '../../testUtils/frozenClock';

// The fixtures' dates are ahead of this day: a passed date gets different words (batch 3, J7).
useFrozenClock('2026-11-01T12:00:00.000Z');
jest.useFakeTimers().setSystemTime(new Date('2026-11-01T12:00:00.000Z'));   // some drafts are written as the file loads

const LINK = 'https://example.test/hostv2/?helper=abcdefghij1234567890xy';
const EVENT = {
  id: 'e1', name: 'Friendsgiving at Pine Street', type: 'Thanksgiving', date: '2026-11-26',
  startTime: '16:00', startTimeSource: 'host',
  venue: 'Pine Street Commons', venueAddress: '12 Pine Street', venueCity: 'Springfield', venueState: 'IL', venueZip: '62701',
  guests: [
    { id: 'g-rose', name: 'Aunt Rose', email: 'rose@example.com', phone: '555-0101' },
    { id: 'g-bob', name: 'Uncle Bob', phone: '555-0102' },
    { id: 'g-ann', name: 'Ann Lee' },
    { id: 'g-riley', name: 'Riley Park', allergens: ['Peanut'], needs: 'Riley private note' },
  ],
  timeline: [
    { id: 't-chairs', task: 'Set out folding chairs', owner: 'Aunt Rose', done: false },
    { id: 't-ice', task: 'Pick up the ice', owner: 'Uncle Bob', done: false },
    { id: 't-door', task: 'Greet at the door', owner: 'Ann Lee', done: false },
  ],
  foodAdd: [{ id: 'fa-pie', name: 'Pecan pie', owner: 'Aunt Rose', cost: 0 }],
  ros: [
    { id: 'r1', time: '15:00', segment: 'Unlock the hall', owner: 'Aunt Rose' },
    { id: 'r2', time: '16:00', segment: 'Greet guests', owner: 'Hostess' },
    { id: 'r3', time: '17:30', segment: 'Carve the turkey', owner: 'Uncle Bob' },
  ],
};
const PROFILE = { name: 'Casey Morgan' };
const EVENT_HELPERS = deriveHelperResponsibilities(EVENT);
const helperOf = (name) => EVENT_HELPERS.helpers.find((h) => h.name === name);
const respOf = (h) => EVENT_HELPERS.responsibilities.filter((r) => r.helperId === h.id);
const msg = (name, over = {}) => {
  const h = helperOf(name);
  return draftHelperMessage(EVENT, PROFILE, h, { responsibilities: respOf(h), dayRows: helperDayRows(EVENT.ros, h), ...over });
};
const shown = (d) => [d.subject, d.body].filter(Boolean).join('\n\n');

describe('who it is for', () => {
  test('"Aunt Rose" is greeted by the name the invite uses, never "Hi Aunt"', () => {
    expect(msg('Aunt Rose').body).toMatch(/^Hi Aunt Rose — /);
    expect(msg('Uncle Bob').body).toMatch(/^Hi Uncle Bob — /);
    expect(msg('Ann Lee').body).toMatch(/^Hi Ann — /);
  });
  test('the host signs it', () => {
    expect(msg('Ann Lee').body).toContain('— Casey Morgan');
  });
  test('no helper or no event is an empty draft, never a throw', () => {
    expect(draftHelperMessage(null, PROFILE, { name: 'X' }, {})).toEqual({ subject: '', body: '' });
    expect(draftHelperMessage(EVENT, PROFILE, null, {})).toEqual({ subject: '', body: '' });
  });
});

describe('what they are helping with and what they bring', () => {
  test('their own jobs only: a task, a dish, and never another helper’s', () => {
    const t = msg('Aunt Rose').body;
    expect(t).toContain('Set out folding chairs');
    expect(t).toContain('Pecan pie');
    expect(t).not.toContain('Pick up the ice');
    expect(t).not.toContain('Carve the turkey');
  });
  test('a supply they bring (a capacity line) is a job like any other', () => {
    const key = 'a kids table + chairs';
    const ev = { ...EVENT, guestCount: 20, capacityHelpers: { [key]: 'Ann Lee' } };
    const { helpers, responsibilities } = deriveHelperResponsibilities(ev);
    const h = helpers.find((x) => x.name === 'Ann Lee');
    const supply = responsibilities.find((r) => r.helperId === h.id && r.itemType === 'supply');
    expect(supply).toBeTruthy();
    const d = draftHelperMessage(ev, PROFILE, h, { responsibilities: responsibilities.filter((r) => r.helperId === h.id), dayRows: [] });
    expect(d.body).toContain('• ' + supply.label);
  });
  test('a food job carries the allergen the plan knows, and names no guest', () => {
    const t = msg('Aunt Rose').body;
    expect(t).toMatch(/Pecan pie.*keep it nut-free/);
    expect(t).not.toContain('Riley');
    expect(t).not.toContain('private note');
    expect(helperAllergyNote({ guests: [] })).toBe('');
  });
  test('nothing assigned is said honestly, never invented duties', () => {
    const t = draftHelperMessage(EVENT, PROFILE, { id: 'g-ann', name: 'Ann Lee' }, { responsibilities: [], dayRows: [] }).body;
    expect(t).toMatch(/still able to help out/);
    expect(t).not.toMatch(/You’re on for/);
  });
});

describe('their times on the day', () => {
  test('a run-of-show row carries its hour on its own job line, once', () => {
    const t = msg('Aunt Rose').body;
    expect(t).toMatch(/Unlock the hall — 3:00 PM/);
    expect((t.match(/Unlock the hall/g) || []).length).toBe(1);
  });
  test('a real run-of-show row (field `segment`) that is not already a job gets its time under "Your times on the day"', () => {
    const rows = [{ id: 'x', time: '14:00', segment: 'Wheel in the coat rack', owner: 'Ann Lee' }];
    const d = draftHelperMessage(EVENT, PROFILE, { id: 'g-ann', name: 'Ann Lee' }, { responsibilities: [], dayRows: rows });
    expect(d.body).toContain('Your times on the day:');
    expect(d.body).toContain('2:00 PM — Wheel in the coat rack');
  });
  test('their rows are found by exact name, or an unambiguous first name of 4+ letters', () => {
    const rows = [
      { segment: 'A', owner: 'Aunt Rose' }, { segment: 'B', owner: 'rose' }, { segment: 'C', owner: 'Ann' },
      { segment: 'D', owner: 'Someone Else' },
    ];
    expect(helperDayRows(rows, { name: 'Aunt Rose' }).map((r) => r.segment)).toEqual(['A']);
    expect(helperDayRows(rows, { name: 'Rose Hill' }).map((r) => r.segment)).toEqual(['B']);
    expect(helperDayRows(rows, { name: 'Ann Lee' }).map((r) => r.segment)).toEqual([]);
  });
  test('an hour the host did not give is never invented', () => {
    const rows = [{ segment: 'Greet at the door', owner: 'Ann Lee' }];
    const d = draftHelperMessage(EVENT, PROFILE, { name: 'Ann Lee' }, { responsibilities: [], dayRows: rows });
    expect(d.body).toContain('• Greet at the door');
    expect(d.body).not.toMatch(/\d:\d\d [AP]M — Greet/);
  });
});

describe('the day, the place, and the link', () => {
  test('the date is said once and the address is said once', () => {
    const t = shown(msg('Ann Lee'));
    expect((t.match(/November 26/g) || []).length).toBe(1);
    expect(t).toContain('4:00 PM');
    expect((t.match(/12 Pine Street/g) || []).length).toBe(1);
  });
  test.each([
    ['a named venue with its street typed beside it', { venue: 'Rosewood Hall', venueAddress: '12 Elm St' }],
    ['a street typed as the venue', { venue: '12 Elm St', venueCity: 'Bowie', venueState: 'MD' }],
    ['a home with a street', { venue: "Host's home", venueKind: 'home', venueAddress: '12 Elm St', venueCity: 'Bowie', venueState: 'MD' }],
  ])('%s: the street is never printed twice', (_n, venue) => {
    const ev = { ...EVENT, venueAddress: undefined, venueCity: undefined, venueState: undefined, venueZip: undefined, ...venue };
    const d = draftHelperMessage(ev, PROFILE, { name: 'Ann Lee' }, { responsibilities: [], dayRows: [] });
    expect((d.body.match(/12 Elm St/g) || []).length).toBe(1);
  });
  test('with a link: the link is in the body, once, with the words of the email buttons', () => {
    const t = msg('Aunt Rose', { link: LINK }).body;
    expect((t.match(/helper=abcdefghij/g) || []).length).toBe(1);
    expect(t).toContain('“I can do it”');
    expect(t).toContain('“I can’t”');
    expect(t).not.toMatch(/Can you confirm you’re still good/);
  });
  test('without a link: no link, and no claim of one', () => {
    const t = msg('Aunt Rose').body;
    expect(t).not.toMatch(/https?:|helper=|I can do it/);
    expect(t).toMatch(/Can you confirm you’re still good for these\?/);
  });
  test('the event is named once (subject), and never says it was sent', () => {
    const t = shown(msg('Aunt Rose', { link: LINK }));
    expect((t.match(/Friendsgiving at Pine Street/g) || []).length).toBe(1);
    expect(t).not.toMatch(/\bsent\b|delivered/i);
  });
  test('an hour the app guessed is never stated', () => {
    const ev = { ...EVENT, startTimeSource: 'derived' };
    expect(draftHelperMessage(ev, PROFILE, { name: 'Ann Lee' }, {}).body).not.toContain('4:00 PM');
  });
  test('no date, no place, no host: it still reads, without blanks', () => {
    const d = draftHelperMessage({ name: 'Game Night' }, {}, { name: 'Sam Doe' }, { responsibilities: [{ label: 'Ice', itemType: 'task' }] });
    expect(d.body).toMatch(/^Hi Sam — you’re helping out\./);
    expect(d.body).not.toMatch(/undefined|null|\(\)| ,|,\./);
  });
});

describe('helperMessageFor: the one door every send reads', () => {
  test('writes the same message the composer writes, and says how to reach them', () => {
    const m = helperMessageFor({ event: EVENT, profile: PROFILE, helperId: 'g-rose', link: LINK });
    expect(m.first).toBe('Aunt Rose');        // the name a button and a greeting both use
    expect(m.body).toMatch(/^Hi Aunt Rose — /);
    expect(m.body).toContain(LINK);
    expect(m.body).toMatch(/Unlock the hall — 3:00 PM/);
    expect(m.phone).toBe('5550101');
    expect(m.email).toBe('rose@example.com');
    expect(m.title).toBe('Aunt Rose’s job');
  });
  test('a helper with only a phone has no email; one with neither has neither', () => {
    const bob = helperMessageFor({ event: EVENT, profile: PROFILE, helperId: 'g-bob', link: '' });
    expect([bob.phone, bob.email]).toEqual(['5550102', '']);
  });
  test('nobody holds a job under that id: null', () => {
    expect(helperMessageFor({ event: EVENT, profile: PROFILE, helperId: 'g-riley', link: '' })).toBe(null);
  });
});

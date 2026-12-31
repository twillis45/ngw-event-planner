// ─── THE HELPER ASK SAYS WHO, WHAT, AND WHY — AND NOTHING IT DOES NOT KNOW ──
//
// The text a host's own phone sends a helper (owner-approved 11/15/2026). The
// app never sends it and never says it was sent; this only writes it.
// All names are synthetic.
//
// 12/18/2026 (ONE HELPER MESSAGE): this suite tested buildHelperAsk, which is gone;
// the message is now doItForMe.draftHelperMessage, the one composer for every
// helper door. Every fact below is still pinned, on the new composer. What
// changed, deliberately: the opener reads "you're helping out on <day> at <hour>,
// at <place>" and the event is named once, in the subject (the shell shows
// subject + body); the ask line is the email buttons' own words ("I can do it" /
// "I can't") instead of "tap to say yes"; the place is the venue's one line, so
// the street is said once.
import { draftHelperMessage, helperAllergyNote } from '../doItForMe';
import { ALLERGY_TAGS } from '../dietRows';
import { useFrozenClock } from '../../testUtils/frozenClock';

// The fixtures' dates are ahead of this day: a passed date gets different words (batch 3, J7).
useFrozenClock('2026-11-01T12:00:00.000Z');
jest.useFakeTimers().setSystemTime(new Date('2026-11-01T12:00:00.000Z'));   // some drafts are written as the file loads

const URL = 'https://example.test/hostv2/?helper=abcdefghij1234567890xy';

const EVENT = {
  id: 'e1', name: 'Friendsgiving at Pine Street', date: '2026-11-26',
  startTime: '16:00', startTimeSource: 'host',
  venue: 'Pine Street Commons', venueAddress: '12 Pine Street, Springfield',
  guests: [
    { id: 'g1', name: 'Jordan Avery', phone: '555-0101' },
    { id: 'g2', name: 'Riley Park', allergens: ['Peanut', 'Tree nuts'], needs: 'Riley private note' },
  ],
};

const JOBS = [
  { kind: 'food', label: 'Cornbread stuffing' },
  { kind: 'task', label: 'Bring folding chairs' },
];

// The message as the host sees it: the subject line, then the words.
const ask = ({ event = EVENT, hostName = 'Casey Morgan', helperName = 'Jordan Avery', jobs = JOBS, url = URL } = {}) => {
  const d = draftHelperMessage(event, { name: hostName }, { name: helperName },
    { responsibilities: jobs.map((j) => ({ itemType: j.kind, label: j.label, carry: j.carry })), dayRows: [], link: url });
  return [d.subject, d.body].filter(Boolean).join('\n\n');
};

describe('who, what, why', () => {
  // Found live 11/19: a plan made from a sentence keeps "4:00 PM"; the ask read "4:00 AM".
  test.each([
    ['16:00', '4:00 PM'], ['4:00 PM', '4:00 PM'], ['4:00 pm', '4:00 PM'],
    ['12:00 PM', '12:00 PM'], ['12:00 AM', '12:00 AM'], ['9:30 AM', '9:30 AM'], ['00:15', '12:15 AM'],
  ])('the time %s reads %s, never the other half of the day', (stored, said) => {
    const t = ask({ event: { ...EVENT, startTime: stored } });
    expect(t).toContain(`at ${said}`);
    const other = said.endsWith('PM') ? said.replace('PM', 'AM') : said.replace('AM', 'PM');
    expect(t).not.toContain(other);
  });

  test('WHO: the host by name, and the helper by first name', () => {
    const t = ask();
    expect(t).toContain('Hi Jordan');
    expect(t).toContain('Casey');
  });

  test('WHAT: the event, its date, its time, its place, and every one of this helper’s jobs', () => {
    const t = ask();
    expect(t).toContain('Friendsgiving at Pine Street');
    expect(t).toContain('Thursday, November 26');
    expect(t).toContain('4:00 PM');
    expect(t).toContain('Pine Street Commons');
    expect(t).toContain('12 Pine Street, Springfield');
    expect((t.match(/12 Pine Street/g) || []).length).toBe(1);
    expect(t).toContain('Cornbread stuffing');
    expect(t).toContain('Bring folding chairs');
  });

  test('WHY: what to do with it, and the link', () => {
    const t = ask();
    // The email's own button words (backend email_frame: "I can do it" / "I can’t").
    expect(t).toContain('“I can do it”');
    expect(t).toContain('“I can’t”');
    expect(t).toContain(URL);
  });

  test('it never claims to have been sent, and never says "sent"', () => {
    expect(ask()).not.toMatch(/\bsent\b|delivered/i);
  });
});

describe('the allergy note', () => {
  test('a food job carries the allergen the plan knows, and names no guest', () => {
    const t = ask();
    expect(t).toMatch(/keep it nut-free/i);
    expect(t).toMatch(/a guest is allergic/i);
    expect(t).not.toContain('Riley');
    expect(t).not.toContain('private note');
  });

  test('no allergen is named when the plan has none', () => {
    const t = ask({ event: { ...EVENT, guests: [{ id: 'g1', name: 'Jordan Avery' }] } });
    expect(t).not.toMatch(/-free|allerg/i);
    expect(helperAllergyNote({ guests: [] })).toBe('');
    expect(helperAllergyNote({})).toBe('');
  });

  test('a job that is not food never carries it', () => {
    const t = ask({ jobs: [{ kind: 'task', label: 'Bring folding chairs' }] });
    expect(t).not.toMatch(/-free|allerg/i);
  });

  test('the host’s own diet counts count too', () => {
    expect(helperAllergyNote({ dietCounts: { 'Nut allergy': 1, Vegetarian: 4 } })).toBe('keep it nut-free, a guest is allergic');
    expect(helperAllergyNote({ dietCounts: { Shellfish: 2 } })).toBe('keep it shellfish-free, guests are allergic');
    expect(helperAllergyNote({ guests: [{ allergens: ['Sesame'] }, { allergens: ['Egg'] }] }))
      .toBe('keep it egg-free and sesame-free, guests are allergic');
  });

  test('every allergy the host can count or type is said (audit 12/19, G9)', () => {
    expect(helperAllergyNote({ dietCounts: { 'Fish allergy': 1, 'Sesame allergy': 1, 'Milk allergy': 1 } }))
      .toBe('keep it dairy-free, fish-free, and sesame-free, guests are allergic');
    for (const tag of ALLERGY_TAGS.filter((t) => t !== 'Gluten-free')) {
      expect(helperAllergyNote({ guests: [{ allergens: [tag] }] })).toMatch(/a guest is allergic$/);
    }
    expect(helperAllergyNote({ guests: [{ allergens: ['Dairy'] }] })).toBe('keep it dairy-free, a guest is allergic');
  });
});

describe('carrying food', () => {
  test('hot or cold only when the plan knows', () => {
    expect(ask({ jobs: [{ kind: 'food', label: 'Mac and cheese', carry: 'hot' }] })).toMatch(/bring it hot, wrapped in towels/);
    expect(ask({ jobs: [{ kind: 'food', label: 'Potato salad', carry: 'cold' }] })).toMatch(/bring it cold, in a cooler/);
    expect(ask()).not.toMatch(/wrapped in towels|in a cooler/);
  });
});

describe('it says nothing it does not know', () => {
  test('an hour the app guessed is never stated', () => {
    const t = ask({ event: { ...EVENT, startTimeSource: 'derived' } });
    expect(t).not.toContain('4:00 PM');
  });

  test('no host name, no place, no date: it still reads, without blanks', () => {
    const t = ask({ event: { name: 'Game Night' }, hostName: '', helperName: 'Sam', jobs: [{ kind: 'task', label: 'Ice' }] });
    expect(t).toContain('Hi Sam');
    expect(t).toContain('Game Night');
    expect(t).toContain('Ice');
    expect(t).not.toMatch(/undefined|null|\(\)| ,|\S {2,}\S/);   // bullets are indented by design; a double space inside a line is the blank bug
  });

  test('another helper’s job never appears — it lists only what it is given', () => {
    expect(ask({ jobs: [{ kind: 'task', label: 'Bring folding chairs' }] })).not.toContain('Cornbread');
  });
});

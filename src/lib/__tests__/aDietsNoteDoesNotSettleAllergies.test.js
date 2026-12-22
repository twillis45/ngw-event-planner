// ─── NOTING THE DIETS NEVER SETTLES THE ALLERGIES (owner, 12/13/2026: "Allergies are dangerous") ─────
//
// Measured 12/22/2026 on the Birthday Calls board: "That's everyone — noted" on the Diets and preferences row
// moved BOTH that call and the Allergies call to Settled. One flag, `event.dietaryNoted`, was read by one
// predicate (`isDietaryChoice`, ^(dietary|allergy|allergies)), so a host who only said "no more diets" had
// answered the allergy question too.
//
// Now `dietaryNoted` is the DIETS' word only (every plan already stored with it keeps that meaning: it settles
// the diets and the allergies ask again, never the reverse) and `allergiesNoted` is the allergies' own word. The
// food sheet's note button shows both groups, so it writes both; the Calls diets row shows diets only, so it
// writes the diets' flag only.
import { playbookDecisionBoard, getPlaybook, allergiesNoted, dietaryNoted } from '../playbooks';
import { notedDietsPatch, notedAllergiesPatch, unnotedGuestNeeds } from '../dietRows';
import { useFrozenClock, daysFromNow } from '../../testUtils/frozenClock';

useFrozenClock();

const ev = (type, extra = {}) => ({
  id: 'nd-' + type.replace(/\W/g, ''), name: type, type, date: daysFromNow(30), guestMode: 'count', guestCount: 12, guestCountSource: 'host',
  venue: 'Home', venueKind: 'home', venueCity: 'Austin, TX', guests: [], vendors: [], budget: [], timeline: [], totalBudget: 60000,
  createdAt: new Date().toISOString(), ...extra,
});
const ids = (e) => { const b = playbookDecisionBoard(e); return { open: b.open.map((r) => r.id), locked: b.locked.map((r) => r.id) }; };
const TYPES = ['Birthday', 'Dinner Party'];

describe.each(TYPES)('%s', (type) => {
  test('(premise) both calls exist and both start open', () => {
    const d = (getPlaybook(type).decisions || []).map((x) => x.id);
    expect(d).toEqual(expect.arrayContaining(['allergies', 'dietary']));
    const { open } = ids(ev(type));
    expect(open).toEqual(expect.arrayContaining(['allergies', 'dietary']));
  });

  test('THE FIX: the diets row\'s note settles the diets and leaves the Allergies call open', () => {
    const e = ev(type);
    const noted = ev(type, notedDietsPatch(e));
    const { open, locked } = ids(noted);
    expect(locked).toContain('dietary');
    expect(open).not.toContain('dietary');
    expect(open).toContain('allergies');
    expect(locked).not.toContain('allergies');
    expect(allergiesNoted(noted)).toBe(false);
  });

  test('A STORED PLAN with the legacy dietaryNoted:true settles the diets only; the allergies ask again', () => {
    const { open, locked } = ids(ev(type, { dietaryNoted: true }));
    expect(locked).toContain('dietary');
    expect(open).toContain('allergies');
    expect(allergiesNoted(ev(type, { dietaryNoted: true }))).toBe(false);
  });

  test('each word settles its own and the two together settle both', () => {
    const e = ev(type);
    const noted = ev(type, { ...notedDietsPatch(e), ...notedAllergiesPatch(e) });
    const { open } = ids(noted);
    expect(open).not.toContain('allergies');
    expect(open).not.toContain('dietary');
    expect(allergiesNoted(noted)).toBe(true);
    expect(dietaryNoted(noted)).toBe(true);
  });

  test('the allergies\' own word alone settles the allergies and not the diets', () => {
    const { open } = ids(ev(type, { allergiesNoted: true }));
    expect(open).not.toContain('allergies');
    expect(open).toContain('dietary');
  });

  test('the host\'s own pick on the Allergies call still settles it (unchanged)', () => {
    const { open } = ids(ev(type, { foodChoices: { allergies: ['Nut allergy'] } }));
    expect(open).not.toContain('allergies');
  });

});

describe('a guest\'s allergy does not make the diets note loop, and does not count as the allergies\' word', () => {
  const guests = [
    { id: 'g1', name: 'Ana', rsvp: 'yes', allergens: ['Peanut'] },
    { id: 'g2', name: 'Bo', rsvp: 'yes', diets: ['Vegan'] },
  ];
  const base = () => ev('Birthday', { guestMode: 'list', guests });
  test('noting the diets leaves the diets noted (no loop) and the allergies unnoted', () => {
    const noted = { ...base(), ...notedDietsPatch(base()) };
    expect(dietaryNoted(noted)).toBe(true);
    expect(allergiesNoted(noted)).toBe(false);
  });
  test('noting both covers both', () => {
    const d = notedDietsPatch(base());
    const noted = { ...base(), ...d, ...notedAllergiesPatch({ ...base(), ...d }) };
    expect(unnotedGuestNeeds(noted)).toEqual([]);
    expect(allergiesNoted(noted)).toBe(true);
    expect(dietaryNoted(noted)).toBe(true);
  });
  test('an allergy reported AFTER both were noted reopens both, as it always did', () => {
    const b0 = ev('Birthday', { guestMode: 'list', guests: [guests[1]] });
    const d0 = notedDietsPatch(b0);
    const noted = { ...b0, ...d0, ...notedAllergiesPatch({ ...b0, ...d0 }) };
    expect(allergiesNoted(noted)).toBe(true);
    const later = { ...noted, guests };
    expect(allergiesNoted(later)).toBe(false);
    expect(dietaryNoted(later)).toBe(true);   // a diets note is not reopened by an allergy: the allergy reopens the allergies
  });
});

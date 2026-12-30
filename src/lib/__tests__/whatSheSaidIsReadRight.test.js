// Four facts the app read wrong or lost (GAPS4-factors.md, 1 to 4, 12/30/2026),
// over every occasion we plan: an end time saved as the start, one relative
// flying in making a home party a trip, "I am hosting" read as the morning and
// as a name, and a cook told there are no diets when the host recorded some.
import { eventFromSentence } from '../eventFromSentence';
import { parseSmartEventText, HOST_TYPES } from '../smartParseEvent';
import { clausesNotUsed } from '../heardClauses';
import { draftDietaryNote } from '../doItForMe';
import { DIET_TAGS } from '../dietRows';

const NOW = new Date('2026-12-30T12:00:00');
const made = (text) => eventFromSentence({ text, parsed: parseSmartEventText(text, { now: NOW }), said: {}, id: 'e', rsvpCode: 'r', now: NOW });
const event = (text) => { const m = made(text); return m.event || m; };
const start = (text) => parseSmartEventText(text, { now: NOW }).startTime;
const wrong = (say, bad) => HOST_TYPES.filter((t) => bad(event(say(t)), t));

describe('an end time is never the start time', () => {
  const ENDS = ['until 10pm', 'till 10 pm', 'til 10', 'ends at 9pm', 'ending at 9:30pm', 'ends around 9 pm', 'end by 9pm', 'over by 10pm', 'done by 5pm', 'wrapping up at 9pm', 'finishes at 6pm', 'until midnight', 'until noon', 'ends at midnight'];
  test.each(ENDS)('"%s" alone gives no start, for every occasion', (end) => {
    expect(wrong((t) => `${t}, June 12, 40 people, ${end}`, (e, t) => e.startTime !== event(`${t}, June 12, 40 people`).startTime)).toEqual([]);
  });
  test.each([
    ['8pm until midnight', '8:00 PM'], ['noon until 4pm', '12:00 PM'], ['3pm to 7pm', '3:00 PM'], ['8 until 10pm', '8:00 PM'], ['11-2pm', '11:00 AM'],
    ['starts at 6pm, ends at 9pm', '6:00 PM'], ['ends at 9pm, starts at 6pm', '6:00 PM'], ['at 7pm, over by 11pm', '7:00 PM'], ['half past six until 9pm', '6:30 PM'],
  ])('"%s" starts at %s', (said, at) => { expect(start(`Birthday dinner, June 12, ${said}`)).toBe(at); });
  test('an end time alone is listed as not used', () => {
    expect(clausesNotUsed('Birthday, June 12, 40 people, ends at 9pm')).toEqual(['ends at 9pm']);
  });
  test('"RSVP by 5pm" words and "weekend at 6pm" are not ends', () => {
    expect(start('Birthday this weekend at 6pm')).toBe('6:00 PM');
    expect(start('Weekend 6pm cookout')).toBe('6:00 PM');
  });
});

describe('one person traveling is not a trip', () => {
  const ONE = ['my aunt is flying in', 'My Aunt Rose is flying in from Chicago', 'my aunt and uncle are flying in', 'our parents are flying in', 'one guest is flying in', 'two cousins are flying in', 'a friend is driving up', 'Grandma is flying in', 'my best friend will be flying in', 'my brother is coming in from Ohio', 'Rosa is flying in', 'my sister flies in Friday'];
  test.each(ONE)('"%s": a party at home stays at home', (who) => {
    // The occasions that are trips by their own name stay trips.
    expect(wrong((t) => `${t} at my house, June 12, 40 people, ${who}`, (e, t) => e.isDestination === true && event(`${t} at my house, June 12, 40 people`).isDestination !== true)).toEqual([]);
  });
  test.each(['18 people flying in', 'everyone is flying in', 'Everyone is flying in', 'family flying in', 'my family is flying in', 'half the guests are flying in', 'guests are traveling', 'my cousins are flying in', 'out-of-town guests', 'my aunt is flying in and so is everyone else, all guests are flying in', 'The group is flying in', 'Most of the family is flying in', '12 friends are flying in'])('"%s" is still a trip', (who) => {
    expect(event(`Birthday, June 12, 40 people, ${who}`).isDestination).toBe(true);
  });
  test('and she is told it was not used', () => {
    expect(clausesNotUsed('Birthday at my house, June 12, 40 people, my aunt is flying in')).toEqual(['my aunt is flying in']);
  });
});

describe('"I am" is neither the morning nor a name', () => {
  test.each(['I am hosting a', 'I am throwing a', 'i am planning a', 'We are hosting a'])('"%s …" reads like "Hosting a …", for every occasion', (lead) => {
    expect(wrong((t) => `${lead} ${t} June 12 for 40 people`, (e, t) => {
      const plain = event(`Hosting a ${t} June 12 for 40 people`);
      return e.name !== plain.name || (e.timeOfDay || null) !== (plain.timeOfDay || null) || e.startTime !== plain.startTime;
    })).toEqual([]);
  });
  test('a time in the morning still is', () => {
    expect(parseSmartEventText('Brunch June 12 at 10 am', { now: NOW }).timeOfDay).toBe('morning');
    expect(parseSmartEventText('I am hosting a cookout June 12 at 10 am', { now: NOW })).toMatchObject({ timeOfDay: 'morning', startTime: '10:00 AM' });
  });
});

describe('the cook is told the diets she recorded', () => {
  const note = (more) => draftDietaryNote({ type: 'Birthday', name: 'Ana’s Birthday', ...more }, { name: 'Sam' }).body;
  test.each(DIET_TAGS)('%s', (tag) => {
    const body = note({ dietCounts: { [tag]: 4 } });
    expect(body).toContain(tag); expect(body).not.toMatch(/No special dietary needs/);
  });
  test('ticked on the Diets answer, and beside a guest’s own reply', () => {
    expect(note({ foodChoices: { dietary: ['Halal'] } })).toContain('Halal');
    const both = note({ dietCounts: { Vegan: 4, 'Nut allergy': 1 }, guests: [{ name: 'Ben Test', rsvp: 'Yes', needs: 'Kosher' }] });
    expect(both).toContain('Ben Test'); expect(both).toContain('Vegan (4)'); expect(both).toContain('Nut allergy');
  });
  test('none recorded, or a zero, is still none', () => {
    expect(note({})).toMatch(/No special dietary needs/);
    expect(note({ dietCounts: { Vegan: 0 } })).toMatch(/No special dietary needs/);
  });
});

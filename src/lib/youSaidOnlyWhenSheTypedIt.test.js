// The start-time card said "You said morning" to a host who typed "brunch" (simulator pass 12/25/2026). All data is invented.
import { proposeStartTime } from './startTime';

describe('"You said <part of day>" only when she typed it', () => {
  const why = (ev) => proposeStartTime(ev, null).why;
  it.each([
    ['Brunch', 'morning', 'brunch Sunday Dec 30'],
    ['Dinner Party', 'evening', 'dinner for 8 May 3'],
    ['Cookout', 'evening', 'cookout with dinner May 3'],
    ['Brunch', 'evening', 'brunch then watch the sunset'],
  ])('%s: %s was not typed (%s)', (type, timeOfDay, createdFromText) => {
    const p = proposeStartTime({ type, timeOfDay, createdFromText }, null);
    expect(p.why).not.toMatch(/you said/i);
    expect(p.drivers.join(' ')).not.toMatch(/you said/i);
    // The hour her words implied is still the one proposed.
    expect(p.minutes).toBe(proposeStartTime({ type, timeOfDay }, null).minutes);
  });
  it('a type that starts with "The" reads as English', () => {
    expect(why({ type: 'The Cookout' })).toMatch(/^Most cookouts are /);
  });
  it.each([
    ['Brunch', 'morning', 'brunch Sunday morning'],
    ['Cookout', 'afternoon', 'cookout in the Afternoon'],
    ['Dinner Party', 'evening', 'an evening dinner'],
  ])('%s: %s was typed', (type, timeOfDay, createdFromText) => {
    expect(why({ type, timeOfDay, createdFromText })).toContain(`You said ${timeOfDay}`);
  });
});

// "Most dinner partys…" (Wave 2 group B renders, 12/1/2026): the rule-of-thumb
// reason pluralized the event type by adding an s. Plain English plurals, never "partys".
import { proposeStartTime } from '../startTime';

const why = (type) => proposeStartTime({ id: 't', type }).why;

test.each([
  ['Dinner Party', 'Most dinner parties are'],
  ['Birthday', 'Most birthdays are'],
  ['Bridal Shower', 'Most bridal showers are'],
  ['Brunch', 'Most brunches are'],
  ['Cookout', 'Most cookouts are'],
])('%s → %s', (type, phrase) => {
  expect(why(type)).toContain(phrase);
});

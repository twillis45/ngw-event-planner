// THE CALL BUTTON NEVER OPENS A BRACKET (design pass, 12/8/2026). The cookout's
// pick "Designated grill master (uncle / family pitmaster)" read
// "Go with designated grill master (uncle" on the Calls button.
import { goWithLabel } from '../partPaths';

test('a slash inside a bracket drops the whole bracket', () => {
  expect(goWithLabel('Designated grill master (uncle / family pitmaster)')).toBe('Go with designated grill master');
});
test('a closed bracket stays; a plain slash still cuts', () => {
  expect(goWithLabel('Pop-up canopies + chairs')).toBe('Go with pop-up canopies + chairs');
  expect(goWithLabel('Hire a DJ (two hours)')).toBe('Go with a DJ (two hours)')   // the button decides; it does not hire (12/19/2026);
  expect(goWithLabel('Car service / rideshare')).toBe('Go with car service');
  expect(goWithLabel('Super Bowl')).toBe('Go with Super Bowl');
});

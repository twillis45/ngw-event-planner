// THE MONOGRAM IS THE HOST'S INITIAL (owner, 12/6/2026: "Add monogram ring";
// the approved "Invite Foil Renders" round 3 shows a "V" for its host, Vida).
// One helper: the first letter of the host line the invite already shows
// (hostNameFor), else the event name's first letter. Made-up names only.
import { monogramFor } from '../hostNameFor';

test('the host line wins, uppercased', () => {
  expect(monogramFor({ hostName: 'sam Example', name: 'Winter Cookout' })).toBe('S');
  expect(monogramFor({ hostNames: 'Robin & Lee', name: 'Winter Cookout' })).toBe('R');
});
test('no host: the event name’s first letter, past any quote or number sign', () => {
  expect(monogramFor({ name: '“Lantern Night”' })).toBe('L');
  expect(monogramFor({ hostName: '  ', name: 'élan Supper' })).toBe('É');
});
test('nothing to draw: empty', () => {
  expect(monogramFor({})).toBe('');
  expect(monogramFor(null)).toBe('');
  expect(monogramFor({ name: '!!!' })).toBe('');
});

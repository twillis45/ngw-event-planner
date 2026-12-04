// Owner, 12/2/2026: "Invite has to pull better representation of choices."
// Four rentals on the invite all read "Airbnb listing"; a guest could not tell
// them apart. src/lib/stayNames.js.
import { unnamedStays, stayNameIsOwn } from '../stayNames';

const stays = (...labels) => ({ lodgingOptions: labels.map((label, i) => ({ id: 'lodge-' + i, url: 'https://www.airbnb.com/rooms/' + (100 + i), label })) });
const ids = (ev) => unnamedStays(ev).map((o) => o.id);

test('a plan with no rentals asks nothing', () => {
  expect(unnamedStays({})).toEqual([]);
  expect(unnamedStays({ lodgingOptions: [] })).toEqual([]);
});

test('the platform’s generic label is not a name', () => {
  expect(ids(stays('Airbnb listing', 'Vrbo listing', 'airbnb listing'))).toEqual(['lodge-0', 'lodge-1', 'lodge-2']);
});

test('a blank label, or the invite’s own “Option 2”, is not a name', () => {
  expect(ids(stays('', '   ', 'Option 2'))).toEqual(['lodge-0', 'lodge-1', 'lodge-2']);
});

test('real names pass, and each is numbered in the order guests see them', () => {
  const ev = stays('Guesthouse in Saxlingham', 'Airbnb listing', 'The Pine Street House');
  expect(ids(ev)).toEqual(['lodge-1']);
  expect(unnamedStays(ev)[0].n).toBe(2);
});

test('two rentals with the same name cannot be told apart, so the second is asked', () => {
  expect(ids(stays('Beach House', 'beach house ', 'Lake Cabin'))).toEqual(['lodge-1']);
});

test('a name typed for one rental is its own only when it is real and no other rental has it', () => {
  const ev = stays('Airbnb listing', 'Cottage by the lake', 'Airbnb listing');
  expect(stayNameIsOwn(ev, 'lodge-0', 'The Pine Street House')).toBe(true);
  expect(stayNameIsOwn(ev, 'lodge-0', ' cottage BY the lake ')).toBe(false);
  expect(stayNameIsOwn(ev, 'lodge-0', 'Vrbo listing')).toBe(false);
  expect(stayNameIsOwn(ev, 'lodge-0', '  ')).toBe(false);
  expect(stayNameIsOwn(ev, 'lodge-1', 'Cottage by the lake')).toBe(true);
});

// THE COUPLES SHE SAID REACH THE KIT (found 11/28/2026 auditing the kit as the
// default Guests door). A host who said "8 couples" at the start is told, where
// she types names, to put each pair on one line ("Denise & Ray") so the pairing
// sizes the bedrooms. The old Guests sheet said it; the kit's add box did not.
// The rule now lives in one place, read by both. It is a format hint, never a
// row: no couple is invented. Made-up names only.
import { couplesHint } from '../guestRows';

test('nothing when she said no couples', () => {
  expect(couplesHint({ guests: [] })).toBe('');
});

test('she said 8 couples and the list does not hold them yet', () => {
  expect(couplesHint({ guestPairs: 8, guests: [] })).toBe(
    'You said 8 couples. Type each pair on one line — “Denise & Ray” — and they are counted as two people sharing a room, which is what sizes the bedrooms.');
});

test('one couple reads in the singular', () => {
  expect(couplesHint({ guestPairs: 1, guests: [] })).toMatch(/^You said 1 couple\. /);
});

test('gone once the list records the pairs', () => {
  const guests = [
    { id: 'a', name: 'Denise', coupleId: 'c1' }, { id: 'b', name: 'Ray', coupleId: 'c1' },
  ];
  expect(couplesHint({ guestPairs: 1, guests })).toBe('');
});

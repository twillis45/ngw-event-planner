// THE GIFT LINE SITS BEFORE THE SIGN-OFF (owner design pass, 12/8/2026).
// The thank-you run read "With love,\nTodd And thank you for the bottle of
// wine — it meant a lot.": the gift line was appended after the signature.
import { withGiftLine, thankYouGiftLine } from '../giftLog';
import { draftThankYou } from '../doItForMe';

const ev = { id: 'ty', name: 'Todd’s Winter Cookout', type: 'cookout', date: '2026-12-12', venue: 'our place', guests: [] };
const gift = thankYouGiftLine({ giftReceived: true, giftWhat: 'bottle of wine' });

test('the gift line ends the letter, and the signature still ends the note', () => {
  const body = 'Aunt Dee — ' + draftThankYou(ev, { name: 'Todd' }).body;
  const note = withGiftLine(body, gift);
  expect(note).toContain('— we’re so grateful for you. And thank you for the bottle of wine — it meant a lot.');
  expect(note.trim().endsWith('Todd')).toBe(true);
  expect(note).not.toMatch(/Todd And thank you/);
});

test('no gift, no change; one paragraph takes the line at its end', () => {
  expect(withGiftLine('Thanks for coming.', '')).toBe('Thanks for coming.');
  expect(withGiftLine('Thanks for coming.', gift)).toBe('Thanks for coming.' + gift);
});

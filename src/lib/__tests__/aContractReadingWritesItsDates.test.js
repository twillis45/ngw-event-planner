// The contract reading showed 2027-01-15, and said "verify against the original" twice (owner 12/30/2026).
import { isoDatesInWords } from '../dates';

test('a date the model wrote as 2027-01-15 reads January 15, 2027, alone or inside a sentence', () => {
  expect(isoDatesInWords('2027-01-15')).toBe('January 15, 2027');
  expect(isoDatesInWords('Cancel before 2027-05-01, or by 2027-05-12.')).toBe('Cancel before May 1, 2027, or by May 12, 2027.');
});

test('words that are not a date stay as written', () => {
  for (const s of ['two weeks before', 'Invoice 2027-13-40', '2027-02-30', 'PO 12027-01-155', '', null]) expect(isoDatesInWords(s)).toBe(s);
});

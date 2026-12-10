import { swapReason } from '../shoppingSwapReason';
import { normalizeAlternative } from '../playbooks';

test('a swap reason reads as one clause, capitalized', () => {
  expect(swapReason('cheaper per lb than wings, same saucy concept')).toBe('Cheaper per lb than wings, same saucy concept');
  expect(swapReason('Costco bag) — cheaper, bake at home')).toBe('Costco bag, cheaper, bake at home');
  expect(swapReason('Costco bag)')).toBe('Costco bag');
  expect(swapReason('')).toBe('');
  expect(swapReason(null)).toBe('');
});

test('the real authored alternatives give a clean reason', () => {
  expect(swapReason(normalizeAlternative('Frozen wings (Costco bag) — cheaper, bake at home').note)).toBe('Costco bag, cheaper, bake at home');
  expect(swapReason(normalizeAlternative('Chicken drumsticks — cheaper per lb than wings, same saucy concept').note)).toBe('Cheaper per lb than wings, same saucy concept');
});

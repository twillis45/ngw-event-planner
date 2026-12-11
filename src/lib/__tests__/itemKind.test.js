import { itemKind } from '../itemKind';
import { shoppingRunText } from '../shoppingStoreRun';

describe('the kind the plan names travels with the item', () => {
  it('reads the parenthetical the short name dropped', () => {
    expect(itemKind({ item: 'Chicken (legs/thighs/quarters)', short: 'Chicken' })).toBe('legs, thighs or quarters');
  });
  it('says nothing when the name already carries it, or there is none', () => {
    expect(itemKind({ item: 'Burger patties', short: 'Burger patties' })).toBe('');
    expect(itemKind({ item: 'Chicken (legs)', short: 'Chicken (legs)' })).toBe('');
  });
  it('the text to a helper says the kind too', () => {
    const lines = [{ id: 'a', item: 'Chicken (legs/thighs/quarters)', short: 'Chicken', qty: 3, unit: 'lbs', where: ['Costco'] }];
    expect(shoppingRunText({ event: { name: 'Cookout' }, store: null, lines })).toContain('Chicken (legs, thighs or quarters)');
  });
});

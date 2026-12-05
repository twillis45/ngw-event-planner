// ─── A SHOPPING ROW SAYS ITS TAGS IN WORDS (shopping package round 7, 12/4/2026)
// Tags leave the name line for the amount line as plain words, no pills:
// "12 lbs · Not pescatarian", "13 servings · Essential". OWNER 12/4: Essential
// is NOT a warning and is never amber; amber is only for real warnings (a diet
// conflict), and Skip. Demo lines only.
import { describe, it, expect } from 'vitest';
import { rowWords, amountLine } from '../src/shoppingRowWords.js';

const wings = { id: 'wings', item: 'Chicken wings', qty: 12, unit: 'lbs', essential: true, dietFlags: ['not pesc.'] };
const chips = { id: 'chips', item: 'Chips', qty: 13, unit: 'servings', essential: true };

describe('rowWords', () => {
  it('a diet conflict is a warning; Essential is plain', () => {
    expect(rowWords(wings, {})).toEqual([
      { key: 'diet', text: 'Not pescatarian', warn: true },
      { key: 'ess', text: 'Essential', warn: false },
    ]);
    expect(rowWords(chips, {})).toEqual([{ key: 'ess', text: 'Essential', warn: false }]);
  });
  it('Essential is dropped where every line of the group is essential, and once bought', () => {
    expect(rowWords(chips, { allEssential: true })).toEqual([]);
    expect(rowWords(chips, { got: true })).toEqual([]);
  });
  it('who brings it, a line of her own, an open decision and day-of are plain words', () => {
    const w = rowWords({ ...chips, essential: false, owner: 'Dana', buyAt: 'day-of' }, { decisionOpen: 'Menu' });
    expect(w.map((x) => x.text)).toEqual(['Dana', 'Decision open', 'Day-of']);
    expect(w.every((x) => !x.warn)).toBe(true);
    expect(rowWords({ ...chips, essential: false, added: true }, {}).map((x) => x.text)).toEqual(['Yours']);
  });
  it('a skipped line says nothing here (its row says skipped)', () => {
    expect(rowWords({ ...wings, skipped: true }, {})).toEqual([]);
  });
});

describe('amountLine', () => {
  it('the amount first, then the words', () => {
    expect(amountLine(wings, rowWords(wings, {})).map((x) => x.text)).toEqual(['12 lbs', 'Not pescatarian', 'Essential']);
    expect(amountLine(chips, rowWords(chips, {})).map((x) => x.text)).toEqual(['13 servings', 'Essential']);
  });
  it('no amount, just the words', () => {
    expect(amountLine({ item: 'Ice' }, [{ key: 'x', text: 'Yours', warn: false }]).map((x) => x.text)).toEqual(['Yours']);
  });
});

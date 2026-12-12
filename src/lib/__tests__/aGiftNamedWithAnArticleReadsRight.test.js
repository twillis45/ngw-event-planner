// A host types a gift the way she says it ("A bottle of wine"). The note must not read "thank you for the A bottle of wine".
import { thankYouGiftLine } from '../giftLog';

const line = (giftWhat) => thankYouGiftLine({ giftReceived: true, giftWhat });

describe('a gift written with its own article', () => {
  it.each([['A bottle of wine'], ['an orchid'], ['The candle set'], ['some flowers']])('%s reads once', (what) => {
    expect(line(what)).not.toMatch(/for the (a|an|the|some) /i);
  });
  it('keeps a plain gift as written', () => {
    expect(line('candle set')).toBe(' And thank you for the candle set — it meant a lot.');
  });
  it('strips only a leading article', () => {
    expect(line('A bottle of wine')).toBe(' And thank you for the bottle of wine — it meant a lot.');
    expect(line('banana bread')).toContain('the banana bread');
  });
});

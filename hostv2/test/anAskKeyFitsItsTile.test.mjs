// The rail's and the Your plan page's key for the ask door is "Ask", from the ONE label ("Ask No Guesswork" is ASK_LABEL), never a first-word guess:
// "Ask No Guesswork" broke to "Ask No / Guesswo / rk" in a tile one third of the rail wide, and its third line was cut (owner 12/15/2026).
import { describe, it, expect } from 'vitest';
import { keyWord } from '../src/neuMode.js';
import { ASK_LABEL } from '@app/lib/sectionDirectory';
describe('the ask door key', () => {
  it('is one short word taken from the one label', () => {
    expect(keyWord(ASK_LABEL)).toBe('Ask');
    expect(keyWord(ASK_LABEL).length).toBeLessThan(ASK_LABEL.length);
  });
});

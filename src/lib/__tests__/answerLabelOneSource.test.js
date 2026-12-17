// ONE SHAPE FOR "Answer the N <noun> questions" (audit 12/17/2026). The guest
// ask key (partPathFor) and the stay-questions key (partPaths menuCallsLabel)
// each spelled the shape out. answerLabel is the one writer; every rendered
// string is byte-identical to what shipped.
import fs from 'fs';
import path from 'path';
import { answerLabel } from '../partPath';
import { menuCallsLabel } from '../partPaths';
import { guestAskKey } from '../guestPath';

const read = (...p) => fs.readFileSync(path.join(__dirname, '..', '..', '..', ...p), 'utf8');

describe('answerLabel is the one writer of "Answer the N <noun> questions"', () => {
  test('plural and singular shapes', () => {
    expect(answerLabel(3, 'guest')).toBe('Answer the 3 guest questions');
    expect(answerLabel(1, 'guest')).toBe('Answer the guest question');
    expect(answerLabel(2, 'stay', 'stay’s one question')).toBe('Answer the 2 stay questions');
    expect(answerLabel(1, 'stay', 'stay’s one question')).toBe('Answer the stay’s one question');
  });
  test('the stay key (worded as meal questions, 12/17/2026) and the guest key read it', () => {
    expect(menuCallsLabel(1, true)).toBe('Answer the meal question');
    expect(menuCallsLabel(3, true)).toBe('Answer the 3 meal questions');
    expect(menuCallsLabel(1)).toBe('Make the menu call');
    expect(menuCallsLabel(3)).toBe('Make the 3 menu calls');
    expect(guestAskKey(1, { type: 'Birthday Party' })).toBe('Answer the guest question');
    expect(guestAskKey(3, { type: 'Birthday Party' })).toBe('Answer the 3 guest questions');
    expect(guestAskKey(3, { type: 'Group Trip' })).toBe('Answer the 3 traveler questions');
  });
  test('no second copy of the sentence shape exists', () => {
    expect(read('hostv2', 'src', 'partPathFor.js')).not.toMatch(/'Answer the/);
    expect(read('src', 'lib', 'partPaths.js')).not.toMatch(/'Answer the/);
  });
});

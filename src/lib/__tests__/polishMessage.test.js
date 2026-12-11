// ✨ Polish keeps every fact or is thrown away (owner, 12/11/2026).
import { polishKeptFacts, polishMessage } from '../polishMessage';

const DRAFT = 'Hi Smokey Toes, it’s Todd. I’m hosting Todd’s Winter Cookout on Saturday, December 12 at 3:30 PM at 6211 Dimrill Court, Fort Washington, MD 20744, 10 guests (2 pescatarian, 1 dairy-free, 3 shellfish allergy). You’re booked as our pitmaster / BBQ caterer.';
const KEEP = ['Smokey Toes', 'Todd', 'Todd’s Winter Cookout'];
const GOOD = 'Hi Smokey Toes, it’s Todd! I’m hosting Todd’s Winter Cookout on Saturday, December 12 at 3:30 PM at 6211 Dimrill Court, Fort Washington, MD 20744. We’ll be 10 guests (2 pescatarian, 1 dairy-free, 3 shellfish allergy), and you’re our pitmaster / BBQ caterer — thank you!';

describe('the fact guard', () => {
  test('a warmer rewrite with every fact is kept', () => {
    expect(polishKeptFacts(DRAFT, GOOD, KEEP)).toBe(true);
  });
  test('a changed time is thrown away', () => {
    expect(polishKeptFacts(DRAFT, GOOD.replace('3:30', '4:00'), KEEP)).toBe(false);
  });
  test('a dropped count is thrown away', () => {
    expect(polishKeptFacts(DRAFT, GOOD.replace('3 shellfish allergy', 'a shellfish allergy'), KEEP)).toBe(false);
  });
  test('a new price is thrown away', () => {
    expect(polishKeptFacts(DRAFT, GOOD + ' Deposit is $100.', KEEP)).toBe(false);
  });
  test('a lost name is thrown away', () => {
    expect(polishKeptFacts(DRAFT, GOOD.replace('Todd’s Winter Cookout', 'my cookout'), KEEP)).toBe(false);
  });
  test('a link the draft never had is thrown away', () => {
    expect(polishKeptFacts(DRAFT, GOOD + ' https://x.co', KEEP)).toBe(false);
  });
});

describe('polishMessage', () => {
  test('returns the polish when the guard passes', async () => {
    const r = await polishMessage(DRAFT, { keep: KEEP, call: async () => ({ ok: true, text: GOOD }) });
    expect(r.ok).toBe(true);
    expect(r.text).toBe(GOOD);
  });
  test('a failed call leaves the draft and says why', async () => {
    const r = await polishMessage(DRAFT, { keep: KEEP, call: async () => { throw new Error('Please sign in to use AI features.'); } });
    expect(r.ok).toBe(false);
    expect(r.reason).toMatch(/sign in/);
  });
  test('an invented detail is refused', async () => {
    const r = await polishMessage(DRAFT, { keep: KEEP, call: async () => ({ text: GOOD.replace('10 guests', '12 guests') }) });
    expect(r.ok).toBe(false);
    expect(r.reason).toMatch(/without changing a detail/);
  });
});

describe('a service failure is said plainly (owner 12/11)', () => {
  it('turns "AI service error" into a plain line that says the words are unchanged', async () => {
    const r = await polishMessage('Hi Sam, see you at 3 PM.', { call: async () => { throw new Error('AI service error — please try again.'); } });
    expect(r).toEqual({ ok: false, reason: 'Polish isn’t working right now. Your words are unchanged.' });
  });
});

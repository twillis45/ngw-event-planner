// L10 (owner Q3A, 12/14/2026): an occasion note the host types, and the request text generated from it for the host to
// copy. A request, not guaranteed; nothing is sent.
const { occasionRequestText, REQUEST_CAVEAT } = require('../occasionRequest');

describe('the occasion request', () => {
  test('anniversary -> the owner’s example wording', () => {
    expect(occasionRequestText('our anniversary')).toBe('We’re celebrating our anniversary: if possible, a late check-out or a quiet room. Thank you.');
  });
  test('free text rides in as typed (trailing period dropped)', () => {
    expect(occasionRequestText('Mom’s 70th birthday.')).toBe('We’re celebrating Mom’s 70th birthday: if possible, a late check-out or a quiet room. Thank you.');
  });
  test('blank or spaces -> no text at all (red-proof: clearing the note clears the request)', () => {
    expect(occasionRequestText('')).toBe('');
    expect(occasionRequestText('   ')).toBe('');
    expect(occasionRequestText(undefined)).toBe('');
  });
  test('the label says it is not guaranteed', () => { expect(REQUEST_CAVEAT).toMatch(/not guaranteed/i); });
});

// L8 (owner Q1B, 12/14/2026): Bachelor Party, Bachelorette Party and Reunion: "Is anyone traveling in?" asked once; a
// town she typed answers it (yes); with no town the create page asks; yes makes it a destination plan, no keeps it local.
const { eventFromSentence, effectiveAnswers } = require('../eventFromSentence');
const { parseSmartEventText } = require('../smartParseEvent');

const NOW = new Date('2026-12-14T15:00:00');
const SENT = {
  'Bachelor Party': ['Bachelor weekend in Nashville March 6-9 for 8', 'Bachelor weekend March 6-9 for 8'],
  'Bachelorette Party': ['Bachelorette weekend in Austin April 2-4 for 9', 'Bachelorette weekend April 2-4 for 9'],
  'Reunion': ['Family reunion in Asheville Aug 3 to Aug 7 for 12', 'Family reunion Aug 3 to Aug 7 for 12'],
};
const made = (text, said = {}) => eventFromSentence({ text, parsed: parseSmartEventText(text), said, id: 'cust-l8', rsvpCode: 'R'.repeat(22), now: NOW });
for (const [type, [withTown, without]] of Object.entries(SENT)) {
  describe(type, () => {
    test('a typed town is the answer: a destination plan, no question', () => {
      expect(made(withTown).type).toBe(type);
      expect(made(withTown).isDestination).toBe(true);
    });
    test('no town: the question is asked, once, in plain words, and the plan stays local until she answers', () => {
      expect(made(without).isDestination).toBeFalsy();
      // unanswered, not "local": the create page's travel row asks (null), it does not claim local (false)
      expect(effectiveAnswers(parseSmartEventText(without), {}).effIsDestination).toBeNull();
      expect(made(without).isDestination).not.toBe(true);
    });
    test('yes makes it a destination plan; no keeps it local', () => {
      expect(made(without, { fIsDestination: true }).isDestination).toBe(true);
      expect(made(without, { fIsDestination: false }).isDestination).toBe(false);
    });
  });
}
test('other types keep their old rule (a birthday in a bare town is still unanswered, not a destination)', () => {
  expect(made('Birthday party in Nashville March 6 for 20').isDestination).not.toBe(true);
});

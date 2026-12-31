// ─── A HELPER'S MESSAGE KEEPS ITS FACTS IN EVERY VOICE (owner, 12/18/2026) ────
// The helper sheet offers the draft's voices (As written, Tighter, Warmer, Playful, Formal). Found by a probe:
// the sheet's title ("<Name>’s job") no longer matched the helper audience, so Warmer said "Hi friends," and
// Formal "Dear guests," to ONE helper, the opener lost "Hi Jordan —" and began with a lower-case "you’re", and
// Formal rewrote the quoted button words “I can’t” to “I cannot”. A message to one helper keeps their name, their
// jobs, their times, the date, the place and the link, whatever the voice. All names synthetic.
import { draftHelperMessage, helperDayRows } from '../doItForMe';
import { deriveHelperResponsibilities } from '../helperResponsibility';
import { voiceDraft, voicesFor } from '../draftVoice';
import { useFrozenClock } from '../../testUtils/frozenClock';

// The fixtures' dates are ahead of this day: a passed date gets different words (batch 3, J7).
useFrozenClock('2026-11-01T12:00:00.000Z');
jest.useFakeTimers().setSystemTime(new Date('2026-11-01T12:00:00.000Z'));   // some drafts are written as the file loads

const LINK = 'https://example.test/hostv2/?helper=abcdefghij1234567890xy';
const EVENT = {
  id: 'e1', name: 'Friendsgiving at Pine Street', type: 'Thanksgiving', date: '2026-11-26', startTime: '16:00', startTimeSource: 'host',
  venue: 'Pine Street Commons', venueAddress: '12 Pine Street', venueCity: 'Springfield', venueState: 'IL',
  guests: [{ id: 'g-jordan', name: 'Jordan Avery' }],
  timeline: [{ id: 't-chairs', task: 'Bring folding chairs', owner: 'Jordan Avery' }],
  ros: [{ id: 'r1', time: '15:00', segment: 'Unlock the hall', owner: 'Jordan Avery' }],
};
const PROFILE = { name: 'Casey Morgan' };
const D = deriveHelperResponsibilities(EVENT);
const h = D.helpers[0];
const d = draftHelperMessage(EVENT, PROFILE, h, { responsibilities: D.responsibilities.filter((r) => r.helperId === h.id), dayRows: helperDayRows(EVENT.ros, h), link: LINK });
const shown = [d.subject, d.body].filter(Boolean).join('\n\n');
const ctx = { audience: 'helper', host: 'Casey Morgan', subject: d.subject };

describe.each(voicesFor('helper', false).filter((v) => v !== 'as-written'))('the %s voice on a message to one helper', (voice) => {
  const out = voiceDraft(shown, voice, ctx);
  test('keeps every fact: the jobs, the time, the date, the place and the link', () => {
    for (const s of ['Bring folding chairs', 'Unlock the hall — 3:00 PM', 'Thursday, November 26', '4:00 PM', 'Pine Street Commons', '12 Pine Street', LINK]) {
      expect(out).toContain(s);
    }
  });
  test('still speaks to that one person, by name, never "friends", "guests", "all" or "team"', () => {
    expect(out).toMatch(/Jordan/);
    expect(out).not.toMatch(/\b(friends|guests|everyone|Team!|Hello all|Hi all)\b/);
  });
  test('the sentence after the name does not start in lower case', () => {
    expect(out).not.toMatch(/^you[’']?re helping/m);
  });
  test('the quoted answers stay the words on the buttons', () => {
    expect(out).toContain('“I can do it”');
    expect(out).toContain('“I can’t”');
    expect(out).not.toContain('I cannot');
  });
  test('the host still signs it', () => { expect(out).toContain('Casey Morgan'); });
});
test('the as-written message carries every fact the voices must keep', () => {
  for (const s of ['Bring folding chairs', 'Unlock the hall — 3:00 PM', 'Thursday, November 26', '4:00 PM', 'Pine Street Commons', '12 Pine Street', LINK, 'Hi Jordan —']) expect(shown).toContain(s);
});

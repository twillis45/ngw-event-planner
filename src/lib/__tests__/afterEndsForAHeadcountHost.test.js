// GAPS-workflow #4: with a headcount and no named guests, After stayed on "Write the thank-yous" for good.
import { partPath } from '../partPath';
import { AFTER_PART, afterPathState, afterOpenStep } from '../afterPart';

const ev = (extra) => ({ id: 'a1', type: 'Birthday', date: '2020-06-01', guestCount: 40, guestCountSource: 'host', guests: [], ...extra });
const reconciled = { hostIntelligence: { version: 1, reconciled: { a1: '2020-06-01' }, domains: { attendance: { observations: [{ eventId: 'a1', actual: 36 }] } } } };
const state = (e, o) => afterPathState(e, { isPast: true, planned: 40, profile: reconciled, ...o });
const steps = ['turnout', 'thanks', 'recap', 'lesson'].map((k) => AFTER_PART.steps.find((s) => s.k === k));

it('once the count is in, the recap is next, then the lesson', () => {
  expect(partPath(AFTER_PART, state(ev())).current).toBe('recap');
  expect(afterOpenStep(steps, state(ev())).k).toBe('recap');
  const published = ev({ recapNote: 'Thank you all.' });
  expect(partPath(AFTER_PART, state(published)).current).toBe('lesson');
});

it('after the lesson nothing is left open, and the thank-yous are not marked done', () => {
  const e = ev({ recapNote: 'Thank you all.', lessons: 'More ice.' });
  const s = state(e);
  expect(partPath(AFTER_PART, s).current).toBe(null);
  expect(afterOpenStep(steps, s)).toBeUndefined();
  expect(steps[1].done(s)).toBe(false);
});

it('a named yes still holds the thank-yous open', () => {
  const e = ev({ guests: [{ id: 'g', name: 'Ana', rsvp: 'Yes' }] });
  expect(partPath(AFTER_PART, state(e)).current).toBe('thanks');
});

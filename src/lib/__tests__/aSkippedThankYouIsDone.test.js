// A thank-you she skipped is settled: the step is done and no cue asks for it again (audit DL11 review, 12/29/2026).
import { afterPathState, AFTER_PART } from '../afterPart';
import { deriveEventPhaseProgress } from '../phaseProgress';

const g = (id, over) => ({ id, name: id, rsvp: 'Yes', ...over });
const ev = (guests) => ({ id: 'e1', type: 'Dinner Party', date: '2026-06-01', guests, vendors: [], budget: [], timeline: [] });
const thanks = (e) => AFTER_PART.steps.find((s) => s.k === 'thanks').done(afterPathState(e, { isPast: true }));
const cue = (e) => deriveEventPhaseProgress(e, new Date('2026-06-03T12:00:00')).items.find((i) => i.id === 'thankyous');

test('thanked plus skipped finishes the thank-yous', () => {
  expect(thanks(ev([g('a', { thankYouSent: true }), g('b', { thankYouSkipped: true })]))).toBe(true);
  expect(thanks(ev([g('a', { thankYouSent: true }), g('b')]))).toBe(false);
});

test('no cue asks for a skipped thank-you', () => {
  expect(cue(ev([g('a', { thankYouSent: true }), g('b', { thankYouSkipped: true })])).handled).toBe(true);
  expect(cue(ev([g('a', { thankYouSent: true }), g('b')]))).toMatchObject({ handled: false, cueLabel: 'Send thank-yous · 1 left' });
});

// P0-2 S2 (engine): a part whose claims rest only on the host's word is "said", not settled. The count of handled
// parts, the strip words and every existing field stay exactly as they were for any plan that carries no claims.
import { planPartsProgress, planPartsCount, planPartsLine } from '../planProgress';

const at = (phase, items) => ({ phase, items });
// Made-up plans, shaped like phaseProgress items (no claims: every plan that exists today).
const PLANS = {
  empty: at('planning', []),
  fresh: at('planning', [{ id: 'date', label: 'Date', handled: false, why: 'no date' }, { id: 'venue', label: 'Venue', handled: false }]),
  half: at('planning', [{ id: 'date', label: 'Date', handled: true }, { id: 'venue', label: 'Venue', handled: false, why: 'no city', route: 'venue', cueLabel: 'Pick a city?' }]),
  all: at('planning', [{ id: 'date', label: 'Date', handled: true }, { id: 'venue', label: 'Venue', handled: true }, { id: 'food', label: 'Food', handled: true }]),
  after: at('post_event', [{ id: 'pay', label: 'Pay', handled: true }, { id: 'thanks', label: 'Thanks', handled: false }]),
};
// Frozen from origin/neu-preview before this change (planPartsProgress/planPartsCount/planPartsLine).
const BEFORE = {
  empty: [null, '', null],
  fresh: [{ done: 0, total: 2, allHandled: false, phase: 'planning' }, '0 of 2 basics set', '0 of 2 basics are set'],
  half: [{ done: 1, total: 2, allHandled: false, phase: 'planning' }, '1 of 2 basics set', '1 of 2 basics are set'],
  all: [{ done: 3, total: 3, allHandled: true, phase: 'planning' }, 'All 3 set', 'All 3 basics are set'],
  after: [{ done: 1, total: 2, allHandled: false, phase: 'post_event' }, '1 of 2 handled', '1 of 2 parts of your plan handled'],
};

describe('current plans are unchanged', () => {
  for (const [name, cues] of Object.entries(PLANS)) {
    it(name, () => {
      const p = planPartsProgress(cues);
      const [shape, count, line] = BEFORE[name];
      if (shape === null) { expect(p).toBeNull(); } else {
        const { done, total, allHandled, phase } = p;
        expect({ done, total, allHandled, phase }).toEqual(shape);
        expect(p.parts.map((x) => [x.id, x.handled])).toEqual(cues.items.map((i) => [i.id, !!i.handled]));
        expect(p.said).toBe(0);
        expect(p.parts.every((x) => x.said === false)).toBe(true);
      }
      expect(planPartsCount(p)).toBe(count);
      expect(planPartsLine(p)).toBe(line);
    });
  }
});

describe('a claim only the host made is said', () => {
  const host = [{ done: true, basis: 'host_claim' }];
  const seen = [{ done: true, basis: 'evidence', witness: 'receipt:1' }];
  it('a handled part resting on the host\'s word is said, and still counted as handled (no count moves)', () => {
    const p = planPartsProgress(at('planning', [{ id: 'a', handled: true, claims: host }, { id: 'b', handled: true, claims: seen }, { id: 'c', handled: false }]));
    expect(p.parts.map((x) => x.said)).toEqual([true, false, false]);
    expect(p.said).toBe(1);
    expect(p.done).toBe(2);
  });
  it('an open part is never said, whatever its claims', () => {
    const p = planPartsProgress(at('planning', [{ id: 'a', handled: false, claims: host }]));
    expect(p.parts[0].said).toBe(false);
  });
  it('a part with an inferred claim is not said (confirm is its own answer)', () => {
    const p = planPartsProgress(at('planning', [{ id: 'a', handled: true, claims: [{ done: true, basis: 'inferred' }] }]));
    expect(p.parts[0].said).toBe(false);
  });
});

// ─── AFTER IS A PATH (Wave 3, frozen spec 12/1/2026, §4b; owner: "go with
// recommendations") ───────────────────────────────────────────────────────────
// After reads the way the plan parts do (lib/partPath): thank-yous, the recap,
// how many came, then the lesson, each with its state and value, and one button
// for the step that is now. The money is a row group, not a step (Q3). The
// lesson is never lit while another step is open (Q4). after-gifts lights the
// thank-yous and after-album the recap. Made-up plans only (@example.com, 555).
import { partPath } from '../partPath';
import { AFTER_PART, afterPathState, afterStepFor } from '../afterPart';
import { engineStepFor } from '../partPaths';

const states = (p) => Object.fromEntries(p.steps.map((s) => [s.k, s.state]));
const PAST = '2020-06-01';
const guest = (name, extra) => ({ id: name.toLowerCase(), name, email: name.toLowerCase() + '@example.com', phone: '555-0100', rsvp: 'Yes', ...extra });
const party = (extra) => ({
  id: 'after-1', type: 'Birthday Party', name: 'A birthday at ours', date: PAST, guestCount: 20, guestCountSource: 'host',
  guests: [guest('Ana'), guest('Ben'), guest('Cal', { rsvp: 'No' })],
  ...extra,
});
const reconciledFor = (ev, actual) => ({
  hostIntelligence: {
    version: 1,
    reconciled: { [ev.id]: PAST },
    domains: { attendance: { observations: [{ eventId: ev.id, date: PAST, estimate: 20, actual }] } },
  },
});
// `planned` is the shell's own headcount (guestNumber), passed in, never re-derived.
const st = (ev, o) => afterPathState(ev, { isPast: true, profile: null, planned: 20, ...(o || {}) });

describe('after, start to finish', () => {
  test('a past plan has four steps, in order, and the money is not one of them', () => {
    const p = partPath(AFTER_PART, st(party()));
    expect(p.steps.map((s) => s.k)).toEqual(['thanks', 'recap', 'turnout', 'lesson']);
    expect(p.current).toBe('thanks');
    expect(p.action).toEqual({ step: 'thanks', kind: 'thanks', label: 'Write the thank-yous' });
  });

  test('thank-yous count the thanked; a skip is her answer, so thanked plus skipped is done', () => {
    const half = party({ guests: [guest('Ana', { thankYouSent: true }), guest('Ben', { thankYouSkipped: true }), guest('Cal', { rsvp: 'No' })] });
    const p = partPath(AFTER_PART, st(half));
    expect(p.steps.find((s) => s.k === 'thanks')).toMatchObject({ val: '1 of 2', state: 'done' });
    const open = party({ guests: [guest('Ana', { thankYouSent: true }), guest('Ben')] });
    expect(partPath(AFTER_PART, st(open)).steps.find((s) => s.k === 'thanks')).toMatchObject({ val: '1 of 2', state: 'now' });
    const all = party({ guests: [guest('Ana', { thankYouSent: true }), guest('Ben', { thankYouSent: true })] });
    expect(states(partPath(AFTER_PART, st(all))).thanks).toBe('done');
  });

  test('after the thank-yous, the recap, then how many came (Q4)', () => {
    const thanked = party({ guests: [guest('Ana', { thankYouSent: true }), guest('Ben', { thankYouSent: true })] });
    const p = partPath(AFTER_PART, st(thanked));
    expect(p.current).toBe('recap');
    expect(p.action).toEqual({ step: 'recap', kind: 'recap', label: 'Preview what guests see' });
    expect(p.steps.find((s) => s.k === 'recap').val).toBe('not started');

    const published = { ...thanked, recapNote: 'What a day. Thank you all for coming.' };
    const q = partPath(AFTER_PART, st(published, { recapDraft: published.recapNote, albumDraft: '' }));
    expect(q.steps.find((s) => s.k === 'recap')).toMatchObject({ val: 'on the invite link', state: 'done' });
    expect(q.current).toBe('turnout');
    expect(q.action).toEqual({ step: 'turnout', kind: 'turnout', label: 'Record it' });
  });

  test('a recap edited since it was published is not done', () => {
    const ev = party({ guests: [guest('Ana', { thankYouSent: true })], recapNote: 'Thank you all.' });
    const p = partPath(AFTER_PART, st(ev, { recapDraft: 'Thank you all, again.', albumDraft: '' }));
    expect(p.steps.find((s) => s.k === 'recap')).toMatchObject({ val: 'not published', state: 'now' });
  });

  test('how many came reads the recorded number against the planned one', () => {
    const ev = party({ guests: [guest('Ana', { thankYouSent: true })], recapNote: 'Thanks.' });
    const p = partPath(AFTER_PART, st(ev, { profile: reconciledFor(ev, 17), recapDraft: 'Thanks.' }));
    expect(p.steps.find((s) => s.k === 'turnout')).toMatchObject({ val: '17 of 20', state: 'done' });
    expect(p.current).toBe('lesson');
    expect(p.action).toEqual({ step: 'lesson', kind: 'lesson', label: 'Save it' });
  });

  test('the lesson is never lit while another step is open (Q4)', () => {
    // Saved out of order: the lesson is done, the thank-yous are still open.
    const ev = party({ lessons: 'Get three bags of ice per cooler.' });
    for (const o of [{}, { profile: reconciledFor(ev, 18) }]) {
      const p = partPath(AFTER_PART, st(ev, o));
      expect(p.current).not.toBe('lesson');
    }
    // Nothing done at all: the lesson is later, never now.
    expect(states(partPath(AFTER_PART, st(party()))).lesson).toBe('later');
  });

  test('the saved lesson is the lesson step’s value', () => {
    const ev = party({ lessons: 'Get three bags of ice per cooler.' });
    const v = partPath(AFTER_PART, st(ev)).steps.find((s) => s.k === 'lesson').val;
    expect(v).toBe('Get three bags of ice per cooler.');
  });

  test('with no planned count, how many came is not asked', () => {
    const ev = party({ guestCount: 0, guestCountSource: undefined, guests: [] });
    expect(partPath(AFTER_PART, st(ev, { planned: 0 })).steps.map((s) => s.k)).not.toContain('turnout');
  });

  test('everything done: nothing is lit and there is no button', () => {
    const ev = party({ guests: [guest('Ana', { thankYouSent: true })], recapNote: 'Thanks.', lessons: 'More ice.' });
    const p = partPath(AFTER_PART, st(ev, { profile: reconciledFor(ev, 19), recapDraft: 'Thanks.' }));
    expect(p.current).toBe(null);
    expect(p.action).toBe(null);
  });
});

describe('after, before the day (preview)', () => {
  test('no step shows until a route asks for one', () => {
    const ev = party({ date: '2099-06-01' });
    expect(partPath(AFTER_PART, afterPathState(ev, { isPast: false })).steps).toEqual([]);
  });
  test('the gift log and the album route each show their own step', () => {
    const ev = party({ date: '2099-06-01' });
    expect(partPath(AFTER_PART, afterPathState(ev, { isPast: false, giftsAsked: true })).steps.map((s) => s.k)).toEqual(['thanks']);
    expect(partPath(AFTER_PART, afterPathState(ev, { isPast: false, albumAsked: true })).steps.map((s) => s.k)).toEqual(['recap']);
  });
});

describe('the engine leads After', () => {
  test('after-gifts lights the thank-yous; after-album lights the recap', () => {
    expect(afterStepFor({ kind: 'stage:after', focus: 'gifts' })).toBe('thanks');
    expect(afterStepFor({ kind: 'stage:after', focus: 'album' })).toBe('recap');
    expect(afterStepFor({ kind: 'stage:after', focus: null })).toBe(null);
    expect(afterStepFor({ kind: 'budget' })).toBe(null);
  });
  test('engineStepFor reads the same mapping from the board’s actions', () => {
    const ev = party();
    expect(engineStepFor('after', { id: 'x', route: { focusField: 'after-gifts' } }, ev)).toBe('thanks');
    expect(engineStepFor('after', { id: 'x', route: { focusField: 'after-album' } }, ev)).toBe('recap');
    expect(engineStepFor('after', { id: 'x', route: { tab: 'Budget' } }, ev)).toBe(null);
    expect(engineStepFor('after', { id: 'decision:hosting_model' }, ev)).toBe(null);
  });
});

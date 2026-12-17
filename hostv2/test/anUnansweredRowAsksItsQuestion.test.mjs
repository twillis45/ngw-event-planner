// ─── AN UNANSWERED ROW ASKS ITS QUESTION (owner, 12/16/2026, Make it yours at 1440) ─────────────
// "Not yet" under Who it's for, Why it matters, The moment and Hashtag said nothing: not a status,
// not a question, not an action, and four identical copies. An unanswered row's second line is the
// question the row asks; an answered row shows its answer; a row with no question shows nothing.
// One rule, in partPath: a step may declare `ask`, shown as its second line while it is not done.
import { describe, it, expect } from 'vitest';
import { partPath } from '../../src/lib/partPath.js';
import { meaningPart, MEANING_FIELDS, MEANING_TAG_ASK } from '../src/MeaningPartPage.jsx';

const PLACEHOLDERS = /^(not yet|not set( yet)?|to do|none|nothing yet)$/i;
const rows = (h, ev) => partPath(meaningPart(h, ev, true), {}).steps;

describe('Make it yours rows', () => {
  it('an unanswered row says its own question, and no two rows say the same line', () => {
    const steps = rows({}, {});
    const asks = [...MEANING_FIELDS.map((f) => f.ask), MEANING_TAG_ASK];
    expect(steps.map((s) => s.sub)).toEqual(asks);
    expect(new Set(steps.map((s) => s.sub)).size).toBe(steps.length);
    for (const s of steps) { expect(s.sub).not.toMatch(PLACEHOLDERS); expect(s.val).toBe(''); }
  });
  it('an answered row shows its answer, not its question', () => {
    const steps = rows({ honoree: 'Dana Reyes', meaning_why: 'Twenty-two years' }, { hashtag: 'DanaTurns60' });
    expect(steps[0].sub).toBe('Dana Reyes');
    expect(steps[1].sub).toBe('Twenty-two years');
    expect(steps[2].sub).toBe(MEANING_FIELDS[2].ask);
    expect(steps[3].val).toBe('#DanaTurns60');
    expect(steps[3].sub || '').toBe('');
  });
  it('a step with no ask shows nothing extra', () => {
    const p = partPath({ steps: [{ k: 'a', label: 'A', value: () => '' }] }, {});
    expect(p.steps[0].sub).toBeUndefined();
  });
});

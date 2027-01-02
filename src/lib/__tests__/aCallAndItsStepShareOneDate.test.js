// ONE `when` PER CALL/STEP PAIR (owner, 12/18/2026: "everything date related must be connected").
// A checklist step that names a call in `answeredBy` is that call. The two used to carry
// their own offsets (14 of 31 pairs disagreed: Day Party food was T-21 as a call and
// T-28 as its step, so Calls said "11 days ago" over a Checklist that said 18 late).
// The step's date wins. This guard reads the playbooks as the engine serves them, so a
// new pair that drifts fails here.
import { ALL_PLAYBOOKS, getPlaybook } from '../playbooks';

const offset = (when) => {
  const raw = String(when || '').trim();
  const after = /^T0\s*\+\s*(\d+)\s*d$/i.exec(raw);
  if (after) return parseInt(after[1], 10);
  const m = /^T(-?\d+)/.exec(raw);
  return m ? parseInt(m[1], 10) : null;
};

const pairs = [];
for (const raw of ALL_PLAYBOOKS) {
  const pb = getPlaybook(raw.type);
  for (const t of pb.tasks || []) {
    for (const id of t.answeredBy || []) {
      const d = (pb.decisions || []).find((x) => x && x.id === id);
      pairs.push({ type: pb.type, call: id, step: t.id, stepWhen: t.when, callWhen: d && d.when, hasCall: !!d });
    }
  }
}

describe('a call and the checklist step that answers it are one date', () => {
  test('the corpus has the pairs this guard reads (26 today)', () => {
    expect(pairs.length).toBeGreaterThanOrEqual(26); // 31 until 1/2/2027: five pairs went with the removed calls
  });

  test('Day Party food: the call is the step\'s date (T-28, not T-21)', () => {
    const p = pairs.find((x) => x.type === 'Day Party' && x.call === 'food');
    expect(p.stepWhen).toBe('T-28d');
    expect(offset(p.callWhen)).toBe(offset(p.stepWhen));
  });

  test.each(pairs.map((p) => [`${p.type} · ${p.call} ← ${p.step}`, p]))('%s', (_n, p) => {
    expect(p.hasCall).toBe(true);
    expect(offset(p.callWhen)).toBe(offset(p.stepWhen));
  });
});

describe('two steps naming one call', () => {
  const { withStepDates } = require('../playbooks');
  const pb = {
    type: 'X',
    tasks: [{ id: 'a', when: 'T-14d', answeredBy: ['c1'] }, { id: 'b', when: 'T-28d', answeredBy: ['c1'] }, { id: 'z', when: 'T-3d' }],
    decisions: [{ id: 'c1', when: 'T-21d' }, { id: 'c2', when: 'T-9d' }],
  };
  test('the earlier step\'s date wins, whichever is listed first', () => {
    const out = withStepDates(pb);
    expect(out.decisions.find((d) => d.id === 'c1').when).toBe('T-28d');
    const flipped = withStepDates({ ...pb, tasks: [...pb.tasks].reverse() });
    expect(flipped.decisions.find((d) => d.id === 'c1').when).toBe('T-28d');
  });
  test('a call no step names keeps its own date', () => {
    expect(withStepDates(pb).decisions.find((d) => d.id === 'c2').when).toBe('T-9d');
  });
});

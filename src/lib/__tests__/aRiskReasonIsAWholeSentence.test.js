// A RISK'S REASON IS A WHOLE SENTENCE OR NOTHING (12/26/2026). The "Worth having a plan for" rows take their reason from
// the risk's authored mitigation. Those are paragraphs, and the length cap cut them at a comma or a colon, so the rows read
// "A 2008 study of 2,518 college students". Every playbook risk is checked against the sentence it was taken from.
import { getActionReason } from '../actionReason';
import { ALL_PLAYBOOKS } from '../playbooks';
import { SHARED_SAFETY_RISKS } from '../playbooks/sharedSafety';
import { SHARED_COMMON_RISKS } from '../playbooks/sharedCommon';
import { cookRisksFor } from '../playbooks/cookLever';

// Every authored risk the plan can raise: the playbooks' own, the cook's, and the two shared lists with their trip and
// head-count wordings. A shared wording that counts days is read with three.
const wordings = (r) => [r, r.onTrip, r.mitigationByMode, r.onTrip && r.onTrip.mitigationByMode]
  .flatMap((v) => (v ? [v.mitigation, v.count] : []))
  .filter(Boolean)
  .map((m) => ({ id: r.id, trigger: r.trigger, mitigation: typeof m === 'function' ? m(3) : m }));
const RISKS = [...ALL_PLAYBOOKS.flatMap((p) => [...(p.risks || []), ...cookRisksFor(p)]), ...SHARED_SAFETY_RISKS, ...SHARED_COMMON_RISKS]
  .filter(Boolean).flatMap(wordings);
const reasonOf = (r) => getActionReason({ title: `Have a plan for: ${r.trigger}`, consequence: r.mitigation, surface: 'risks' });
// What may follow a shown sentence: its end mark, then the end of the copy or the next sentence's capital or figure.
const SENTENCE_END = /^[.!?]?(\s*$|(?<=[.!?])\s+["“(]?[A-Z0-9])/;
const endsASentence = (copy, shown) => SENTENCE_END.test(copy.replace(/\s+/g, ' ').trim().slice(shown.length));

describe('the reason on a risk row', () => {
  test('is a whole sentence of the authored mitigation, never a cut', () => {
    expect(RISKS.length).toBeGreaterThan(0);
    const cut = RISKS.map((r) => ({ r, got: reasonOf(r) }))
      .filter(({ r, got }) => got && !endsASentence(r.mitigation, got.text))
      .map(({ r, got }) => `${r.id}: "${got.text}"`);
    expect(cut).toEqual([]);
  });

  test('a whole sentence that fits still shows', () => {
    expect(RISKS.map(reasonOf).filter(Boolean).length).toBeGreaterThan(0);
  });

  test('an abbreviation or a decimal does not end the sentence', () => {
    for (const mitigation of ['Reconcile the count vs. the guarantee a week out.', 'Allow 1.5 lb of ice per guest on a hot day, and more for the bar.']) {
      const got = getActionReason({ title: 'Have a plan for: it', consequence: mitigation });
      expect(got === null || endsASentence(mitigation, got.text)).toBe(true);
    }
  });
});

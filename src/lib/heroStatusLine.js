// ─── THE LINE UNDER THE HERO (owner OK "Ok all", 12/3/2026) ──────────────────
//
// Guests audit F-14 (renders: artifact FmmT5RHB5jkhUPdRrKqKi5). The board put a
// second headline under the hero: "Mostly on course — time got tight, and
// spending is past your number. Worth a look today." A verdict, a list of
// slips and a vague call to action, under a hero that already asks one thing.
// One headline (UX_12), host words (UX_06):
//   - under a late step, nothing: the step already says it is late, and the
//     overspend shows in Where you stand;
//   - under a call the plan is running on our pick, that sentence alone;
//   - otherwise one plain fact, no verdict, no call to action.
// The shell (HostShellV2's status block) renders what this returns.
//
// PURE. Returns null when there is nothing to say (the shell falls through to
// its calm and on-track lines), { text: null } when the line is withheld, or
// { text, joinedAssurance } when it speaks.

import { lateSubjectLine } from './nextStepWords';
import { expectedOverClause } from './budgetCopy';

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

/**
 * @param heroIsLateStep        the hero is a late checklist step
 * @param heroSpeaksThisOverdue the hero is a late call the board is asking
 * @param assurance             that call's "the plan uses our pick" sentence
 * @param overdueDecisions      how many calls are late (read only when heroLate is not passed)
 * @param heroLate              the hero's OWN subject and how many of it slid:
 *                              { noun, nouns, count } from nextStepWords.heroLateSubject,
 *                              or null when the hero is not late. When passed, the line
 *                              says that (payments under a payments hero), never the
 *                              decision board's count.
 * @param compressed            the plan has less runway than usual
 * @param overBy                dollars the expected cost is over the budget
 * @param heroIsBudget          the hero is the budget itself: it already says so
 * @param heroHasStep           a step is on the card: the line under it is that step's own, so the overspend is not said there
 *                              (3.s3, audit batch 9, taken under the standing approval; it changes the owner's 12/3/2026 "one plain
 *                              fact" ruling for the overspend, and the owner's yes is still to come)
 * @param solemn                a solemn event: no count of late decisions
 * @param fmt                   money formatter
 */
export function heroStatusLine({ heroIsLateStep, heroSpeaksThisOverdue, heroIsBudget, assurance, overdueDecisions, heroLate, compressed, overBy, solemn, fmt, heroHasStep } = {}) {
  const slips = [];
  const od = Number(overdueDecisions) || 0;
  if (heroLate !== undefined) {
    // The hero's own subject, said once and kindly (WM5: late is never a failure).
    const said = !heroSpeaksThisOverdue && !solemn ? lateSubjectLine(heroLate) : null;
    if (said) slips.push(said.charAt(0).toLowerCase() + said.slice(1));
  } else if (od > 0 && !heroSpeaksThisOverdue && !solemn) {
    slips.push(od === 1 ? 'one decision slid past its date' : 'a few decisions slid past their dates');
  }
  if (compressed) slips.push('the date is close');
  const over = Number(overBy) || 0;
  const overHeld = over > 0 && !heroIsBudget && !!heroHasStep;
  if (over > 0 && !heroIsBudget && !heroHasStep) slips.push(expectedOverClause(fmt ? fmt(over) : `$${Math.round(over)}`));
  // Withheld, not empty: a late step must not get the calm "All quiet" line either.
  if (heroIsLateStep) return { text: null };
  // The assurance takes the line's place only where there was a line: with
  // nothing else to say, the card speaks it in its own slot, as before.
  if (heroSpeaksThisOverdue && assurance) return slips.length || overHeld ? { text: String(assurance), joinedAssurance: true } : null;
  // Withheld, not empty, when the overspend was all there was to say: "On track" would be false over budget.
  if (!slips.length) return overHeld ? { text: null } : null;
  return { text: `${cap(slips.slice(0, 2).join(', and '))}.`, joinedAssurance: false };
}

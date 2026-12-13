// What the two "How you plan" answers change, in words (owner 12/13/2026). PURE.
// Mirrors lib/playbooks computeHostAdaptation: first_time -> 'high' hand-holding (a few calls at a time, a lower bar for
// "underwater"); experienced on an easy event -> 'light' (the whole list); solo on a big or hard event -> 'high';
// has_help only rewords some decisions (five playbooks). Safety (allergy, dietary, overdue) stays first for everyone.
// Unanswered says nothing: the engine keeps its neutral 'standard'.
const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');

export function hostPacingLines(profile, helperCount) {
  const p = profile || {};
  const n = Number.isFinite(helperCount) ? Math.max(0, helperCount) : 0;
  const experience = p.hostExperience === 'first_time'
    ? 'I’ll show a few open calls at a time, and anything about safety stays first.'
    : p.hostExperience === 'experienced'
      ? 'I’ll show your whole list and stay out of the way. If you fall behind on time, I’ll slow down anyway.'
      : null;
  const capacity = p.hostCapacity === 'solo'
    ? 'On a big or hard event I’ll go step by step with you.'
    : p.hostCapacity === 'has_help'
      ? (n > 0
        ? plural(n, 'helper') + ' on this plan. On some events I word the big decisions around them.'
        : 'No helpers named on this plan yet. Add them under Space, seats and helpers and I’ll plan around them.')
      : null;
  return { experience, capacity };
}

// ─── THE ONE PICK-OR-NEW LIST (owner, 12/8/2026) ─────────────────────────────
// A phone shows nothing for a text box over a <datalist>, so a field that is
// "one of these, or something new" is a select with a "New …" door. This is the
// list that select shows: the defaults, then what the plan already holds, then —
// so a stored value never vanishes — the stored value itself when it is neither.
// PURE.

const clean = (v) => String(v == null ? '' : v).trim();

/**
 * @param {Array<string>} defaults the common choices, shown first
 * @param {Array<string>} existing  what the plan already holds (may repeat)
 * @param {string} [stored]         the value already saved on this field
 * @returns {Array<string>} distinct, trimmed, blanks dropped
 */
export function mergePickOptions(defaults, existing, stored) {
  const out = [];
  for (const v of [...(defaults || []), ...(existing || []), stored]) {
    const t = clean(v);
    if (t && !out.includes(t)) out.push(t);
  }
  return out;
}

/** What a "New …" box commits: the trimmed text, or null when there is nothing to save. */
export function newPickValue(text) {
  const t = clean(text);
  return t || null;
}

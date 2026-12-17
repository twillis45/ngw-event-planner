// ─── THE SHELL'S LISTS: THE RULES THEY SHARE (owner, 12/1/2026) ─────────────
// The plan switcher, Search, All sections and the ☰ menu moved onto the Wave 1
// frame (renders https://claude.ai/artifact/JzxnFWZS9CzmmTnh1VdAZS, approved
// "go with recommendations"). The words and the order live here, so the
// sheets only draw them, and test/theShellListsReadPlainly reads them.

/** When a plan is, in words: "in 11 days", "6 days ago", "Today". */
export function whenLabel(days) {
  if (days === null || days === undefined || !Number.isFinite(days)) return 'No date yet';
  if (days === 0) return 'Today';
  if (days === 1) return 'Tomorrow';
  if (days === -1) return 'Yesterday';
  return days > 0 ? `in ${days} days` : `${-days} days ago`;
}

/** Search's results: places first, then plans, on name, sub-line and the words a place is also known by (`words`, from
 *  searchIndex.js: the part names that live under a door, its old names), up to 40.
 *  Enter on an empty field opens the first place (owner, 12/1/2026). */
export function searchResults({ plans = [], places = [], q = '' }) {
  const needle = String(q || '').trim().toLowerCase();
  const match = (it) => !needle || `${it.label} ${it.sub || ''} ${it.words || ''}`.toLowerCase().includes(needle);
  const all = [...places.filter(match), ...plans.filter(match)].slice(0, 40);
  return { all, places: all.filter((it) => it.kind !== 'event'), plans: all.filter((it) => it.kind === 'event') };
}

/** ↑ ↓ move the highlight one row, wrapping at the ends. */
export function stepIndex(i, n, key) {
  if (!n) return 0;
  if (key === 'ArrowDown') return (i + 1) % n;
  if (key === 'ArrowUp') return (i - 1 + n) % n;
  return i;
}

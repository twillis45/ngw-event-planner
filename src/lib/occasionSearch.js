import { resolveCanonicalType } from './eventTaxonomyAdapter';
import { griefIn, startsAGriefWord } from './griefWords.mjs';

/** The occasions the search box offers for what she typed, out of `types`. */
export function searchOccasions(query, types) {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return [];
  let canon = null;
  try { canon = resolveCanonicalType(q); } catch { canon = null; }
  // "celebration of l" was answered with Birthday until the word was finished.
  if (startsAGriefWord(q) && q.startsWith('celebration') && types.includes('Repast')) return ['Repast'];
  const list = types.filter((t) => t.toLowerCase().includes(q));
  if (canon && types.includes(canon) && !list.includes(canon)) list.unshift(canon);
  // A mourning word half typed. Shiva and yahrzeit have no plan of ours, so none is
  // offered, the same answer creation gives.
  if (!list.length && startsAGriefWord(q) && types.includes('Repast')) list.push('Repast');
  return list;
}

/** What the box says when nothing fits. Never a bbq to someone in mourning. */
export const noMatchLine = (query) => (griefIn(query) ? 'Nothing matches.' : 'Nothing matches — “bbq”, “boil”, and “get together” all work.');

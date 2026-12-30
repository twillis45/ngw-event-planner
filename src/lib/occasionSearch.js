import { resolveCanonicalType } from './eventTaxonomyAdapter';
import { griefIn, startsAGriefWord } from './griefWords.mjs';

/** The occasions the search box offers for what she typed, out of `types`. */
export function searchOccasions(query, types) {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return [];
  let canon = null;
  try { canon = resolveCanonicalType(q); } catch { canon = null; }
  const list = types.filter((t) => t.toLowerCase().includes(q));
  if (canon && types.includes(canon) && !list.includes(canon)) list.unshift(canon);
  // A mourning word is never answered with "Nothing matches" and a bbq: the
  // nearest plan we have is offered, and she decides (12/30/2026).
  if (!list.length && (griefIn(q) || startsAGriefWord(q)) && types.includes('Repast')) list.push('Repast');
  return list;
}

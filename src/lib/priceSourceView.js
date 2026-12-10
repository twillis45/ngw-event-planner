// ─── "Where this number came from", the price half (SH10) ────────────────────
//
// A read-only view over what a line already carries: its costProvenance (tier,
// confidence, lastVerified, source ids), the registry those ids resolve in
// (COST_SOURCES: org, url), and priceBasis. Nothing is written or invented here.
//
//   cited     the line's cost block resolves in COST_SOURCES: confidence, when it
//             was last checked, and each source's name and link.
//   host      her own price: "Your price".      quote: "Your caterer's quote".
//   estimate  no source: the existing label, "Estimate — no price source yet",
//             and nothing else. Never a made-up source.
//   none      no line to read (null).
// PURE.
import { isGroundedCost, costSourcesFor } from './knowledge/costProvenance';
import { priceBasisFor } from './priceBasis';
import { formatVintage } from './priceVintage';

/**
 * @param {object} line  a plan line (costProvenance, priceBasis, locked, added, quotedBy)
 * @param {string} [type] playbook type, for the estimate's acknowledgement
 * @returns {{ kind:'cited'|'host'|'quote'|'estimate', label:string|null, confidence:string|null,
 *            checked:string|null, sources:{org:string, url:string|null}[] } | null}
 */
export function priceSourceView(line, type) {
  if (!line) return null;
  const basis = line.priceBasis || priceBasisFor(line, type);
  if (!basis) return null;
  if (basis.kind !== 'cited') return { kind: basis.kind, label: basis.label || null, confidence: null, checked: null, sources: [] };
  const prov = isGroundedCost(line.costProvenance) ? line.costProvenance : line.provenance;
  const conf = prov && typeof prov.confidence === 'string' && prov.confidence.trim() ? prov.confidence.trim() : null;
  return {
    kind: 'cited',
    label: null,
    confidence: conf,
    checked: formatVintage(prov && prov.lastVerified) || null,
    sources: costSourcesFor(prov).map((s) => ({ org: String(s.org || '').trim(), url: s.url ? String(s.url) : null })).filter((s) => s.org),
  };
}

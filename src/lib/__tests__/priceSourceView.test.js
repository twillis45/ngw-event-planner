import { priceSourceView } from '../priceSourceView';
import { COST_SOURCES } from '../knowledge/costProvenance';

const id = Object.keys(COST_SOURCES)[0];

describe('the price half of "Where this number came from"', () => {
  test('a cited line shows its sources by name and link, when it was checked, and its confidence', () => {
    const line = { id: 'p', costProvenance: { tier: 'researched', confidence: 'medium', verificationStatus: 'cited', sources: [id], lastVerified: '2026-08-18' } };
    const v = priceSourceView(line, 'Watch Party');
    expect(v.kind).toBe('cited');
    expect(v.confidence).toBe('medium');
    expect(v.checked).toBe('Aug 2026');
    expect(v.sources).toEqual([{ org: COST_SOURCES[id].org, url: COST_SOURCES[id].url || null }]);
  });

  test('a line with no source says only the existing estimate label, never a source', () => {
    const v = priceSourceView({ id: 'p_nothing_cited', costProvenance: { tier: 'heuristic', sources: [] } }, 'Watch Party');
    expect(v).toEqual({ kind: 'estimate', label: 'Estimate — no price source yet', confidence: null, checked: null, sources: [] });
  });

  test('her own price is hers; a source id that does not resolve is not grounding', () => {
    expect(priceSourceView({ id: 'p', locked: 40 }, 'Watch Party').label).toBe('Your price');
    const v = priceSourceView({ id: 'p', costProvenance: { tier: 'researched', sources: ['not-a-real-source'] } }, 'Watch Party');
    expect(v.kind).toBe('estimate');
    expect(v.sources).toEqual([]);
  });

  test('no line, no view', () => { expect(priceSourceView(null)).toBeNull(); });
});

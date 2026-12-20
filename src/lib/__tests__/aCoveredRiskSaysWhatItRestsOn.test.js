// P0-2 S1 (risks): a risk is never marked covered without a stated basis. The host's tap "I've covered this" is the
// host's word: it is stored as a counted `host_claim` beside the value, in the same patch (statusBasis.settleClaim),
// never as a bare `riskStatus` write. One builder (riskCover.coverRiskPatch), used by every writer.
import fs from 'fs';
import path from 'path';
import { coverRiskPatch } from '../riskCover';
import { basisFor, countsGreen } from '../statusBasis';

const ROOT = path.resolve(__dirname, '../../..');
const walk = (dir, out = []) => {
  for (const n of fs.readdirSync(dir, { withFileTypes: true })) {
    if (n.name === 'node_modules' || n.name === '__tests__' || n.name === 'review-artifacts') continue;
    const p = path.join(dir, n.name);
    if (n.isDirectory()) walk(p, out); else if (/\.(js|jsx|mjs)$/.test(n.name)) out.push(p);
  }
  return out;
};

describe('coverRiskPatch: the one way a risk is covered', () => {
  const event = { id: 'e1', riskStatus: { a: 'dismissed' }, statusBasis: { 'checklist:t1': { basis: 'host_claim', at: 'x' } } };
  const at = '2026-12-17T10:00:00.000Z';

  it('stores the value AND a host_claim basis in one patch', () => {
    const p = coverRiskPatch(event, 'wx-rain', { at });
    expect(p.riskStatus).toEqual({ a: 'dismissed', 'wx-rain': 'dismissed' });
    expect(p.statusBasis['risk:wx-rain']).toEqual({ basis: 'host_claim', at });
  });
  it('keeps the other claims already recorded', () => {
    const p = coverRiskPatch(event, 'wx-rain', { at });
    expect(p.statusBasis['checklist:t1']).toEqual({ basis: 'host_claim', at: 'x' });
  });
  it('a covered risk reads as the host\'s word, never green', () => {
    const p = coverRiskPatch(event, 'r1', { at });
    const b = basisFor('risk:r1', { ...event, ...p });
    expect(b).toBe('host_claim');
    expect(countsGreen(b)).toBe(false);
  });
  it('tolerates an event with no riskStatus yet', () => {
    const p = coverRiskPatch({ id: 'e2' }, 'r1', { at });
    expect(p.riskStatus).toEqual({ r1: 'dismissed' });
    expect(p.statusBasis['risk:r1'].basis).toBe('host_claim');
  });
  it('refuses a risk with no id (no anonymous claim)', () => {
    expect(() => coverRiskPatch(event, '')).toThrow();
  });
});

describe('sweep: nothing in the host shell or the engine writes riskStatus on its own', () => {
  // src/App.js is the FROZEN legacy shell (donor only); statusBasis.js is the sanctioned builder.
  const files = [...walk(path.join(ROOT, 'hostv2/src')), ...walk(path.join(ROOT, 'src/lib'))]
    .filter((f) => !/statusBasis\.js$/.test(f));
  const WRITE = /(?<![.\w])riskStatus\s*:|\.riskStatus\s*=(?!=)/;

  it('(premise) the sweep sees the host shell', () => {
    expect(files.some((f) => f.endsWith('hostv2/src/HostShellV2.jsx'))).toBe(true);
  });
  it('no direct riskStatus write outside the builder', () => {
    const hits = [];
    for (const f of files) {
      fs.readFileSync(f, 'utf8').split('\n').forEach((line, i) => {
        if (/^\s*(\/\/|\*|\/\*)/.test(line)) return;
        if (WRITE.test(line)) hits.push(path.relative(ROOT, f) + ':' + (i + 1));
      });
    }
    expect(hits).toEqual([]);
  });
  it('both "I\'ve covered this" writers in the shell go through coverRiskPatch', () => {
    const src = fs.readFileSync(path.join(ROOT, 'hostv2/src/HostShellV2.jsx'), 'utf8');
    expect((src.match(/coverRiskPatch\(/g) || []).length).toBeGreaterThanOrEqual(2);
  });
});

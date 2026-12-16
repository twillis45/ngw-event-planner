// THE LIT KEY NAMES THE NEXT WORK, AS A RATCHET (owner 12/16/2026). A label literal that opens a place instead of naming the work ("Open the food plan",
// "Continue", "Next", "Go", "View", "Start") written where a label, cta or key is built can reach a lit key. This pins today's count per file
// (test/litKeyContainerBaseline.json) so the number only falls; a new one fails here naming the file. A literal is paid down by routing the key
// through the part's own act (lib/partPath partPath / partPathFor litKeyFor), never by hand-writing a label per page.
// Lower the baseline after a fix: LITKEY_WRITE=1 npx vitest run test/theLitKeyNeverNamesTheContainer.test.mjs (it refuses to raise a count).
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isContainerLabel } from '../../src/lib/partPath.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, '../..');
const BASELINE = path.join(HERE, 'litKeyContainerBaseline.json');
const ROOTS = ['src/lib', 'hostv2/src'];
// Authored data, not a key: the playbooks' own words, the knowledge sources' labels, the experience composer's, vendor accountability's.
const DATA = /^src\/lib\/(playbooks\/data|knowledge|experience|vendorAccountability)\//;
// A label built from a literal: a label/cta/key property, or a map entry whose whole value is the label (phaseProgress CUE_ACTIONS, stepTarget).
const PROP = /\b(?:label|cta|actionLabel|keyLabel|primaryCta|ctaLabel|go)\s*[:=]\s*(['"`])([^'"`\n]*)\1/g;
// A lit key (.neu-af-cta, .neu-calm-go) whose text is a literal in the JSX: <button className="neu-af-cta"><i .../>Open<Glyph/></button>.
const LITJSX = /className="[^"]*(?:neu-af-cta|neu-calm-go)[^"]*"[^>]*>\s*(?:<i [^>]*\/>)?\s*([A-Z][^<{]*)/g;
const ENTRY = /^\s*['\w-]+:\s*(['"`])([^'"`\n]*)\1,?\s*(?:\/\/.*)?$/;

const walk = (d, out = []) => {
  for (const f of fs.readdirSync(path.join(REPO, d), { withFileTypes: true })) {
    const rel = d + '/' + f.name;
    if (f.isDirectory()) { if (f.name !== '__tests__' && f.name !== 'node_modules') walk(rel, out); } else if (/\.(js|jsx)$/.test(f.name) && !/\.test\./.test(f.name)) out.push(rel);
  }
  return out;
};
export const census = () => {
  const found = {}; const lines = [];
  for (const rel of ROOTS.flatMap((r) => walk(r)).filter((r) => !DATA.test(r))) {
    const text = fs.readFileSync(path.join(REPO, rel), 'utf8').split('\n');
    text.forEach((line, i) => {
      if (/^\s*(\/\/|\*|\/\*)/.test(line)) return;
      const hits = new Set([...line.matchAll(PROP)].map((m) => m[2]));
      const e = ENTRY.exec(line); if (e) hits.add(e[2]);
      for (const m of line.matchAll(LITJSX)) hits.add(m[1].trim());
      for (const h of hits) if (isContainerLabel(h)) { found[rel] = (found[rel] || 0) + 1; lines.push(rel + ':' + (i + 1) + ' "' + h + '"'); }
    });
  }
  return { found, lines };
};

describe('a lit key never names the container: the count of container-verb labels only falls', () => {
  const now = census();
  if (process.env.LITKEY_WRITE) {
    const base = fs.existsSync(BASELINE) ? JSON.parse(fs.readFileSync(BASELINE, 'utf8')) : null;
    const raised = base && Object.keys(base).length ? Object.entries(now.found).filter(([f, n]) => n > (base[f] || 0)) : [];
    if (raised.length) throw new Error('refusing to raise: ' + raised.map(([f, n]) => f + ' ' + (base[f] || 0) + ' -> ' + n).join(', '));
    fs.writeFileSync(BASELINE, JSON.stringify(Object.fromEntries(Object.entries(now.found).sort()), null, 1) + '\n');
  }
  const base = JSON.parse(fs.readFileSync(BASELINE, 'utf8'));
  it('(premise) the census finds container labels to count', () => { expect(Object.values(base).reduce((a, b) => a + b, 0)).toBeGreaterThan(10); });
  it('no file writes more container-verb labels than today, and no new file starts', () => {
    const over = Object.entries(now.found).filter(([f, n]) => n > (base[f] || 0)).map(([f, n]) => f + ' ' + (base[f] || 0) + ' -> ' + n);
    expect(over, 'route the key through partPath (the part\'s own act), not a hand-written label').toEqual([]);
  });
  it('the baseline is not stale: it never lists more than the census finds', () => {
    const stale = Object.entries(base).filter(([f, n]) => n > (now.found[f] || 0)).map(([f, n]) => f + ' ' + n + ' -> ' + (now.found[f] || 0));
    expect(stale, 'lower the baseline: LITKEY_WRITE=1 npx vitest run test/theLitKeyNeverNamesTheContainer.test.mjs').toEqual([]);
  });
});

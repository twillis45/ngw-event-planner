// THE LIT KEY NAMES THE NEXT WORK: ZERO OUTSIDE THE LIST (owner 12/16/2026: "one answer, one source; a ratchet that accepts 111 hand-written labels is not OK").
// A label literal that opens a place instead of naming the work ("Open the food plan", "Continue", "Next", "Go", "View", "Start") fails here unless
// test/litKeyExceptions.json names it (an exception with its reason) or its file (notKeys: read only by mini buttons, links, headings, aria-labels).
// A key's words come from the part's own act (lib/partPath partPath, partPathFor litKeyFor), the cue's own label (phaseProgress cueActionLabel) or
// the step's own words (workWords), never a literal per page. docs/audits/2026-12-16_LIT_KEY_ZERO.md holds the classification of every literal.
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

const X = JSON.parse(fs.readFileSync(path.join(HERE, 'litKeyExceptions.json'), 'utf8'));
const read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');

describe('a lit key never names the container: zero outside the exception list', () => {
  const now = census();
  it('(premise) the census still finds the container labels it classifies', () => { expect(now.lines.length).toBeGreaterThan(50); });
  it('every container-verb label is a named exception or sits in a file classed not-a-key', () => {
    const loose = now.lines.filter((l) => {
      const m = /^(\S+?):(\d+) "(.*)"$/.exec(l);
      return !(X.notKeys[m[1]] || X.exceptions.some((e) => e.file === m[1] && e.literal === m[3]));
    });
    expect(loose, 'a container label reaching a key: derive it from the part\'s act (partPath), the cue (cueActionLabel) or the step (workWords); or classify it with its reason in test/litKeyExceptions.json').toEqual([]);
  });
  it('every exception and every not-key file still exists in the census (nothing stale)', () => {
    const lit = new Set(now.lines.map((l) => /^(\S+?):\d+ "(.*)"$/.exec(l).slice(1, 3).join('|')));
    const files = new Set(now.lines.map((l) => l.split(':')[0]));
    expect(X.exceptions.filter((e) => !lit.has(e.file + '|' + e.literal)).map((e) => e.file + ' ' + e.literal)).toEqual([]);
    expect(Object.keys(X.notKeys).filter((f) => !files.has(f))).toEqual([]);
  });
  it('each exception names its reason', () => { for (const e of X.exceptions) expect(e.reason.length, e.file).toBeGreaterThan(30); });
  it('the lit sinks read the one function: no literal can reach them', () => {
    expect(read('hostv2/src/HostShellV2.jsx')).toMatch(/heroWorkKey\(a, ctaLabelFor\(a\.cta, a\.route, event\)\)/);     // the hero's key
    expect(read('hostv2/src/HostShellV2.jsx')).toMatch(/litLabel=\{litKeyFor\(pp\)\}/);                                    // Your plan's plate key
    expect(read('src/lib/partPath.js')).toMatch(/const own = engine && \(!engine\.label \|\| isContainerLabel\(engine\.label\)\)/); // a part page's key
    expect(read('src/lib/phaseProgress.js')).toMatch(/export const cueActionLabel = \(cue\) => workWords\(/);                   // a cue's key
  });
});

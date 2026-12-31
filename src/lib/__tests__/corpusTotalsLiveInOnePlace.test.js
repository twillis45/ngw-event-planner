// ─── ONE SOURCE FOR THE CORPUS TOTALS (owner rule 12/23/2026: "Systematic single source tokenized") ───
//
// Four suites once each carried the playbook corpus totals as bare numbers
// (decisions, block uses, cost targets, vendors, impacts...). One added
// decision meant editing the same fact in four files, and a missed edit was a
// red suite nobody could explain. The totals now live ONCE, with provenance, in
// lib/__fixtures__/corpusCensus.js; a suite that needs one imports it.
//
// This is a RATCHET in the style of textGateRatchet. It reads every test file
// that touches the playbook corpus (ALL_PLAYBOOKS) or the census, anywhere under
// src/, hostv2/test and hostv2/e2e, tokenizes it with @babel/parser, and fails
// on a numeric token in code equal to a watched value. Comments, string text,
// template text and regex bodies are skipped (the census says why a number
// moved; a title reads it).
//
// WHAT IS WATCHED WHERE, said plainly:
//  - The four census suites, and any suite importing the census, are watched for
//    every census value of 10 or more AND every retired total.
//  - Every OTHER corpus suite is watched only for values of 100 or more (the
//    current ones: decisions, block uses, cost targets and so on). Values under
//    100 (28, 29, 32, 43, 65, 77, 79) are NOT caught there: they collide with
//    unrelated numbers. Retired totals are NOT watched there either: they are
//    prices and counts of other things (foodDefaultsToTheGroceryStore).
//  - Values under 10 are never watched.
// A different fact that shares a number in a watched suite goes in EXCEPTIONS
// with the reason, so only new restatements fail.
//
// FORMS NOT CAUGHT: a string `'299'`, a bigint `299n`, a division such as
// `598 / 2`, a parenthesized term `(500) + 8`, and mixed precedence such as
// `4 + 2 * 3` (sums fold left to right, no precedence), plus any total built
// from identifiers or computed keys.
import fs from 'fs';
import path from 'path';
import { parse } from '@babel/parser';
import { CENSUS, CENSUS_VALUES, CENSUS_ADDITIONS, RETIRED } from '../__fixtures__/corpusCensus';
import { ALL_PLAYBOOKS } from '../playbooks';

const ROOT = path.join(__dirname, '..', '..', '..');
const SCAN_DIRS = ['src', 'hostv2/test', 'hostv2/e2e'];
const TEST_FILE = /\.(test|spec)\.(js|jsx|mjs|cjs|ts|tsx)$/;
const SKIP_DIRS = new Set(['node_modules', 'build', 'dist', '.git']);
// The four suites this census was made for read every watched value, small ones included.
const FOUR = ['howMuchOpensUp', 'researchCanAddACostFactor', 'whatElseThisChanges', 'oneVocabularyForWhatBlocks'];
// Under this a match elsewhere is a coincidence (a count of 2, a 28px). Suites that import the
// census, and the four, are watched in full.
const BIG = 100;

// repo-relative file -> [[literal, reason]]. Empty on purpose: nothing restates a total today.
const EXCEPTIONS = {
  'src/lib/__tests__/foodDefaultsToTheGroceryStore.test.js': [[260, 'A price band in dollars.']],
  'src/lib/__tests__/taskLeadVocabulary.test.js': [[182, 'Days before the event.']],
  'src/lib/playbooks/__tests__/blocksIsNotAScore.test.js': [[260, 'A floor on rows read, not the zero bucket.']],
};

// ── numeric tokens in CODE, from the real JavaScript tokenizer ──
// @babel/parser is already in node_modules (react-scripts' own toolchain, the one that
// compiles these tests); a hand-rolled scanner was checked first and was blind after
// `${...}` and around regex literals, which is why this reads real tokens instead.
// Comments, strings, template text and regex bodies are never `num` tokens.
export const numericTokens = (src, file = 'x.js') => {
  const ts = /\.tsx?$/.test(file);
  const { tokens } = parse(src, { sourceType: 'module', tokens: true, plugins: ts ? ['jsx', 'typescript'] : ['jsx'], errorRecovery: false });
  const lineOf = (pos) => src.slice(0, pos).split('\n').length;
  const nums = tokens.filter((t) => t.type.label === 'num').map((t) => ({ n: Number(t.value), start: t.start, end: t.end, line: lineOf(t.start) }));
  const out = [...nums];
  // fold literal-only chains: a + b, a - b, a * b, left to right (no precedence: an honest limit)
  const byEnd = new Map(tokens.map((t, i) => [t.start, i]));
  for (const first of nums) {
    let acc = first.n; let idx = byEnd.get(first.start);
    while (tokens[idx + 1] && /^(\+\/-|\*)$/.test(tokens[idx + 1].type.label) && tokens[idx + 2] && tokens[idx + 2].type.label === 'num') {
      const op = tokens[idx + 1].value; const rhs = Number(tokens[idx + 2].value);
      acc = op === '+' ? acc + rhs : op === '-' ? acc - rhs : acc * rhs;
      idx += 2;
      out.push({ n: acc, line: first.line });
    }
  }
  return out;
};

const walk = (dir, acc = []) => {
  if (!fs.existsSync(dir)) return acc;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP_DIRS.has(e.name)) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, acc); else if (TEST_FILE.test(e.name)) acc.push(p);
  }
  return acc;
};

const files = SCAN_DIRS.flatMap((d) => walk(path.join(ROOT, d)))
  .filter((p) => p !== __filename)
  .map((p) => [path.relative(ROOT, p), fs.readFileSync(p, 'utf8')])
  .filter(([, src]) => /ALL_PLAYBOOKS|corpusCensus/.test(src));

const restated = (rel, src) => {
  const full = /corpusCensus/.test(src) || FOUR.some((f) => rel.endsWith(`${f}.test.js`));
  const hits = [];
  for (const t of numericTokens(src, rel)) {
    if (!CENSUS_VALUES.includes(t.n) && !(full && RETIRED.includes(t.n))) continue;
    if (!full && t.n < BIG) continue;
    if ((EXCEPTIONS[rel] || []).some(([lit]) => lit === t.n)) continue;
    hits.push(`${rel}:${t.line} states ${t.n}. Import it from lib/__fixtures__/corpusCensus.js (or, if it is a different fact, add it to EXCEPTIONS with the reason).`);
  }
  return hits;
};

describe('corpus totals live in one place', () => {
  test('the scan reaches the corpus suites in every folder', () => {
    const rels = files.map(([r]) => r);
    for (const must of [...FOUR.map((f) => `src/lib/__tests__/${f}.test.js`)]) expect(rels).toContain(must);
    expect(rels.some((r) => r.startsWith('src/lib/playbooks/__tests__/'))).toBe(true);
    expect(rels.some((r) => r.startsWith('src/lib/knowledge/'))).toBe(true);
    expect(rels.some((r) => r.startsWith('hostv2/test/'))).toBe(true);
  });

  test('no corpus suite restates a census value as a number in code', () => {
    expect(files.flatMap(([rel, src]) => restated(rel, src))).toEqual([]);
  });

  test('the checker catches every form (a scratch suite restating the totals)', () => {
    const [n1, n2] = [CENSUS.decisions.value, CENSUS.blockUses.value];
    const forms = [
      `expect(x).toBe(${n1});`, `expect(x).toHaveLength(${n1});`, `expect(x).toStrictEqual(${n2});`,
      `expect(uses === ${n2}).toBe(true);`, `const T = ${n2};`, `const T = ${n2 - 8} + 8;`, `f([1, ${n1}]);`,
      `expect(\`\${x}\`).toBe(\`\${${n1}}\`);`, `expect(d).toEqual({ 0: ${n1} });`, `expect(x).toBe(${n1}.0);`,
    ];
    for (const form of forms) expect(restated('scratch.test.js', `import { ALL_PLAYBOOKS } from 'x';\n${form}\n`)).not.toEqual([]);
    // and does not fire on text a human reads
    expect(restated('scratch.test.js', `// ${n1} decisions\ntest('${n1} decisions', () => {});\nconst id = 'a${n1}';`)).toEqual([]);
  });

  test('every scanned file parses, so none is read as text', () => {
    const bad = [];
    for (const [rel, src] of files) { try { numericTokens(src, rel); } catch (e) { bad.push(`${rel}: ${e.message}`); } }
    expect(bad).toEqual([]);
  });

  // The scanner must not be blind ANYWHERE in ANY file: append every census value as code to
  // the END of every scanned file (where a lost template close or a regex quote blinds a
  // hand-rolled scanner) and to the START, and require each to be found on its own line.
  test('every census value is seen at the end and the start of every scanned file', () => {
    const blind = [];
    const tail = CENSUS_VALUES.map((v) => `;[${v}];`).join('\n');
    for (const [rel, src] of files) {
      for (const [where, text] of [['end', `${src}\n${tail}\n`], ['start', `${tail}\n${src}`]]) {
        const seen = new Set(numericTokens(text, rel).map((t) => t.n));
        const missing = CENSUS_VALUES.filter((v) => !seen.has(v));
        if (missing.length) blind.push(`${rel} (${where}): blind to ${missing.join(', ')}`);
      }
    }
    expect(blind).toEqual([]);
  });

  test('every exception still points at a number that exists', () => {
    for (const [rel, list] of Object.entries(EXCEPTIONS)) {
      const f = files.find(([r]) => r === rel);
      expect(f).toBeTruthy();
      for (const [lit] of list) expect(numericTokens(f[1], f[0]).some((t) => t.n === lit)).toBe(true);
    }
  });

  test('the census has provenance for every pinned value: a date and a commit id', () => {
    for (const [k, c] of Object.entries(CENSUS)) {
      expect(typeof c.value).toBe('number');
      expect(c.setOn).toMatch(/^\d{1,2}\/\d{1,2}\/20\d\d$/);
      expect(`${k}: ${c.why}`).toMatch(/\b[0-9a-f]{9}\b/);
    }
  });

  // Relationships the corpus must keep whatever its size: these need no pinned total.
  test('no playbook repeats a decision id, and blocks are a list when present', () => {
    const bad = [];
    for (const pb of ALL_PLAYBOOKS) {
      const seen = new Set();
      for (const d of (pb.decisions || [])) {
        if (seen.has(d.id)) bad.push(`${pb.type}: duplicate decision id ${d.id}`);
        seen.add(d.id);
        if (d.blocks !== undefined && !Array.isArray(d.blocks)) bad.push(`${pb.type}.${d.id}: blocks is not a list`);
      }
    }
    expect(bad).toEqual([]);
  });

  test('the decisions added since the last census are all present, by playbook and id', () => {
    for (const [type, id] of CENSUS_ADDITIONS) {
      const pb = ALL_PLAYBOOKS.find((p) => p.type === type);
      expect(`${type}.${pb && (pb.decisions || []).find((d) => d.id === id) ? id : 'MISSING'}`).toBe(`${type}.${id}`);
    }
  });
});

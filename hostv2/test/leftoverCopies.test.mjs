// ─── LEFTOVER COPIES, PROVED ON A FIXTURE REPO (owner 12/23/2026, rules 1, 2 and 6) ───
// scripts/leftoverCopies.mjs lists files that still hold code a diff REMOVED elsewhere. The fixture is a throwaway git repo:
// the base has the same seed in four files; the head moves it to one home and deletes it from one file, leaving the other two.
// The script must name exactly the two untouched copies, never the new home, and exit 1; with the copies gone it must exit 0.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { leftoverCopies, tokenize, windowsOf, WINDOW } from '../scripts/leftoverCopies.mjs';

const SCRIPT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'scripts', 'leftoverCopies.mjs');
// A seed longer than two windows, so a partial overlap cannot satisfy the test by accident.
const SEED = `export const thanksgiving = {
  name: 'Thanksgiving dinner',
  guests: [{ id: 'g1', name: 'Ada', diet: 'vegetarian' }, { id: 'g2', name: 'Bo', diet: 'none' }],
  calls: ['caterer', 'florist', 'rentals'],
};
`;
const withSeed = (extra) => `import { x } from './x.mjs';\n${SEED}export const ${extra} = 1;\n`;

let repo; let base; let head;
const sh = (...a) => { const r = spawnSync('git', ['-C', repo, ...a], { encoding: 'utf8' }); if (r.status !== 0) throw new Error(r.stderr); return r.stdout.trim(); };
const write = (f, s) => { fs.mkdirSync(path.dirname(path.join(repo, f)), { recursive: true }); fs.writeFileSync(path.join(repo, f), s); };
const commit = (m) => { sh('add', '-A'); sh('-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-q', '-m', m); return sh('rev-parse', 'HEAD'); };
const run = (b, h, ...extra) => spawnSync('node', [SCRIPT, b, h, `--repo=${repo}`, ...extra], { encoding: 'utf8' });

beforeAll(() => {
  repo = fs.mkdtempSync(path.join(os.tmpdir(), 'leftover-'));
  sh('init', '-q');
  write('e2e/a.spec.mjs', withSeed('a'));
  write('e2e/b.spec.mjs', withSeed('b'));
  write('test/c.test.mjs', withSeed('c'));
  // d holds the seed reformatted: other quotes, other whitespace. The same code, so it must match.
  write('test/d.test.mjs', `import {x} from "./x.mjs";\nexport const thanksgiving = { name: "Thanksgiving dinner", guests: [ {id:"g1",name:"Ada",diet:"vegetarian"}, {id:"g2",name:"Bo",diet:"none"} ],\n calls: ["caterer","florist","rentals"] };\n`);
  write('e2e/unrelated.spec.mjs', 'export const other = [1, 2, 3].map((n) => n * 2).filter(Boolean).join(",").toUpperCase().padStart(40, "0");\n');
  base = commit('base');
  // head: the seed gets one home, and a.spec.mjs reads it. b, c and d are not touched.
  write('e2e/seeds.mjs', `${SEED}`);
  write('e2e/a.spec.mjs', `import { thanksgiving } from './seeds.mjs';\nexport const a = thanksgiving.name;\n`);
  head = commit('one home for the seed');
});
afterAll(() => { fs.rmSync(repo, { recursive: true, force: true }); });

describe('leftoverCopies: files that still hold code the diff removed elsewhere', () => {
  it('(premise) the seed is longer than two windows, so a partial overlap cannot pass', () => {
    expect(windowsOf(tokenize(SEED).toks).length).toBeGreaterThan(WINDOW);
  });
  it('names exactly the untouched copies, never the new home, the file that moved the code, or an unrelated file', () => {
    const files = leftoverCopies(repo, base, head).map((h) => h.file).sort();
    expect(files).toEqual(['e2e/b.spec.mjs', 'test/c.test.mjs', 'test/d.test.mjs']);
  });
  it('a reformatted copy (other quotes, other whitespace) is still found', () => {
    expect(leftoverCopies(repo, base, head).map((h) => h.file)).toContain('test/d.test.mjs');
  });
  it('exits 1 and prints one line per file when leftovers exist, text only', () => {
    const r = run(base, head);
    expect(r.status).toBe(1);
    expect(r.stdout).toMatch(/e2e\/b\.spec\.mjs:\d+/);
    expect(r.stdout).toMatch(/^leftover copies: 3 file\(s\)/m);
    expect(() => JSON.parse(r.stdout)).toThrow();
  });
  it('exits 0 once every other copy reads the one home', () => {
    for (const f of ['e2e/b.spec.mjs', 'test/c.test.mjs', 'test/d.test.mjs']) write(f, `import { thanksgiving } from '../e2e/seeds.mjs';\nexport const v = thanksgiving.name;\n`);
    const fixed = commit('every copy reads the home');
    const r = run(base, fixed);
    expect(r.status).toBe(0);
    expect(r.stdout).toMatch(/^leftover copies: 0 file\(s\)/m);
  });
  it('exits 2, not 0, when it cannot measure (an unknown revision)', () => {
    const r = run('nosuchrevision', head);
    expect(r.status).toBe(2);
    expect(r.stderr).toMatch(/could not measure/);
  });
  it('a window longer than the seed finds nothing (the window is what makes it a copy)', () => {
    const r = run(base, head, '--window=400');
    expect(r.status).toBe(0);
  });
});

describe('leftoverCopies: code moved into TWO homes is reported for both, and the summary states what it cannot see', () => {
  let r2; let b2; let h2;
  const g = (...a) => { const r = spawnSync('git', ['-C', r2, ...a], { encoding: 'utf8' }); if (r.status !== 0) throw new Error(r.stderr); return r.stdout.trim(); };
  const w = (f, t) => { fs.mkdirSync(path.dirname(path.join(r2, f)), { recursive: true }); fs.writeFileSync(path.join(r2, f), t); };
  const c = (m) => { g('add', '-A'); g('-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-q', '-m', m); return g('rev-parse', 'HEAD'); };
  beforeAll(() => {
    r2 = fs.mkdtempSync(path.join(os.tmpdir(), 'leftover2-'));
    g('init', '-q');
    w('e2e/a.spec.mjs', withSeed('a'));
    b2 = c('base');
    w('e2e/a.spec.mjs', `import { thanksgiving } from './home1.mjs';\nexport const a = thanksgiving.name;\n`);
    w('e2e/home1.mjs', SEED);
    w('e2e/home2.mjs', SEED);
    h2 = c('the seed moved into two homes');
  });
  afterAll(() => { fs.rmSync(r2, { recursive: true, force: true }); });
  it('both new homes are listed: a second home is a copy, so neither is excused as "the" new home', () => {
    expect(leftoverCopies(r2, b2, h2).map((h) => h.file).sort()).toEqual(['e2e/home1.mjs', 'e2e/home2.mjs']);
  });
  it('the summary says copies the diff itself adds are only found when added twice, and that backtick strings are not matched', () => {
    const r = spawnSync('node', [SCRIPT, b2, h2, `--repo=${r2}`], { encoding: 'utf8' });
    expect(r.status).toBe(1);
    expect(r.stdout).toMatch(/^limits: /m);
    expect(r.stdout).toMatch(/one new home is not reported/);
    expect(r.stdout).toMatch(/backticks/);
  });
});

// docs/audits/INDEX.md: the merge rule (.gitattributes, merge=union) and the
// check (scripts/audits-index-check.mjs, `npm run audits:index`). No browser.
// The merge tests run real git in a throwaway repo; the red-proof test removes
// the .gitattributes line and expects the conflict to come back.
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { checkAuditsIndex } from '../../scripts/audits-index-check.mjs';

const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const ATTR = fs.readFileSync(path.join(REPO, '.gitattributes'), 'utf8');

const git = (cwd, ...a) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', '-c', 'commit.gpgsign=false', ...a],
  { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
const gitTry = (cwd, ...a) => { try { return { ok: true, out: git(cwd, ...a) }; } catch (e) { return { ok: false, out: String(e.stdout) + String(e.stderr) }; } };
const row = (d, f, h = 'h') => `| ${d} | [${f}](${f}) | ${h} |`;
const HEAD = '# Audit Index\n\n| Date | Doc | Headline |\n|---|---|---|\n';

let tmp;
beforeEach(() => { tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'audits-index-')); });
afterEach(() => { fs.rmSync(tmp, { recursive: true, force: true }); });

function makeRepo({ withAttr }) {
  git(tmp, 'init', '-q', '-b', 'main');
  fs.mkdirSync(path.join(tmp, 'docs', 'audits'), { recursive: true });
  fs.writeFileSync(path.join(tmp, 'docs/audits/INDEX.md'), HEAD + row('2026-12-01', 'a.md') + '\n');
  if (withAttr) fs.writeFileSync(path.join(tmp, '.gitattributes'), ATTR); else fs.writeFileSync(path.join(tmp, 'README'), 'x');
  git(tmp, 'add', '-A'); git(tmp, 'commit', '-q', '-m', 'base');
}
function appendOn(branch, line) {
  git(tmp, 'checkout', '-q', '-B', branch, 'main');
  fs.appendFileSync(path.join(tmp, 'docs/audits/INDEX.md'), line + '\n');
  git(tmp, 'commit', '-q', '-am', branch);
}
const body = () => fs.readFileSync(path.join(tmp, 'docs/audits/INDEX.md'), 'utf8');

describe('merge=union on docs/audits/INDEX.md', () => {
  it('the repo .gitattributes carries the rule', () => {
    expect(ATTR).toMatch(/^docs\/audits\/INDEX\.md merge=union$/m);
  });
  it('two branches each appending a different row merge with no conflict and keep both rows', () => {
    makeRepo({ withAttr: true });
    appendOn('one', row('2026-12-02', 'b.md')); appendOn('two', row('2026-12-03', 'c.md'));
    git(tmp, 'checkout', '-q', 'one');
    const r = gitTry(tmp, 'merge', '--no-edit', 'two');
    expect(r.ok, r.out).toBe(true);
    expect(body()).toContain('b.md'); expect(body()).toContain('c.md'); expect(body()).not.toContain('<<<<<<<');
  });
  it('RED-PROOF: without the .gitattributes line the same merge conflicts', () => {
    makeRepo({ withAttr: false });
    appendOn('one', row('2026-12-02', 'b.md')); appendOn('two', row('2026-12-03', 'c.md'));
    git(tmp, 'checkout', '-q', 'one');
    const r = gitTry(tmp, 'merge', '--no-edit', 'two');
    expect(r.ok).toBe(false);
    expect(body()).toContain('<<<<<<<');
  });
  it('the SAME file added twice with different text merges clean but the check catches the duplicate', () => {
    makeRepo({ withAttr: true });
    for (const f of ['a.md', 'b.md']) fs.writeFileSync(path.join(tmp, 'docs/audits', f), 'x');
    appendOn('one', row('2026-12-02', 'b.md', 'one says this')); appendOn('two', row('2026-12-02', 'b.md', 'two says that'));
    git(tmp, 'checkout', '-q', 'one');
    expect(gitTry(tmp, 'merge', '--no-edit', 'two').ok).toBe(true);
    const { errors } = checkAuditsIndex({ dir: path.join(tmp, 'docs/audits'), grandfathered: [] });
    expect(errors.some((e) => /duplicate row: b\.md/.test(e))).toBe(true);
  });
  it('the SAME row added byte-for-byte on both sides merges to ONE copy (git folds identical hunks)', () => {
    makeRepo({ withAttr: true });
    for (const f of ['a.md', 'b.md']) fs.writeFileSync(path.join(tmp, 'docs/audits', f), 'x');
    appendOn('one', row('2026-12-02', 'b.md')); appendOn('two', row('2026-12-02', 'b.md'));
    git(tmp, 'checkout', '-q', 'one');
    expect(gitTry(tmp, 'merge', '--no-edit', 'two').ok).toBe(true);
    expect(body().split('b.md').length - 1).toBe(2); // one row = the text and the link target
    expect(checkAuditsIndex({ dir: path.join(tmp, 'docs/audits'), grandfathered: [] }).errors).toEqual([]);
  });
});

describe('the audits:index check', () => {
  const mk = (index, files) => {
    const d = path.join(tmp, 'docs/audits'); fs.rmSync(d, { recursive: true, force: true }); fs.mkdirSync(d, { recursive: true });
    fs.writeFileSync(path.join(d, 'INDEX.md'), index);
    for (const f of files) fs.writeFileSync(path.join(d, f), 'x');
    return d;
  };
  const run = (index, files, grandfathered = []) => checkAuditsIndex({ dir: mk(index, files), grandfathered });

  it('passes a clean index', () => {
    expect(run(HEAD + row('2026-12-02', 'b.md') + '\n' + row('2026-12-01', 'a.md') + '\n', ['a.md', 'b.md'])).toEqual({ errors: [], warnings: [] });
  });
  it('fails on a file linked twice', () => {
    const { errors } = run(HEAD + row('2026-12-02', 'a.md') + '\n' + row('2026-12-01', 'a.md') + '\n', ['a.md']);
    expect(errors).toEqual([expect.stringContaining('duplicate row: a.md')]);
  });
  it('fails on a row whose file does not exist', () => {
    const { errors } = run(HEAD + row('2026-12-02', 'gone.md') + '\n', []);
    expect(errors).toEqual([expect.stringContaining('gone.md, which does not exist')]);
  });
  it('fails on a file with no row, but not a grandfathered one', () => {
    expect(run(HEAD + row('2026-12-02', 'a.md') + '\n', ['a.md', 'new.md']).errors).toEqual([expect.stringContaining('file without a row: new.md')]);
    expect(run(HEAD + row('2026-12-02', 'a.md') + '\n', ['a.md', 'old.md'], ['old.md']).errors).toEqual([]);
  });
  it('fails on a stale grandfather entry (it has a row now, or the file is gone)', () => {
    expect(run(HEAD + row('2026-12-02', 'a.md') + '\n', ['a.md'], ['a.md']).errors).toEqual([expect.stringContaining('stale grandfather entry: a.md')]);
    expect(run(HEAD + row('2026-12-02', 'a.md') + '\n', ['a.md'], ['zz.md']).errors).toEqual([expect.stringContaining('zz.md no longer exists')]);
  });
  it('only WARNS on a row out of its table order', () => {
    const idx = HEAD + row('2026-12-03', 'a.md') + '\n' + row('2026-12-02', 'b.md') + '\n' + row('2026-12-04', 'c.md') + '\n' + row('2026-12-01', 'd.md') + '\n';
    const r = run(idx, ['a.md', 'b.md', 'c.md', 'd.md']);
    expect(r.errors).toEqual([]); expect(r.warnings.length).toBe(1);
  });
  it('the real index in this tree passes', () => {
    expect(checkAuditsIndex().errors).toEqual([]);
  });
});

// ─── PREFLIGHT READS ONLY WHAT A DIFF ADDS (SOP 11, stage S4) ───
// scripts/preflight.mjs runs on a throwaway git repo: a base commit holding old faults, then one change per rule.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const SCRIPT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../scripts/preflight.mjs');
const made = [];
afterAll(() => made.forEach((d) => fs.rmSync(d, { recursive: true, force: true })));

const BASE = {
  'hostv2/playwright.config.mjs': 'export default { timeout: 30_000, retries: 1 };\n',
  'hostv2/src/styles.css': ':root{ --a:4px; }\n.old{ z-index:40; width:9rem; color:#123456; }\n',
  'hostv2/src/theme.js': 'export const t = {};\n',
  'hostv2/src/A.jsx': 'export const A = () => <b style={{ zIndex: 7 }} />;\n',
  'hostv2/e2e/a.spec.mjs': "test.skip(true);\ntest('a', async () => { test.setTimeout(90_000); });\n",
  'hostv2/e2e/b.spec.mjs': 'await x.waitFor({ timeout: 60_000 });\n',
  'hostv2/test/knownRed.json': '{"entries":[{"id":"one","expires":"2027-01-15"},{"id":"two","expires":"2027-01-15"}]}\n',
  'hostv2/test/knownRedBaseline.json': '{"entries":2}\n',
  'hostv2/src/whatsNew.json': '[]\n',
  'hostv2/src/NeuInviteStep.jsx': 'export const S = 1;\nexport const T = 2;\n',
  'src/App.js': 'export const App = 1;\n',
};

const repo = (change, extra = {}) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'preflight-'));
  made.push(dir);
  const git = (...a) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...a], { cwd: dir, encoding: 'utf8' });
  const write = (files) => Object.entries(files).forEach(([f, s]) => { fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true }); fs.writeFileSync(path.join(dir, f), s); });
  git('init', '-q'); write({ ...BASE, ...extra }); git('add', '-A'); git('commit', '-qm', 'base');
  const base = git('rev-parse', 'HEAD').trim();
  git('commit', '-qm', 'work', '--allow-empty');
  write(change);
  return { dir, base, git };
};
const run = ({ dir, base }, ...extra) => {
  const r = spawnSync(process.execPath, [SCRIPT, '--base', base, ...extra], { cwd: dir, encoding: 'utf8' });
  const found = r.stdout.split('\n').filter((l) => l.startsWith('FAIL ')).map((l) => l.split(' ').slice(1, 3).join(' '));
  return { status: r.status, out: r.stdout + r.stderr, found: found.sort() };
};
const add = (file, text) => ({ [file]: BASE[file] + text });

describe('preflight: each mechanical rule, on added lines only', () => {
  it('a change that adds nothing wrong passes, and the old faults are not reported', () => {
    const r = run(repo(add('hostv2/src/styles.css', '.new{ z-index:0; border:1px solid var(--c); width:var(--a); }\n:root{ --b:12px; }\n')));
    expect(r.found, r.out).toEqual([]);
    expect(r.status).toBe(0);
  });
  it('CSS: z-index, rem, px, color, and a custom property outside :root', () => {
    const r = run(repo(add('hostv2/src/styles.css', '.n{ z-index:56; }\n.p{ --room:7rem; }\n.q{\n  margin: 0\n    3px; }\n.c{ color:rgb(1,2,3); background:#fff; }\n')));
    expect(r.found, r.out).toEqual(['literal hostv2/src/styles.css:3', 'literal hostv2/src/styles.css:4', 'literal hostv2/src/styles.css:7', 'literal hostv2/src/styles.css:8']);
    expect(r.status).toBe(1);
  });
  it('JSX: inline numbers and strings, and CSS inside a template; token files and copy are left alone', () => {
    const r = run(repo({
      ...add('hostv2/src/A.jsx', "export const B = () => <b style={{ width: 12, opacity: 0.5, margin: 0 }} />;\nexport const c = { zIndex: 9 };\nexport const d = `.x{ z-index: 5 }`;\nexport const e = '#abcdef';\nexport const f = 'born in the 1990s';\n// 12px #fff\n"),
      ...add('hostv2/src/theme.js', "export const u = '#fff';\n"),
    }));
    expect(r.found, r.out).toEqual(['literal hostv2/src/A.jsx:2', 'literal hostv2/src/A.jsx:3', 'literal hostv2/src/A.jsx:4', 'literal hostv2/src/A.jsx:5']);
  });
  it('a new skip, only or fixme, in code and not in a string or a comment', () => {
    const r = run(repo(add('hostv2/e2e/a.spec.mjs', "test.only('b', () => {});\ntest.describe.fixme('c', () => {});\nconst s = 'test.skip(';\n// it.skip\nit.skip('d', () => {});\n")));
    expect(r.found, r.out).toEqual(['skip hostv2/e2e/a.spec.mjs:3', 'skip hostv2/e2e/a.spec.mjs:4', 'skip hostv2/e2e/a.spec.mjs:7']);
  });
  it('a new xit, fit or xdescribe', () => {
    const r = run(repo(add('hostv2/e2e/a.spec.mjs', "xit('b', () => {});\nfit('c', () => {});\nxdescribe('d', () => {});\n")));
    expect(r.found, r.out).toEqual(['skip hostv2/e2e/a.spec.mjs:3', 'skip hostv2/e2e/a.spec.mjs:4', 'skip hostv2/e2e/a.spec.mjs:5']);
  });
  it('a new test.slow()', () => {
    const r = run(repo(add('hostv2/e2e/b.spec.mjs', 'test.slow();\n')));
    expect(r.found, r.out).toEqual(['timeout hostv2/e2e/b.spec.mjs:2']);
  });
  it('a longer timeout or more retries; one no longer than the file already had passes', () => {
    const r = run(repo({
      ...add('hostv2/e2e/a.spec.mjs', "test.setTimeout(90_000);\ntest.setTimeout(120_000);\ntest.describe.configure({ retries: 2 });\n"),
      'hostv2/e2e/new.spec.mjs': 'const T = 45_000;\ntest.setTimeout(T);\nawait x.waitFor({ timeout: 5000 });\n',
      'hostv2/playwright.config.mjs': 'export default { timeout: 30_000, retries: 3 };\n',
    }));
    expect(r.found, r.out).toEqual(['timeout hostv2/e2e/a.spec.mjs:4', 'timeout hostv2/e2e/a.spec.mjs:5', 'timeout hostv2/e2e/new.spec.mjs:2', 'timeout hostv2/playwright.config.mjs:1']);
  });
  it('a locator timeout in the file does not set the limit for a whole test', () => {
    const r = run(repo(add('hostv2/e2e/b.spec.mjs', 'test.setTimeout(45_000);\n')));
    expect(r.found, r.out).toEqual(['timeout hostv2/e2e/b.spec.mjs:2']);
  });
  it('a known literal on a rewritten line still fails, and says the base had it', () => {
    const r = run(repo({ 'hostv2/src/styles.css': BASE['hostv2/src/styles.css'].replace('z-index:40;', 'z-index:40; display:block;') }));
    expect(r.found, r.out).toEqual(['literal hostv2/src/styles.css:2']);
    expect(r.out).toContain('z-index 40 (in the base too)');
    expect(run(repo(add('hostv2/src/styles.css', '.n{ z-index:40; }\n'))).out).not.toContain('in the base too');
  });
  it('a known-red list grows: a swapped id, a higher count, a later expiry', () => {
    const r = run(repo({
      'hostv2/e2e/b.spec.mjs': 'await x.waitFor({ timeout: 60_000 });\n',
      'hostv2/test/knownRed.json': '{"entries":[{"id":"one","expires":"2027-02-15"},{"id":"three","expires":"2027-01-15"}]}\n',
      'hostv2/test/knownRedBaseline.json': '{"entries":3}\n',
    }));
    expect(r.found, r.out).toEqual(['known-red hostv2/test/knownRed.json:1', 'known-red hostv2/test/knownRed.json:1', 'known-red hostv2/test/knownRedBaseline.json:1']);
  });
  it('a known-red list that only shrinks passes', () => {
    const r = run(repo({ 'hostv2/test/knownRed.json': '{"entries":[{"id":"two","expires":"2027-01-15"}]}\n', 'hostv2/test/knownRedBaseline.json': '{"entries":1}\n' }));
    expect(r.status, r.out).toBe(0);
  });
  it('a list in hostv2/e2e grows: a higher count and a new entry', () => {
    const file = 'hostv2/e2e/inkBaseline.json';
    const r = run(repo({ [file]: '{"dark":[{"name":"a"},{"name":"b"}],"light":{},"count":2}\n' }, { [file]: '{"dark":[{"name":"a"}],"count":1}\n' }));
    expect(r.found, r.out).toEqual([`known-red ${file}:1`, `known-red ${file}:1`]);
  });
  it('a list or a pinned limit written in a test grows; one that shrinks passes', () => {
    const file = 'hostv2/e2e/c.spec.mjs';
    const base = { [file]: "const EXEMPT = { a: 'x' };\nconst KNOWN_OVER = { '768x1024': 32 };\nconst KNOWN_OPEN = [];\nconst CEILING = 4;\n" };
    const grown = run(repo({ [file]: "const EXEMPT = { a: 'x', b: 'y' };\nconst KNOWN_OVER = { '768x1024': 40 };\nconst KNOWN_OPEN = ['z'];\nconst CEILING = 5;\n" }, base));
    expect(grown.found, grown.out).toEqual([1, 2, 3, 4].map((n) => `known-red ${file}:${n}`));
    const shrunk = run(repo({ [file]: "const EXEMPT = {};\nconst KNOWN_OVER = { '768x1024': 30 };\nconst KNOWN_OPEN = [];\nconst CEILING = 3;\n" }, base));
    expect(shrunk.status, shrunk.out).toBe(0);
  });
  it('any line added to cohesionSweepKnown.mjs', () => {
    const r = run(repo({ 'hostv2/e2e/cohesionSweepKnown.mjs': "// a comment alone passes\nexport const K = [\n  'one',\n];\n" }));
    expect(r.found, r.out).toEqual(['known-red hostv2/e2e/cohesionSweepKnown.mjs:2', 'known-red hostv2/e2e/cohesionSweepKnown.mjs:3', 'known-red hostv2/e2e/cohesionSweepKnown.mjs:4']);
  });
  it('frozen files: any edit, a deletion included', () => {
    const r = run(repo({ 'src/App.js': 'export const App = 2;\n', 'hostv2/src/NeuInviteStep.jsx': 'export const S = 1;\n', 'hostv2/src/whatsNew.json': '[1]\n' }));
    expect(r.found, r.out).toEqual(['frozen hostv2/src/NeuInviteStep.jsx:1', 'frozen hostv2/src/whatsNew.json:1', 'frozen src/App.js:1']);
  });
  it('an untracked new file is read', () => {
    const r = run(repo({ 'hostv2/src/n.css': '.n{ z-index:3 }\n' }));
    expect(r.found, r.out).toEqual(['literal hostv2/src/n.css:1']);
  });
});

// The owner's approvals are read from origin/neu-preview, never from the work being checked.
const APPROVALS = 'scripts/preflightApprovals.json';
const record = { rule: 'literal', file: 'hostv2/src/styles.css', line: 3, what: ['z-index 56'], date: '1/1/2027', words: 'keep that z-index' };
// The preview takes the records the way the coordinator lands them: a commit that is not part of the work.
const preview = (r, records) => {
  const env = { ...process.env, GIT_INDEX_FILE: path.join(r.dir, '.git/preview-index') };
  const git = (input, ...a) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...a], { cwd: r.dir, env, encoding: 'utf8', input }).trim();
  const blob = git(typeof records === 'string' ? records : JSON.stringify(records), 'hash-object', '-w', '--stdin');
  git('', 'read-tree', r.base);
  git('', 'update-index', '--add', '--cacheinfo', `100644,${blob},${APPROVALS}`);
  git('', 'update-ref', 'refs/remotes/origin/neu-preview', git('', 'commit-tree', git('', 'write-tree'), '-p', r.base, '-m', 'approval'));
};
const withAllow = (r, list) => { const f = path.join(r.dir, '.git', 'allow.json'); fs.writeFileSync(f, JSON.stringify(list)); return f; };
// The hash of what the work changed in a file, as preflight prints it when it refuses (what the coordinator records).
const changeOf = (r, entry) => /the change is ([0-9a-f]{64})/.exec(run(r, '--allow', withAllow(r, [entry])).out)?.[1];
const asEntry = ({ rule, file, line, what }) => ({ rule, file, line, what, reason: 'asked' });
const approved = (change, records = [record]) => {
  const r = repo(change);
  preview(r, records.map((p) => ({ change: changeOf(r, asEntry(p)), ...p })));
  return r;
};

describe('preflight: the allow list', () => {
  let fx;
  beforeAll(() => { fx = approved(add('hostv2/src/styles.css', '.n{ z-index:56; }\n'), [record, { ...record, line: 2 }]); });
  const allow = (list) => withAllow(fx, list);
  const entry = { rule: 'literal', file: 'hostv2/src/styles.css', line: 3, what: ['z-index 56'], reason: 'owner 1/1/2027' };
  it('an allowed finding passes and is printed with its reason', () => {
    const r = run(fx, '--allow', allow([entry]));
    expect(r.status, r.out).toBe(0);
    expect(r.out).toContain('ALLOWED literal hostv2/src/styles.css:3');
    expect(r.out).toContain('owner 1/1/2027');
  });
  it('an entry with no reason, or one that matches nothing, fails', () => {
    expect(run(fx, '--allow', allow([{ ...entry, reason: '' }])).status).toBe(2);
    const r = run(fx, '--allow', allow([entry, { ...entry, line: 2 }]));
    expect(r.status, r.out).toBe(1);
    expect(r.out).toContain('UNUSED');
  });
  it('an entry clears only the texts it names; anything else on the line fails', () => {
    const more = approved(add('hostv2/src/styles.css', '.n{ z-index:56; margin-left:37px; color:#f0f; }\n'));
    const f = path.join(more.dir, '.git', 'allow.json'); fs.writeFileSync(f, JSON.stringify([entry]));
    const r = run(more, '--allow', f);
    expect(r.status, r.out).toBe(1);
    expect(r.found, r.out).toEqual(['literal hostv2/src/styles.css:3']);
    expect(r.out).toMatch(/FAIL .*margin-left 37px/);
    expect(r.out).toMatch(/FAIL .*color in /);
    expect(r.out).not.toMatch(/FAIL .*z-index 56/);
    expect(r.out).toContain('ALLOWED literal hostv2/src/styles.css:3 z-index 56');
  });
  it('a second copy of an allowed text on the line fails', () => {
    const twice = approved(add('hostv2/src/styles.css', '.n{ z-index:56; } .m{ z-index:56; }\n'));
    const f = path.join(twice.dir, '.git', 'allow.json'); fs.writeFileSync(f, JSON.stringify([entry]));
    const r = run(twice, '--allow', f);
    expect(r.status, r.out).toBe(1);
    expect(r.out).toMatch(/FAIL .*z-index 56 x2/);
  });
  // One case each: every refusal runs the script in its own repo.
  const change = add('hostv2/src/styles.css', '.n{ z-index:56; }\n');
  const refused = (r, why, also = []) => {
    const out = run(r, '--allow', withAllow(r, [entry]));
    expect(out.status, why + '\n' + out.out).toBe(1);
    expect(out.out, why).toContain('REFUSED');
    expect(out.found, why).toEqual([...also, 'literal hostv2/src/styles.css:3'].sort());
    expect(out.out, why).not.toContain('ALLOWED');
  };
  it.each([
    ['an empty record', []],
    ['approved for another line', [{ ...record, line: 4 }]],
    ['approved for another file', [{ ...record, file: 'hostv2/src/other.css' }]],
    ['approved for another rule', [{ ...record, rule: 'skip' }]],
    ['approved for another text', [{ ...record, what: ['z-index 57'] }]],
    ['no owner words', [{ ...record, words: ' ' }]],
    ['no date', [{ ...record, date: undefined }]],
    ['no hash of the change', [{ ...record, change: undefined }]],
    ['the hash of another change', [{ ...record, change: 'a'.repeat(64) }]],
  ])('an entry the owner never approved is refused: %s', (why, records) => {
    refused(approved(change, records), why);
  });
  it('an entry with no preview and no record is refused', () => {
    refused(repo(change), 'no preview and no record');
  });
  // A builder writing the record into their own work does not approve it: committed or not, only the preview's copy counts.
  it('a record in the builder\'s own work approves nothing, committed or not', () => {
    const own = approved(change, []);
    fs.mkdirSync(path.join(own.dir, 'scripts'), { recursive: true });
    fs.writeFileSync(path.join(own.dir, APPROVALS), JSON.stringify([{ ...record, change: changeOf(own, entry) }]));
    refused(own, 'a record in the working tree', ['approvals scripts/preflightApprovals.json:1']);
    own.git('add', '-A'); own.git('commit', '-qm', 'my own approval');
    refused(own, 'a record in my own commit', ['approvals scripts/preflightApprovals.json:1']);
  });
  it('an approval fits one edit: a second, different edit to the same file, line and text is refused', () => {
    const news = 'hostv2/src/whatsNew.json';
    const frozen = { rule: 'frozen', file: news, line: 1, what: ['frozen file edited'] };
    const first = repo({ [news]: '["approved entry"]\n' });
    const signed = { ...frozen, change: changeOf(first, asEntry(frozen)), date: '1/2/2027', words: 'that entry only' };
    preview(first, [signed]);
    const ok = run(first, '--allow', withAllow(first, [asEntry(frozen)]));
    expect(ok.status, ok.out).toBe(0);
    for (const text of ['["another entry"]\n', '["approved entry","and one more"]\n']) {
      const next = repo({ [news]: text });
      preview(next, [signed]);
      const out = run(next, '--allow', withAllow(next, [asEntry(frozen)]));
      expect(out.status, out.out).toBe(1);
      expect(out.found, out.out).toEqual([`frozen ${news}:1`]);
      expect(out.out).toContain('REFUSED');
    }
  });
  it('the same for any finding: the text matches, what else the file changed does not', () => {
    const css = (text) => repo(add('hostv2/src/styles.css', text));
    const one = css('.n{ z-index:56; }\n');
    const lit = { ...record, change: changeOf(one, entry) };
    const two = css('.other{ z-index:56; }\n');
    preview(two, [lit]);
    expect(run(two, '--allow', withAllow(two, [entry])).status).toBe(1);
  });
  it('an edit to the approval record is flagged alone, and fails beside any other work; no allow entry clears it', () => {
    const alone = repo({ [APPROVALS]: JSON.stringify([record]) });
    const a = run(alone);
    expect(a.status, a.out).toBe(0);
    expect(a.out).toContain(`FLAG approvals ${APPROVALS}`);
    const mixed = repo({ [APPROVALS]: JSON.stringify([record]), ...add('hostv2/src/styles.css', '.new{ z-index:0; }\n') });
    const m = run(mixed);
    expect(m.status, m.out).toBe(1);
    expect(m.found, m.out).toEqual([`approvals ${APPROVALS}:1`]);
    const entryFor = { rule: 'approvals', file: APPROVALS, line: 1, what: ['approval record edited'], reason: 'asked' };
    preview(mixed, [{ ...entryFor, change: changeOf(mixed, entryFor), date: '1/2/2027', words: 'x' }]);
    expect(run(mixed, '--allow', withAllow(mixed, [entryFor])).status).toBe(1);
    const gone = repo(add('hostv2/src/styles.css', '.new{ z-index:0; }\n'), { [APPROVALS]: '[]' });
    fs.rmSync(path.join(gone.dir, APPROVALS));
    expect(run(gone).found).toEqual([`approvals ${APPROVALS}:1`]);
  });
  it('a record that cannot be read is an error, not a pass', () => {
    const bad = repo(add('hostv2/src/styles.css', '.n{ z-index:56; }\n'));
    preview(bad, '{');
    const f = path.join(bad.dir, '.git', 'allow.json'); fs.writeFileSync(f, JSON.stringify([entry]));
    expect(run(bad, '--allow', f).status).toBe(2);
  });
  it('a base that is HEAD, a sibling, or has nothing after it is an error, not a pass', () => {
    const r = repo(add('hostv2/src/styles.css', '.n{ z-index:56; }\n'));
    const head = r.git('rev-parse', 'HEAD').trim();
    expect(run({ dir: r.dir, base: head }).status).toBe(2);
    const sibling = r.git('commit-tree', 'HEAD^{tree}', '-p', r.base, '-m', 'sibling').trim();
    expect(run({ dir: r.dir, base: sibling }).status).toBe(2);
    expect(run(repo({})).status).toBe(2);
  });
  it('a missing or unknown base is an error, not a pass', () => {
    expect(spawnSync(process.execPath, [SCRIPT], { cwd: fx.dir }).status).toBe(2);
    expect(run({ dir: fx.dir, base: 'nope' }).status).toBe(2);
  });
});

// ─── THE GATE CALLS PREFLIGHT (item 16) ───
// preflight.mjs was in the repo and nothing ran it. scripts/knownRedGate.sh is the step run before every push, so it
// runs it, over what the branch adds to the preview.
describe('the gate script calls preflight', () => {
  const GATE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../scripts/knownRedGate.sh');
  // The real gate script in a throwaway repo. preflight and npx are stand-ins that record how they were called.
  const gate = ({ preflightExit = 0, previewRef = true, ahead = true, env = {} } = {}) => {
    const r = repo({}, {
      'scripts/preflight.mjs': "import fs from 'node:fs';\nfs.writeFileSync(process.env.SEEN, JSON.stringify(process.argv.slice(2)));\nprocess.exit(Number(process.env.EXIT));\n",
      'hostv2/scripts/knownRedGate.sh': fs.readFileSync(GATE, 'utf8'),
    });
    if (previewRef) r.git('update-ref', 'refs/remotes/origin/neu-preview', ahead ? r.base : 'HEAD');
    const bin = path.join(r.dir, '.git/bin');
    fs.mkdirSync(bin);
    fs.writeFileSync(path.join(bin, 'npx'), '#!/bin/sh\necho ran >> "$SEEN.vitest"\n', { mode: 0o755 });
    const seen = path.join(r.dir, '.git/seen');
    const run = spawnSync('sh', ['scripts/knownRedGate.sh'], { cwd: path.join(r.dir, 'hostv2'), encoding: 'utf8', env: { ...process.env, PATH: `${bin}:${process.env.PATH}`, SEEN: seen, EXIT: String(preflightExit), KNOWN_RED_OUT: path.join(r.dir, '.git/out'), PREFLIGHT_BASE: '', PREFLIGHT_ALLOW: '', GITHUB_ACTIONS: '', ...env } });
    return { base: r.base, status: run.status, out: run.stdout + run.stderr, args: fs.existsSync(seen) ? JSON.parse(fs.readFileSync(seen, 'utf8')) : null, vitest: fs.existsSync(`${seen}.vitest`) };
  };
  it('over what the branch adds to the preview', () => {
    const g = gate();
    expect(g.args, g.out).toEqual(['--base', g.base]);
    expect(g.vitest, g.out).toBe(true); // a clean preflight goes on to the tests
  });
  it('a finding stops the gate before the tests', () => {
    const g = gate({ preflightExit: 1 });
    expect(g.args, g.out).not.toBeNull();
    expect(g.status).toBe(1);
    expect(g.vitest, g.out).toBe(false);
    expect(g.out).toContain('PREFLIGHT FAILED');
  });
  it('the allow list is passed on, and PREFLIGHT_BASE wins over the preview', () => {
    const g = gate({ env: { PREFLIGHT_ALLOW: '/x/allow.json', PREFLIGHT_BASE: 'abc' } });
    expect(g.args, g.out).toEqual(['--base', 'abc', '--allow', '/x/allow.json']);
  });
  it('no preview to compare with stops the gate', () => {
    const g = gate({ previewRef: false });
    expect(g.status).toBe(1);
    expect(g.vitest, g.out).toBe(false);
    expect(g.out).toContain('PREFLIGHT_BASE');
  });
  it('GitHub, with no preview in its checkout, says it was skipped and goes on', () => {
    const g = gate({ previewRef: false, env: { GITHUB_ACTIONS: 'true' } });
    expect(g.args, g.out).toBeNull();
    expect(g.out).toContain('preflight skipped');
    expect(g.vitest, g.out).toBe(true);
  });
  it('a checkout with nothing over the preview says it was skipped', () => {
    const g = gate({ ahead: false });
    expect(g.args, g.out).toBeNull();
    expect(g.out).toContain('preflight skipped');
    expect(g.vitest, g.out).toBe(true);
  });
});

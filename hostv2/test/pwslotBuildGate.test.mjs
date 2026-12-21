// The build gate in scripts/pwslot.sh (12/15/2026): 26 simultaneous `vite build`s took the machine to load 297.
// A command line with `e2e:build` or `vite build` takes ONE machine-wide lock; test commands do not. No browser.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

vi.setConfig({ testTimeout: 60_000 });
const SCRIPT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'scripts', 'pwslot.sh');
let dir;
beforeEach(() => { dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pwbuild-')); });
afterEach(() => { fs.rmSync(dir, { recursive: true, force: true }); });

const env = () => ({ PATH: process.env.PATH, PWSLOT_DIR: path.join(dir, 'state'), PWSLOT_LEGACY_LOCK: '', PWBUILD_POLL: '0.2' });
// a command that logs START/END around a sleep; `tag` is in the command line so it can carry e2e:build or not
const job = (tag, name, sleep = 4) => spawn(SCRIPT, ['sh', '-c', `echo S $$ >> ${dir}/log; sleep ${sleep}; echo E $$ >> ${dir}/log`, tag, name], { env: env() });
const done = (c) => new Promise((r) => c.on('close', r));
const overlaps = () => {
  const lines = fs.readFileSync(path.join(dir, 'log'), 'utf8').trim().split('\n').map((l) => l.split(' ')[0]);
  let open = 0, max = 0; for (const l of lines) { open += l === 'S' ? 1 : -1; max = Math.max(max, open); } return max;
};

// pwslot.sh starts with #!/bin/zsh. GitHub's runner has no zsh, so spawning it fails with ENOENT (the Checks run of 12/20 timed out at 60 s,
// three of three). The script is the local Playwright wrapper and CI does not use it, so the gate is proven where zsh exists.
const HAS_ZSH = fs.existsSync('/bin/zsh') || fs.existsSync('/usr/bin/zsh');
describe.skipIf(!HAS_ZSH)('the build gate', () => {
  it('runs two e2e:build commands one after the other, never together', async () => {
    const a = job('npm run e2e:build', 'a'); const b = job('npm run e2e:build', 'b'); const c = job('vite build', 'c');
    await Promise.all([done(a), done(b), done(c)]);
    expect(fs.readFileSync(path.join(dir, 'log'), 'utf8').trim().split('\n').length).toBe(6);
    expect(overlaps()).toBe(1);
  });
  it('does not gate a non-build command: it never touches the build lock or queue, even while a build holds it', async () => {
    const state = path.join(dir, 'state'); fs.mkdirSync(path.join(state, 'build'), { recursive: true });
    fs.writeFileSync(path.join(state, 'build', 'pid'), String(process.pid)); // a live holder
    const c = spawn(SCRIPT, ['sh', '-c', 'exit 0', 'playwright', 'test'], { env: env() }); let err = '';
    c.stderr.on('data', (d) => { err += d; });
    await done(c); // returns instead of waiting for the build (its exit code can be 98 if another agent holds these ports)
    expect(err).not.toMatch(/build gate/);
    expect(fs.existsSync(path.join(state, 'buildq'))).toBe(false);
    expect(fs.readFileSync(path.join(state, 'build', 'pid'), 'utf8').trim()).toBe(String(process.pid));
  });
  it('drops a lock whose holder is dead, and takes the command exit code through', async () => {
    const state = path.join(dir, 'state', 'build'); fs.mkdirSync(state, { recursive: true }); fs.writeFileSync(path.join(state, 'pid'), '999999');
    const out = (() => { try { execFileSync(SCRIPT, ['sh', '-c', 'exit 7', 'e2e:build'], { env: env() }); return 0; } catch (e) { return e.status; } })();
    expect(out).toBe(7);
    expect(fs.existsSync(state)).toBe(false); // released on exit
  });
});

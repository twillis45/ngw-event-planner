// ─── THE WEBKIT PROJECTS RUN ONLY WHEN NAMED, AND MOVE NOTHING ELSE (12/15/2026) ──
// `webkit` and `webkit-mobile` were added to playwright.config.mjs for first
// Safari-engine passes. They must never ride along on a bare `playwright test`
// (every project in the list runs when none is named), never gate anything, and
// never change the seven projects the other agents use. This loads the REAL
// config in a child process under different argv/env and compares.
import { describe, it, expect, vi } from 'vitest';

// Each load starts a node child that imports the real config; under a loaded machine that passes 5 s.
vi.setConfig({ testTimeout: 60_000 });
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const before = JSON.parse(readFileSync(path.join(root, 'test/fixtures/playwrightProjects.before-webkit.json'), 'utf8'));

// The seven projects, as the matrix has them (a spec added to NON_RESPONSIVE is
// not a change to the projects, so testIgnore is compared by presence here and
// by deep equality across the two loads below).
const load = (args, env = {}) => JSON.parse(execFileSync(process.execPath, ['--input-type=module', '-e', `
  process.argv = ['node', 'playwright', 'test', ...${JSON.stringify(args)}];
  const c = (await import(${JSON.stringify(path.join(root, 'playwright.config.mjs'))})).default;
  console.log(JSON.stringify(c.projects.map((p) => ({ name: p.name, use: p.use, testIgnore: p.testIgnore ?? null, testMatch: p.testMatch ?? null }))));
`], { cwd: root, env: { PATH: process.env.PATH, ...env }, encoding: 'utf8' }));
const shape = (ps) => ps.map((p) => ({ name: p.name, use: p.use, hasTestIgnore: !!p.testIgnore, testMatch: p.testMatch }));
const names = (ps) => ps.map((p) => p.name);

describe('the seven existing projects', () => {
  const plain = load([]);
  it('keep their names, viewports, touch, density, agent, testMatch and testIgnore (the fixture is the config before webkit)', () => {
    expect(shape(plain)).toEqual(before);
    expect(names(plain)).toEqual(['mobile', 'landscape', 'tablet', 'tablet-land', 'tablet-tall', 'desktop', 'wide']);
  });
  it('are identical, testIgnore included, whether or not a webkit project is named', () => {
    const named = load(['--project=webkit']);
    expect(named.filter((p) => !p.name.startsWith('webkit'))).toEqual(plain);
  });
});

describe('workers', () => {
  // A worker re-reads the config but does not see the runner's argv ("Project "webkit" not found in the
  // worker process", found on the first real webkit run), so the runner's load must leave PW_WEBKIT=1 in the
  // environment it forks workers with, and ONLY when a webkit project was named.
  const envAfter = (args) => JSON.parse(execFileSync(process.execPath, ['--input-type=module', '-e', `
    process.argv = ['node', 'playwright', 'test', ...${JSON.stringify(args)}];
    await import(${JSON.stringify(path.join(root, 'playwright.config.mjs'))});
    console.log(JSON.stringify(process.env.PW_WEBKIT ?? null));
  `], { cwd: root, env: { PATH: process.env.PATH }, encoding: 'utf8' }));
  it('inherit PW_WEBKIT=1 from a run that named webkit, so they define the same projects', () => {
    expect(envAfter(['--project=webkit'])).toBe('1');
    expect(envAfter(['-p', 'webkit-mobile'])).toBe('1');
  });
  it('get nothing from a run that did not', () => {
    expect(envAfter(['--project=desktop'])).toBe(null);
    expect(envAfter([])).toBe(null);
  });
});

describe('webkit and webkit-mobile', () => {
  it('are absent from a bare run and from runs naming only the existing projects', () => {
    for (const args of [[], ['e2e/x.spec.mjs'], ['--project=desktop'], ['--project=mobile', '--retries=0'], ['-p', 'desktop', 'mobile'], ['--grep', 'webkit']]) {
      expect(names(load(args)).some((n) => n.startsWith('webkit')), args.join(' ')).toBe(false);
    }
  });
  it('appear when named, in every spelling Playwright accepts', () => {
    for (const args of [['--project=webkit'], ['--project', 'webkit'], ['-p', 'webkit-mobile'], ['--project=desktop,webkit'], ['--project=desktop', '-p', 'webkit', 'webkit-mobile']]) {
      expect(names(load(args)).some((n) => n.startsWith('webkit')), args.join(' ')).toBe(true);
    }
    expect(load([], { PW_WEBKIT: '1' }).map((p) => p.name)).toContain('webkit-mobile');
  });
  it('are desktop Safari 1440x900 and an iPhone 14 at 390x844 with touch, on the webkit engine', () => {
    const ps = load(['--project=webkit', '--project=webkit-mobile']);
    const wk = ps.find((p) => p.name === 'webkit'); const wm = ps.find((p) => p.name === 'webkit-mobile');
    expect(wk.use).toEqual({ browserName: 'webkit', viewport: { width: 1440, height: 900 } });
    expect(wm.use.viewport).toEqual({ width: 390, height: 844 });
    expect(wm.use).toMatchObject({ hasTouch: true, isMobile: true, defaultBrowserType: 'webkit' });
    expect(wm.use.userAgent).toMatch(/iPhone/);
  });
  it('are in no required list: no workflow or script names them', () => {
    let hits = '';
    try { hits = execFileSync('git', ['grep', '-l', '-E', 'project[= ]+webkit|-p +webkit', '--', '.github', 'package.json', 'hostv2/package.json', 'scripts'], { cwd: path.join(root, '..'), encoding: 'utf8' }).trim(); } catch (e) { if (e.status !== 1) throw e; /* 1 = no match */ }
    expect(hits).toBe('');
  });
});

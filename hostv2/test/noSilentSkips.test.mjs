// ─── THE e2e RUN FAILS ON A SKIP THAT NAMES NO REASON (12/4/2026) ────────────
// Why: e2e/skipReasons.mjs. This drives the reporter the way Playwright does,
// with plain objects, so the guard is proved without a browser.
import { describe, it, expect, vi } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SKIP_REASONS, skipReasonOf } from '../e2e/skipReasons.mjs';
import Reporter, { judgeSkip, summarize } from '../e2e/noSilentSkips.reporter.mjs';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const skip = (description) => ({ type: 'skip', description });

const fakeTest = (project, line, annotations = []) => ({
  title: `t${line}`,
  location: { file: path.join(root, 'e2e', 'x.spec.mjs'), line },
  annotations,
  parent: { project: () => ({ name: project }) },
});

describe('the reasons', () => {
  it('is a short list', () => {
    expect(Object.keys(SKIP_REASONS).length).toBeLessThanOrEqual(4);
  });
  it('reads a reason only from a leading [tag] that is on the list', () => {
    expect(skipReasonOf('[scope] above-1280 behavior only')).toBe('scope');
    expect(skipReasonOf('[opt-in] set BOARD_CAPTURE=1 to run')).toBe('opt-in');
    expect(skipReasonOf('[unconfigured-bundle] no store layer')).toBe(null);
    expect(skipReasonOf('no reachable guest [scope] ')).toBe(null);
    expect(skipReasonOf('[scope]no space')).toBe(null);
    expect(skipReasonOf(undefined)).toBe(null);
  });
});

describe('judging one result', () => {
  it('lets a pass or a failure through untouched', () => {
    expect(judgeSkip({ status: 'passed', annotations: [] })).toBe(null);
    expect(judgeSkip({ status: 'failed', annotations: [skip('anything')] })).toBe(null);
  });
  it('accepts a skip that names a listed reason', () => {
    expect(judgeSkip({ status: 'skipped', annotations: [skip('[scope] rail viewports')] })).toBe(null);
  });
  it('rejects a skip that names none, or none from the list', () => {
    expect(judgeSkip({ status: 'skipped', annotations: [skip('unconfigured bundle')] })).toEqual({ description: 'unconfigured bundle' });
    expect(judgeSkip({ status: 'skipped', annotations: [skip(undefined)] })).toEqual({ description: '(no skip annotation)' });
    expect(judgeSkip({ status: 'skipped', annotations: [] })).toEqual({ description: '(no skip annotation)' });
    expect(judgeSkip({ status: 'skipped', annotations: [{ type: 'fixme', description: 'later' }] })).toEqual({ description: 'later' });
    // Playwright 1.65 carries a runtime skip on both the test and the result.
    expect(judgeSkip({ status: 'skipped', annotations: [skip('no rows'), skip('no rows')] })).toEqual({ description: 'no rows' });
  });
});

describe('the reporter', () => {
  const run = (results, status = 'passed') => {
    const r = new Reporter();
    r.onBegin({ configFile: path.join(root, 'playwright.config.mjs'), rootDir: path.join(root, 'e2e') });
    for (const [t, res] of results) r.onTestEnd(t, res);
    const out = vi.spyOn(process.stdout, 'write').mockImplementation(() => true);
    try { return { verdict: r.onEnd({ status }), printed: out.mock.calls.map((c) => c[0]).join('') }; }
    finally { out.mockRestore(); }
  };

  it('turns a passing run with an unexplained skip into a failed run, and names it', () => {
    const { verdict, printed } = run([
      [fakeTest('tablet', 10), { status: 'skipped', annotations: [skip('fewer than 6 vendors')] }],
      [fakeTest('desktop', 10), { status: 'skipped', annotations: [skip('fewer than 6 vendors')] }],
      [fakeTest('desktop', 20), { status: 'passed', annotations: [] }],
    ]);
    expect(verdict).toEqual({ status: 'failed' });
    expect(printed).toContain('e2e/x.spec.mjs:10 › t10');
    expect(printed).toContain('skip: fewer than 6 vendors');
    expect(printed).toContain('tablet 1, desktop 1');
  });

  it('reads the annotation from the result when the skip happened at runtime', () => {
    const { verdict } = run([[fakeTest('mobile', 3), { status: 'skipped', annotations: [skip('[scope] phone only')] }]]);
    expect(verdict).toBe(undefined);
  });

  it('reads the annotation from the test when it was known at declaration', () => {
    const { verdict } = run([[fakeTest('mobile', 4, [skip('[opt-in] set X=1')]), { status: 'skipped', annotations: [] }]]);
    expect(verdict).toBe(undefined);
  });

  it('does not touch a run that is already failing', () => {
    const { verdict, printed } = run([[fakeTest('wide', 5), { status: 'skipped', annotations: [] }]], 'failed');
    expect(verdict).toBe(undefined);
    expect(printed).toContain('NO SILENT SKIPS');
  });

  it('counts the same test across projects in one entry', () => {
    const rows = ['mobile', 'mobile', 'wide'].map((p) => ({ location: 'e2e/a.spec.mjs:1', title: 'a', project: p, description: 'd' }));
    expect(summarize(rows)).toEqual([{ location: 'e2e/a.spec.mjs:1', title: 'a', description: 'd', projects: { mobile: 2, wide: 1 } }]);
  });
});

describe('the config', () => {
  it('runs the guard beside both the local and the CI reporter', () => {
    const cfg = fs.readFileSync(path.join(root, 'playwright.config.mjs'), 'utf8');
    const line = cfg.split('\n').find((l) => /^\s*reporter:/.test(l)) || '';
    expect(line).toMatch(/\['blob'\],\s*GUARD/);
    expect(line).toMatch(/\['list'\],\s*GUARD/);
    expect(cfg).toMatch(/const GUARD = \['\.\/e2e\/noSilentSkips\.reporter\.mjs'\]/);
  });
});

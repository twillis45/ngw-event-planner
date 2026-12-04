// ─── NO SILENT SKIPS: THE RUN FAILS ON A SKIP THAT NAMES NO REASON (12/4/2026)
//
// Why: e2e/skipReasons.mjs. This reporter rides alongside `list` locally and
// `blob` in the CI shards (playwright.config.mjs). CI takes its verdict from
// each shard's exit code, so a shard that skips without a reason goes red.
//
// A skipped result passes only if a skip (or fixme) annotation on it starts
// with `[<reason>] ` and that reason is in SKIP_REASONS. Everything else is
// listed at the end of the run, grouped by spec line, with a count per project,
// and the run's status becomes `failed`.
//
// Set NO_SILENT_SKIPS_JSON=<path> to also write the list as JSON.
import fs from 'node:fs';
import path from 'node:path';
import { skipReasonOf } from './skipReasons.mjs';

const SKIP_TYPES = new Set(['skip', 'fixme']);

// One finished test, reduced to what the guard needs. Pure, so test/ can drive it.
export const judgeSkip = ({ status, annotations }) => {
  if (status !== 'skipped') return null;
  const skips = (annotations || []).filter((a) => SKIP_TYPES.has(a.type));
  if (skips.some((a) => skipReasonOf(a.description))) return null;
  return { description: [...new Set(skips.map((a) => a.description).filter(Boolean))].join(' | ') || '(no skip annotation)' };
};

// Group unexplained skips by spec line; count each per project.
export const summarize = (rows) => {
  const by = new Map();
  for (const r of rows) {
    const k = `${r.location} › ${r.title}`;
    if (!by.has(k)) by.set(k, { location: r.location, title: r.title, description: r.description, projects: {} });
    const e = by.get(k);
    e.projects[r.project] = (e.projects[r.project] || 0) + 1;
  }
  return [...by.values()].sort((a, b) => a.location.localeCompare(b.location, 'en', { numeric: true }));
};

export default class NoSilentSkipsReporter {
  constructor() { this.rows = []; this.rootDir = process.cwd(); }

  printsToStdio() { return false; }

  // Locations print from the config's folder (e2e/x.spec.mjs:12), not from testDir.
  onBegin(config) { this.rootDir = config.configFile ? path.dirname(config.configFile) : (config.rootDir || this.rootDir); }

  onTestEnd(test, result) {
    // Annotations added while the test runs land on the result; ones known at
    // declaration on the test. Read both.
    const bad = judgeSkip({ status: result.status, annotations: [...(test.annotations || []), ...(result.annotations || [])] });
    if (!bad) return;
    const loc = test.location;
    this.rows.push({
      location: `${path.relative(this.rootDir, loc.file)}:${loc.line}`,
      title: test.title,
      project: (test.parent && test.parent.project() && test.parent.project().name) || '(no project)',
      description: bad.description,
    });
  }

  onEnd(result) {
    if (!this.rows.length) return undefined;
    const list = summarize(this.rows);
    if (process.env.NO_SILENT_SKIPS_JSON) fs.writeFileSync(process.env.NO_SILENT_SKIPS_JSON, JSON.stringify(list, null, 2));
    const lines = list.map((e) => {
      const per = Object.entries(e.projects).map(([p, n]) => `${p} ${n}`).join(', ');
      return `  ${e.location} › ${e.title}\n      skip: ${e.description}\n      ${per}`;
    });
    process.stdout.write(
      `\nNO SILENT SKIPS: ${this.rows.length} skipped test run(s) named no reason from e2e/skipReasons.mjs `
      + `(${list.length} test(s)). A skip must start with [scope] or [opt-in]; anything else is a test that did not run.\n`
      + `${lines.join('\n')}\n\n`);
    return result.status === 'passed' ? { status: 'failed' } : undefined;
  }
}

// Loads src/lib/knowledge/knowledgeSourcesTable.js (ESM with extensionless imports, which bare
// node cannot resolve) by bundling it through esbuild, the same way scripts/groundingCensus.mjs
// bundles the playbooks. Exits non-zero rather than continuing without the module.
import { mkdtemp, rm } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

export async function loadKnowledgeSourcesTable() {
  const esbuild = [
    path.join(ROOT, 'hostv2/node_modules/.bin/esbuild'),
    path.join(ROOT, 'node_modules/.bin/esbuild'),
  ].find((p) => existsSync(p));
  if (!esbuild) {
    console.error('ABORTED: esbuild not found. Run `npm --prefix hostv2 install` (or `npm install`) first.');
    process.exit(1);
  }
  const tmp = await mkdtemp(path.join(os.tmpdir(), 'ngw-knowledge-sources-'));
  const out = path.join(tmp, 'knowledgeSourcesTable.mjs');
  try {
    execFileSync(esbuild, [
      path.join(ROOT, 'src/lib/knowledge/knowledgeSourcesTable.js'),
      '--bundle', '--format=esm', '--platform=neutral', '--log-level=error', `--outfile=${out}`,
    ], { stdio: 'pipe' });
    return await import(pathToFileURL(out).href);
  } catch (e) {
    console.error('ABORTED: could not bundle knowledgeSourcesTable.js');
    console.error(String(e.stderr || e.message).slice(0, 400));
    process.exit(1);
  } finally {
    await rm(tmp, { recursive: true, force: true });
  }
}

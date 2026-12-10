#!/usr/bin/env node
// Re-checks the registered sources in public.knowledge_sources (migration 045) and RECORDS what it saw.
//
//   node scripts/checkKnowledgeSources.mjs                  DRY RUN (the default): fetches, classifies, prints; writes nothing
//   node scripts/checkKnowledgeSources.mjs --apply          also writes the result back to the table
//   node scripts/checkKnowledgeSources.mjs --rows rows.json read the rows from a JSON file instead of the table (dry run only)
//   node scripts/checkKnowledgeSources.mjs --limit 20       check at most 20 due rows
//
// Reads/writes through PostgREST with the service-role key, so it needs
//   SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY   (same names as backend/app/config.py)
// and no new dependency. The table is closed to browser roles; only the server key can reach it.
//
// WHAT IT WRITES: check_status, last_check_at, last_http_status, next_check_due, and content_hash
// the first time a page is read. WHAT IT NEVER DOES: edit a playbook or a value, change a url,
// claim or last_verified date, or mark a source invalid. A stale or dead source still grounds
// (src/lib/knowledge/sourceFreshness.js); this tells a human it needs looking at.
//
// Runnable by hand; deliberately not in any workflow, cron or render.yaml. Turning it on is the
// owner's call.
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { loadKnowledgeSourcesTable } from './lib/loadKnowledgeSourcesTable.mjs';

const { parseCheckArgs, runChecks } = await loadKnowledgeSourcesTable();
const args = parseCheckArgs(process.argv.slice(2));

const today = new Date().toISOString().slice(0, 10);
const now = new Date().toISOString();
const BASE = (process.env.SUPABASE_URL || '').replace(/\/+$/, '');
const KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const dbHeaders = { apikey: KEY, Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' };
const TABLE = `${BASE}/rest/v1/knowledge_sources`;
const MAX_BYTES = 2 * 1024 * 1024;

if (args.apply && (!BASE || !KEY)) {
  console.error('--apply needs SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY. Nothing was changed.');
  process.exit(1);
}

let rows;
if (args.rowsFile) {
  if (args.apply) { console.error('--rows is for dry runs only; --apply reads the table. Nothing was changed.'); process.exit(1); }
  rows = JSON.parse(await readFile(args.rowsFile, 'utf8'));
} else {
  if (!BASE || !KEY) { console.error('Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY, or pass --rows file.json.'); process.exit(1); }
  const res = await fetch(`${TABLE}?select=source_id,axis,url,next_check_due,check_status,content_hash&order=source_id`, { headers: dbHeaders });
  if (!res.ok) { console.error(`Could not read knowledge_sources: HTTP ${res.status}`); process.exit(1); }
  rows = await res.json();
}

// 20 s per page; a page that does not answer is recorded as dead (network failure), not retried.
const fetchImpl = (url, opts) => fetch(url, {
  ...opts,
  signal: AbortSignal.timeout(20_000),
  headers: { 'User-Agent': 'knowledge-source-check/1.0' },
});
const hash = async (res) => createHash('sha256').update(Buffer.from(await res.arrayBuffer()).subarray(0, MAX_BYTES)).digest('hex');
const write = async (id, patch) => {
  const res = await fetch(`${TABLE}?source_id=eq.${encodeURIComponent(id)}`, {
    method: 'PATCH', headers: { ...dbHeaders, Prefer: 'return=minimal' }, body: JSON.stringify(patch),
  });
  if (!res.ok) throw new Error(`PATCH ${id} failed: HTTP ${res.status}`);
};

const { results, counts } = await runChecks(rows, { fetchImpl, hash, today, now, apply: args.apply, write, limit: args.limit });

for (const r of results) {
  const p = r.patch;
  console.log(`${p.check_status.padEnd(9)} ${String(p.last_http_status ?? r.networkError ?? '-').padEnd(6)} next ${p.next_check_due}  ${r.source_id}`);
}
console.log(`\n${args.apply ? 'APPLIED' : 'DRY RUN, nothing written'}: ${counts.checked} checked (${counts.ok} ok, ${counts.changed} changed, ${counts.dead} dead, ${counts.unchecked} unchecked); ${counts.skippedNotDue} not due or without a url.`);

#!/usr/bin/env node
// Seeds public.knowledge_sources (migration 045) from the real registries via groundingSourceCatalog().
//
//   node scripts/seedKnowledgeSources.mjs --dry-run          counts per axis + missing-field counts; writes nothing
//   node scripts/seedKnowledgeSources.mjs                    prints the idempotent upsert SQL to stdout
//   node scripts/seedKnowledgeSources.mjs --out seed.sql     writes the SQL to a file
//
// It never connects to a database. Apply the SQL by hand (Supabase SQL editor, or psql with the
// owner's connection string). Re-running is safe: descriptive fields are refreshed from the
// registries, check state is never touched. A field a registry entry lacks is stored as NULL.
// Not wired into any workflow, cron or render.yaml.
import { writeFile } from 'node:fs/promises';
import { loadKnowledgeSourcesTable } from './lib/loadKnowledgeSourcesTable.mjs';

const { buildSeedRows, seedSql, parseSeedArgs } = await loadKnowledgeSourcesTable();
const args = parseSeedArgs(process.argv.slice(2));
const seed = buildSeedRows();

const report = () => {
  const lines = [`knowledge_sources seed: ${seed.total} sources, ${Object.keys(seed.byAxis).length} axes`, ''];
  for (const [axis, n] of Object.entries(seed.byAxis)) lines.push(`  ${axis.padEnd(28)} ${n}`);
  lines.push('', 'Registry entries lacking a field (stored as NULL, never filled in):');
  for (const [k, n] of Object.entries(seed.missing)) lines.push(`  ${k.padEnd(20)} ${n}`);
  if (seed.duplicates.length) lines.push('', `Ids cited under more than one axis (seeded once): ${seed.duplicates.map((d) => d.id).join(', ')}`);
  return lines.join('\n');
};

if (args.dryRun) {
  console.log(report());
  console.log('\n--dry-run: nothing written.');
} else if (args.out) {
  await writeFile(args.out, seedSql(seed.rows), 'utf8');
  console.error(report());
  console.error(`\nWrote ${args.out}. Apply it by hand; this script never connects to a database.`);
} else {
  process.stdout.write(seedSql(seed.rows));
  console.error(report());
}

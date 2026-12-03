// Stage 9 W5, 12/2/2026: 038 and 039 were applied by hand in the SQL editor
// (12/2), so supabase_migrations.schema_migrations may not record them, and
// the Supabase integration could try to apply them again. The RUNBOOK gives
// the owner a read-only check and a guarded, re-runnable insert. This ties
// each inserted row to a real file, as runbookRecordsHandAppliedMigrations
// does for 017-021.
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '../../..');
const runbook = fs.readFileSync(path.join(ROOT, 'docs/RUNBOOK.md'), 'utf8');
const files = fs.readdirSync(path.join(ROOT, 'supabase/migrations')).filter((f) => f.endsWith('.sql'));
const block = (runbook.split('Record 038 and 039')[1] || '').split('\n## ')[0];
const insert = block.split('```').find((b) => b.includes('insert into supabase_migrations.schema_migrations')) || '';
const rows = [...insert.matchAll(/\('(\d+)',\s*'([a-z0-9_]+)'\)/g)].map((m) => `${m[1]}_${m[2]}.sql`);

test('it reads first: the latest recorded version, then whether 038 and 039 are there', () => {
  expect(block).toMatch(/select version, name from supabase_migrations\.schema_migrations\s+order by version desc\s+limit 5/);
  expect(block.indexOf('order by version desc')).toBeLessThan(block.indexOf('insert into supabase_migrations'));
});

test('it records exactly 038 and 039, each matching a migration file by version and name', () => {
  expect(rows).toEqual(files.filter((f) => /^03[89]_/.test(f)).sort());
});

test('it is safe to run twice and refuses unless both are really applied', () => {
  expect(insert).toMatch(/on conflict \(version\) do nothing/);
  expect(insert).toMatch(/events_drop_email_stops/);
  expect(insert).toMatch(/0\[1-9\]\|1\[0-2\]/);
  expect(insert).toMatch(/raise exception/);
});

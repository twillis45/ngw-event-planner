// Stage 9 W4(a), 12/2/2026: docs/attestation/F1_EXPOSURE_CHECK.sql is pasted
// into the production SQL editor like the attestation pack, so it is held to
// the same rule: one SELECT, nothing that can write.
const fs = require('fs');
const path = require('path');

const FILE = path.resolve(__dirname, '../../../docs/attestation/F1_EXPOSURE_CHECK.sql');
const stripComments = (sql) => sql.replace(/--[^\n]*/g, '').replace(/\/\*[\s\S]*?\*\//g, '');
const read = () => stripComments(fs.readFileSync(FILE, 'utf8')).replace(/'(?:''|[^'])*'/g, "''");

test('it exists and is exactly one statement', () => {
  const code = read();
  expect(code.split(';').filter((s) => s.trim())).toHaveLength(1);
  expect(code.trim()).toMatch(/^with\b|^select\b/i);
});

test('no write, DDL, privilege or session keyword, and no dollar-quoted body', () => {
  const code = read();
  expect(code).not.toMatch(/\$[a-z_]*\$/i);
  const banned = /\b(insert|update|delete|merge|drop|alter|grant|revoke|create|truncate|copy|do|set|reset|call|execute|prepare|lock|vacuum|analyze|cluster|reindex|refresh|comment|notify|listen|security)\b/gi;
  expect(code.match(banned) || []).toEqual([]);
});

test('it checks both footprints the F1 hole leaves: replies and passes older than their event row', () => {
  const code = read();
  expect(code).toMatch(/rsvp_submissions/);
  expect(code).toMatch(/event_passes/);
  expect(code).toMatch(/created_at/);
});

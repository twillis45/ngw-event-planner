// Publish saves a record. Hosts see it only after the export is downloaded, committed, baked and shipped
// (docs/app-knowledge/maintenance.md). The button and its confirm said the opposite (owner ruling 12/29/2026).
import fs from 'fs';
import path from 'path';

const ADMIN = fs.readFileSync(path.join(__dirname, '../../admin/AdminConsole.jsx'), 'utf8');

test('nothing on the button, its confirm or its done line claims hosts have it', () => {
  expect(ADMIN).not.toMatch(/to the live corpus|value every host's plan reads/);
  expect(ADMIN).toContain('label="Publish to export"');
  expect(ADMIN).toContain('Hosts do not see it yet. It reaches their plans only after the export is downloaded, committed, baked and shipped.');
  expect(ADMIN).toContain("'Published, not on host plans until the export ships'");
});

// ─── A HANDOFF ENTRY IS ITS OWN FILE (owner, 12/9/2026) ──────────────────────
// Every PR prepending to HANDOFF.md made any two PRs in flight conflict there,
// and each conflict re-ran CI. Entries now live one per file in handoff/ and
// are folded in, newest first, under the marker, by `npm run handoff:fold`.
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '../../..');
const MARKER = '<!-- handoff entries: folded from handoff/, newest first -->';

test('HANDOFF.md carries the one entries marker the fold writes under', () => {
  const s = fs.readFileSync(path.join(ROOT, 'HANDOFF.md'), 'utf8');
  expect(s.split(MARKER).length - 1).toBe(1);
  expect(s.indexOf('handoff/README.md')).toBeLessThan(s.indexOf(MARKER));
});

test('every entry waiting in handoff/ is named by date and branch, and starts with its heading', () => {
  const dir = path.join(ROOT, 'handoff');
  for (const n of fs.readdirSync(dir).filter((f) => f.endsWith('.md') && f !== 'README.md')) {
    expect(n).toMatch(/^\d{4}-\d{2}-\d{2}-[a-z0-9][a-z0-9.-]*\.md$/);
    expect(fs.readFileSync(path.join(dir, n), 'utf8')).toMatch(/^## \S/);
  }
});

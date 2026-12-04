// Stage 9 W3(a), 12/2/2026: the app moved to events.noguessworksystems.com
// (owner ruling 11/19). A rollback run from the RUNBOOK must check the host
// the app is served from. The old github.io address now only redirects, so
// `curl -s` there (no -L) prints a redirect page and never the build stamp
// or RELEASE_SHA.txt it is supposed to confirm.
const fs = require('fs');
const path = require('path');

const runbook = fs.readFileSync(path.resolve(__dirname, '../../../docs/RUNBOOK.md'), 'utf8');

test('the RUNBOOK never sends anyone to the old github.io host', () => {
  const lines = runbook.split('\n').map((l, i) => [i + 1, l]).filter(([, l]) => /twillis45\.github\.io/.test(l));
  expect(lines).toEqual([]);
});

test('rollback checks the build stamp and RELEASE_SHA.txt on the live host', () => {
  const rollback = runbook.slice(runbook.indexOf('## Rollback'), runbook.indexOf('## Owner attestations'));
  const live = rollback.split('\n').filter((l) => /^(# then: )?curl -s https:\/\/events\.noguessworksystems\.com\//.test(l));
  expect(live.some((l) => l.includes('ngw-build'))).toBe(true);
  expect(live.some((l) => l.includes('/RELEASE_SHA.txt'))).toBe(true);
});

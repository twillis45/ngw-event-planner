// ─── EVERY KNOWN RED HAS AN OWNER AND AN EXPIRY (owner approved 12/25/2026) ───
// Each knownRed.json entry carries "owner" and "expires"; once the UTC date passes "expires" the check fails and names the id.
// The date rule is the old-baseline one (checkKnownRed.mjs). Clocks are injected; the command-line cases move the process clock.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { LIST, ownershipProblems } from '../scripts/checkKnownRed.mjs';

const E = JSON.parse(fs.readFileSync(LIST, 'utf8')).entries;
const good = { id: 'e2e/a > b [d]', owner: 'Todd', expires: '2027-01-15' };
const at = (entries, d) => ownershipProblems(entries, new Date(d));

describe('known red ownership: the rule (injected clock)', () => {
  it('a current entry passes, through the whole UTC day it expires on', () => {
    expect(at([good], '2026-12-26T00:00:00Z')).toEqual([]);
    expect(at([good], '2027-01-15T23:59:59Z')).toEqual([]);
  });
  it('an entry without an owner fails and is named', () => {
    for (const owner of [undefined, null, '', '  ', 7]) expect(at([{ ...good, owner }], '2026-12-26'), String(owner)).toEqual([`no "owner": ${good.id}`]);
  });
  it('an entry without a valid expires fails and is named', () => {
    for (const expires of [undefined, null, '', 'soon', '2027-1-5', '2027-02-30', 20270115]) {
      const bad = at([{ ...good, expires }], '2026-12-26');
      expect(bad.length, String(expires)).toBe(1);
      expect(bad[0]).toContain('no valid "expires"');
      expect(bad[0]).toContain(good.id);
    }
  });
  it('an expired entry fails with its id, and only that entry', () => {
    const later = { ...good, id: 'e2e/a > later [d]', expires: '2027-02-01' };
    expect(at([good, later], '2027-01-16T00:00:00Z')).toEqual([`EXPIRED on 2027-01-15 (today, UTC, is 2027-01-16): ${good.id}`]);
  });
});

describe('known red ownership: the committed list and the two commands that judge it', () => {
  const script = (n) => new URL(`../scripts/${n}`, import.meta.url).pathname;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kro-'));
  const blobs = fs.mkdtempSync(path.join(dir, 'b-')); fs.writeFileSync(path.join(blobs, 'r.zip'), 'x');
  const report = path.join(dir, 'm.json');
  fs.writeFileSync(report, JSON.stringify({ stats: { expected: 1, unexpected: 0 }, suites: [{ title: 'ok.spec.mjs', file: 'ok.spec.mjs', specs: [{ title: 'fine', file: 'ok.spec.mjs', tests: [{ projectName: 'desktop', status: 'expected', expectedStatus: 'passed', results: [{ status: 'passed' }] }] }] }] }));
  // runs a command with its clock set to `now`
  const run = (now, name, ...args) => {
    const clock = `const D=Date;globalThis.Date=class extends D{constructor(...a){super(...(a.length?a:['${now}']))}}`;
    return spawnSync('node', [`--import=data:text/javascript,${encodeURIComponent(clock)}`, script(name), report, ...args], { encoding: 'utf8' });
  };
  const gate = (now) => run(now, 'checkKnownRed.mjs'); // what knownRedGate.sh ends with
  const ci = (now) => run(now, 'e2eVerdict.mjs', `--blobs-dir=${blobs}`, '--expect=1', '--shard-result=success'); // the CI full-run verdict

  it('every committed entry is owned and current on the day it was approved', () => {
    expect(at(E, '2026-12-25')).toEqual([]);
  });
  it('the committed list is not expired today', () => {
    expect(ownershipProblems(E)).toEqual([]);
  });
  it('both commands pass while the list is current', () => {
    for (const r of [gate('2026-12-26'), ci('2026-12-26')]) expect(r.status, r.stdout + r.stderr).toBe(0);
  });
  it('both commands fail after the expiry date and name the entries', () => {
    const g = gate('2027-01-16'); const c = ci('2027-01-16');
    expect(g.status, g.stdout).toBe(1); expect(c.status, c.stderr).toBe(1);
    for (const e of [E[0], E.at(-1)]) {
      expect(g.stdout).toContain(`EXPIRED on ${e.expires} (today, UTC, is 2027-01-16): ${e.id}`);
      expect(c.stderr).toContain(`EXPIRED on ${e.expires} (today, UTC, is 2027-01-16): ${e.id}`);
    }
  });
});

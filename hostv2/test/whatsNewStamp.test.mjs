// The merge-time stamp for a What's new entry's placeholder `through`
// (scripts/calver.mjs, owner 12/7/2026). The guards that keep the placeholder
// off main are in whatsNewIsCurrent / whatsNewHoldsTogether; these pin the
// stamp itself and the "this commit only stamped" test that checks.yml's
// `fast` job uses to skip a second full run.
import { describe, it, expect } from 'vitest';
import { stampWhatsNew, isStampOnly, PLACEHOLDER_THROUGH } from '../../scripts/calver.mjs';
import { decide, REQUIRED, FILE as NOTE_FILE } from '../../scripts/ci-stamp-only.mjs';

const FILE = `[
  {
    "date": "2026-12-07",
    "through": "${PLACEHOLDER_THROUGH}",
    "headline": "A new thing",
    "bullets": ["One."]
  },
  {
    "date": "2026-12-06",
    "through": "v2026.12.06.10",
    "headline": "Older",
    "bullets": ["Two."]
  }
]
`;

describe('stampWhatsNew', () => {
  it('writes the tag over every placeholder and touches nothing else', () => {
    const two = FILE.replace('"through": "v2026.12.06.10"', `"through": "${PLACEHOLDER_THROUGH}"`);
    const { text, count } = stampWhatsNew(two, 'v2026.12.07.1');
    expect(count).toBe(2);
    expect(text).toBe(two.replaceAll(`"${PLACEHOLDER_THROUGH}"`, '"v2026.12.07.1"'));
  });
  it('with no placeholder it changes nothing', () => {
    expect(stampWhatsNew(FILE.replace(PLACEHOLDER_THROUGH, 'v2026.12.07.1'), 'v2026.12.07.2')).toMatchObject({ count: 0 });
  });
  it('refuses a name that is not a release', () => {
    expect(() => stampWhatsNew(FILE, 'next')).toThrow();
    expect(() => stampWhatsNew(FILE, 'v2026.12.7.1')).toThrow();
  });
});

describe('isStampOnly: only an exact stamp skips the second full run', () => {
  const stamped = stampWhatsNew(FILE, 'v2026.12.07.4').text;
  it('the exact stamp counts', () => expect(isStampOnly(FILE, stamped)).toBe(true));
  it('a stamp plus any other edit does not', () => {
    expect(isStampOnly(FILE, stamped.replace('One.', 'Uno.'))).toBe(false);
    expect(isStampOnly(FILE, stamped.replace('"date": "2026-12-07"', '"date": "2026-12-08"'))).toBe(false);
  });
  it('a hand-edited tag on a file that had no placeholder does not', () => {
    expect(isStampOnly(stamped, stamped.replace('v2026.12.07.4', 'v2026.12.07.5'))).toBe(false);
  });
  it('two different tags for two placeholders do not', () => {
    const two = FILE.replace('"through": "v2026.12.06.10"', `"through": "${PLACEHOLDER_THROUGH}"`);
    const mixed = two.replace(`"${PLACEHOLDER_THROUGH}"`, '"v2026.12.07.4"').replace(`"${PLACEHOLDER_THROUGH}"`, '"v2026.12.07.5"');
    expect(isStampOnly(two, mixed)).toBe(false);
  });
  it('unchanged, or placeholder left in place, does not', () => {
    expect(isStampOnly(FILE, FILE)).toBe(false);
    expect(isStampOnly(stamped, stamped)).toBe(false);
  });
});

// ci-stamp-only.mjs: heavy jobs skip only when EVERY condition holds.
describe('decide: the stamp-only skip fails closed', () => {
  const before = FILE_TEXT();
  function FILE_TEXT() { return `[\n  { "date": "2026-12-07", "through": "${PLACEHOLDER_THROUGH}", "headline": "H", "bullets": ["B."] }\n]\n`; }
  const after = stampWhatsNew(before, 'v2026.12.07.4').text;
  const green = REQUIRED.map((name) => ({ name, status: 'completed', conclusion: 'success' }));
  const ok = { event: 'pull_request', before: 'a'.repeat(40), files: [NOTE_FILE], beforeText: before, afterText: after, runs: green };

  it('skips for an exact stamp on a green previous head', () => expect(decide(ok)[0]).toBe(true));
  it('not on a push, a main run, a first push or a nightly', () => {
    for (const patch of [{ event: 'push' }, { event: 'schedule' }, { before: '' }, { before: '0'.repeat(40) }]) expect(decide({ ...ok, ...patch })[0]).toBe(false);
  });
  it('not when anything else changed, or the file changed by more than the stamp', () => {
    expect(decide({ ...ok, files: [NOTE_FILE, 'src/App.js'] })[0]).toBe(false);
    expect(decide({ ...ok, files: [] })[0]).toBe(false);
    expect(decide({ ...ok, afterText: after.replace('B.', 'C.') })[0]).toBe(false);
  });
  it('not unless every required job really succeeded on the previous head', () => {
    for (const name of REQUIRED) {
      expect(decide({ ...ok, runs: green.filter((r) => r.name !== name) })[0]).toBe(false);
      for (const conclusion of ['skipped', 'failure', 'cancelled', null]) {
        expect(decide({ ...ok, runs: green.map((r) => (r.name === name ? { ...r, conclusion, status: conclusion ? 'completed' : 'in_progress' } : r)) })[0]).toBe(false);
      }
    }
  });
  it('not while any other check on the previous head failed or is running', () => {
    expect(decide({ ...ok, runs: [...green, { name: 'e2e-shard (3)', status: 'completed', conclusion: 'failure' }] })[0]).toBe(false);
    expect(decide({ ...ok, runs: [...green, { name: 'e2e-shard (3)', status: 'in_progress', conclusion: null }] })[0]).toBe(false);
  });
});

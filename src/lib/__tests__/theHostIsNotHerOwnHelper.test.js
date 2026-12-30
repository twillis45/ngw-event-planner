// ─── THE HOST IS NOT HER OWN HELPER (Renna audit P1-6) ──────────────────────
//
// Three of Renna's steps are hers ("owner: 'Renna'"). The helper engine only
// knew the host as "host / you / me", so it filed her as a helper: the step
// offered "Send Renna their job", and the board read "Helpers 1 of 9".
//
// The host's own name is now read through hostNameFor — the one "who is the
// host" reader — and isHostName decides, for every helper reader.
import W from '../../data/wandaGoldEvent';
import { hostNameFor, isHostName } from '../hostNameFor';
import { deriveHelperResponsibilities } from '../helperResponsibility';
import { summarizeWhoIsConfirmed } from '../whoIsConfirmed';
import { namedHelperCount } from '../playbooks';

describe('who the host is', () => {
  test("the seed's host line is the event's host name", () => {
    expect(hostNameFor(W)).toBe('Renna Quill');
    // The event's own hostName still wins, then the profile.
    expect(hostNameFor({ ...W, hostName: 'The Quills' })).toBe('The Quills');
    expect(hostNameFor({}, { name: 'Pat' })).toBe('Pat');
  });

  test.each([
    ['Renna', true], ['renna quill', true], ['Renna Quill', true],
    ['host', true], ['me', true],
    ['Nessa Ostby', false], ['Rory', false], ['', false],
  ])('%p is the host: %p', (name, yes) => {
    expect(isHostName(name, W)).toBe(yes);
  });

  test('a shared host line names each host', () => {
    const ev = { hostName: 'Todd & Sarah' };
    expect(isHostName('Sarah', ev)).toBe(true);
    expect(isHostName('Todd', ev)).toBe(true);
    expect(isHostName('Jordan', ev)).toBe(false);
  });
});

describe('Renna has helpers, and she is not one of them', () => {
  test('no responsibility is hers', () => {
    const names = deriveHelperResponsibilities(W).responsibilities.map((r) => r.helperName);
    expect(names).not.toContain('Renna');
    expect(names).toContain('Nessa Ostby');
    expect(names).toContain('Rory Quill');
  });

  // Six jobs held by three people. The board counts PEOPLE, as Space does: owner ruling 12/16/2026 (commit 0b17a9b21), applied to the
  // board by the owner's decision of 12/23/2026 ("Go with recommendations"). It read 6 until then.
  test('the board counts the other three, one per person', () => {
    expect(deriveHelperResponsibilities(W).responsibilities).toHaveLength(6);
    expect(summarizeWhoIsConfirmed(W, {}, {}).helpers.total).toBe(3);
  });

  test('the plan’s helper count agrees on who is a helper', () => {
    // Nessa, Rory and the church singer — never Renna.
    expect(namedHelperCount(W)).toBe(3);
  });
});

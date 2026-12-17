// ─── THE GUESTS AND CALLS AUDIT OF 12/17/2026: THE PLAIN DEFECTS, AS RATCHETS ───
// Source-level guards for the fixes whose fault is a rule or a hook that can quietly fall out again. Each was watched failing on the
// unfixed source (red-proof), then passing. The behavior ones (nudge one on a link-shared plan, who a bulk nudge reaches) are
// jest cases in src/lib/__tests__/replyNudge.test.js; the swipe-Remove Undo and the Find rule are in e2e/guestsCallsDefects.spec.mjs.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';

const read = (f) => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const strip = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
const kit = strip(read('../src/guestsKit/GuestsPage.jsx'));

describe('guests and calls: plain defects stay fixed', () => {
  it('D1 · the guest sheet asks the one nudge rule, not its own copy of "was invited"', () => {
    const line = kit.split('\n').find((l) => /const canNudge\b/.test(l)) || '';
    expect(line, 'canNudge exists').not.toBe('');
    expect(line).toMatch(/canNudgeGuest\(/);
    expect(line).not.toMatch(/wasInvited/);
  });
  it('D2 · the wide pair forwards "Add how to reach them" as its one key, and only the step keys', () => {
    const m = kit.match(/keyAction:[^\n]*\[([^\]]*)\]/);
    expect(m, 'keyAction whitelist').toBeTruthy();
    const kinds = m[1].split(',').map((x) => x.trim().replace(/'/g, ''));
    expect(kinds).toEqual(expect.arrayContaining(['invite', 'lock', 'reach']));
    expect(kinds, 'wait stays text').not.toContain('wait');
  });
  it('D3 · every Find box on the Guests page is the one #findguest the "/" key looks for', () => {
    expect(kit).toMatch(/getElementById\('findguest'\)/);
    for (const f of ['../src/guestsKit/GuestsPage.jsx', 'src/NeuGuests.jsx']) {
      const finds = (read(f).match(/<input[^>]*placeholder="Find someone on the list"[^>]*>/g) || []);
      expect(finds.length, f).toBeGreaterThan(0);
      for (const t of finds) expect(t, f).toMatch(/id="findguest"/);
    }
  });
  it('D6 · the next/previous arrows are tap-size outside the depth look too, from the token', () => {
    const css = strip(read('src/neu-sibnav.css'));
    const rule = css.split('}').map((r) => r.trim()).find((r) => /^\.sib-k\s*\{/.test(r));
    expect(rule, 'an unscoped .sib-k rule').toBeTruthy();
    expect(rule).toMatch(/min-height:\s*var\(--tap-min\)/);
    expect(rule).toMatch(/min-width:\s*var\(--tap-min\)/);
  });
  it('G4 · a hidden Post key stays hidden in the depth look (display:flex must not beat [hidden])', () => {
    const css = strip(read('src/neu-updates.css'));
    expect(css).toMatch(/\.gk-upd-post\[hidden\]\s*\{\s*display:\s*none/);
  });
});

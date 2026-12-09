// ─── THE INVITATION PICTURE: ONE SOURCE, AND A FAILURE THAT IS SAID (12/8/2026) ──
// inviteCardFor is the one place the picture is drawn, uploaded and remembered.
// It never returns a bare null: a failure carries its reason in a host's words.
// And every caller of the invite email names the picture's version, or says why not.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { inviteCardFor } from '../src/inviteCardSend.js';
import { pictureFailureLine } from '../../src/lib/invitePicture.js';

const EV = (id) => ({ id, name: 'Ryan’s 50th', date: '2027-03-06', inviteStyle: 'plum-suede' });
const blob = new Uint8Array([1]);

describe('inviteCardFor', () => {
  it('a stored picture resolves { ok, version }, and the same card is not uploaded twice', async () => {
    let ups = 0;
    const deps = { draw: async () => blob, upload: async () => { ups += 1; return { version: 'v1' }; } };
    expect(await inviteCardFor(EV('a1'), null, deps)).toEqual({ ok: true, version: 'v1' });
    expect(await inviteCardFor(EV('a1'), null, deps)).toEqual({ ok: true, version: 'v1' });
    expect(ups).toBe(1);
  });
  it('a refused upload says why, is never null, and the next ask is a real second try', async () => {
    let n = 0;
    const deps = { draw: async () => blob, upload: async () => { n += 1; if (n === 1) throw new Error('invite card → 503'); return { version: 'v2' }; } };
    const first = await inviteCardFor(EV('a2'), null, deps);
    expect(first).toEqual({ ok: false, error: 'Pictures can’t be stored right now.' });
    expect(await inviteCardFor(EV('a2'), null, deps)).toEqual({ ok: true, version: 'v2' });
  });
  it('a drawing that throws says the device couldn’t draw it', async () => {
    const out = await inviteCardFor(EV('a3'), null, { draw: async () => { throw new Error('canvas'); }, upload: async () => ({ version: 'x' }) });
    expect(out).toEqual({ ok: false, error: 'This device couldn’t draw it.' });
  });
  it('an answer with no version is a failure, not a silent plain card', async () => {
    const out = await inviteCardFor(EV('a4'), null, { draw: async () => blob, upload: async () => ({}) });
    expect(out.ok).toBe(false);
    expect(out.error).toBeTruthy();
  });
});

describe('the reasons are a host’s words', () => {
  it.each([
    ['invite card → 503', /can’t be stored/],
    ['invite card → 403', /sign-in/],
    ['invite card → 409', /isn’t saved/],
    ['invite card → 502', /our side/],
    ['Failed to fetch', /connection/],
    ['???', /couldn’t read/],
  ])('%s', (m, re) => { expect(pictureFailureLine(new Error(m))).toMatch(re); });
});

describe('every send that is the invite names the picture', () => {
  it('each caller of emailInviteTo passes cardVersion (a caller that cannot say why)', () => {
    const root = path.resolve(__dirname, '..', '..');
    const files = ['src/guestsKit/SendSheet.jsx', 'hostv2/src/HostShellV2.jsx'];
    for (const f of files) {
      const src = fs.readFileSync(path.join(root, f), 'utf8');
      const calls = src.split('emailInviteTo(').slice(1);
      expect(calls.length, f).toBeGreaterThan(0);
      for (const c of calls) expect(c.slice(0, 220), f).toMatch(/cardVersion/);
    }
  });
});

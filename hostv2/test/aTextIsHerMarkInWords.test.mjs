// ─── A TEXT IS HER MARK, IN WORDS TOO (coordinator ruling, 12/4/2026) ───────
// A text invite or nudge is recorded when she marks it sent, so no line may
// name the phone opening as the event ("text opened on your phone", owner copy
// of 12/3, retired). A guest row says "texted by you", from one source each:
// lib/replyNudge nudgeRowLine and lib/inviteBatch invitedRowLine, sharing
// TEXTED_BY_YOU. Sibling of openingMessagesRecordsNothing (what is recorded);
// this one is what is said. Failed first on replyNudge.js, HostShellV2.jsx,
// SendSheet.jsx and InviteToTheList.jsx.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(__dirname, '../..');
const DIRS = ['src/lib', 'src/guestsKit', 'hostv2/src'];
const files = DIRS.flatMap((d) => fs.readdirSync(path.join(ROOT, d))
  .filter((f) => /\.jsx?$/.test(f)).map((f) => path.join(d, f)));
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const lines = (f, re) => read(f).split('\n').map((l, i) => [i + 1, l]).filter(([, l]) => re.test(l)).map(([n]) => `${f}:${n}`);

describe('a text is her mark, in words', () => {
  it('no line names the phone opening as the event', () => {
    const PHONE_TAP = /opened on (your|her|the) phone|text opened\b|messages (app )?opened/i;
    expect(files.flatMap((f) => lines(f, PHONE_TAP))).toEqual([]);
  });
  it('"Invited by …" is written in one place, lib/inviteBatch invitedRowLine', () => {
    const OWN = /['"`]Invited by /;
    expect(files.filter((f) => f !== 'src/lib/inviteBatch.js').flatMap((f) => lines(f, OWN))).toEqual([]);
  });
  it('the two row lines share the one phrase', () => {
    expect(read('src/lib/inviteBatch.js')).toMatch(/export const TEXTED_BY_YOU = 'texted by you'/);
    expect(read('src/lib/replyNudge.js')).toMatch(/TEXTED_BY_YOU/);
    expect((read('src/lib/inviteBatch.js') + read('src/lib/replyNudge.js')).match(/'texted by you'/g)).toHaveLength(1);
  });
});

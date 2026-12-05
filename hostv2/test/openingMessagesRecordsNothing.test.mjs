// ─── OPENING MESSAGES RECORDS NOTHING (coordinator ruling, 12/4/2026; renders
// frames r2-7 and r2-7b) ─────────────────────────────────────────────────────
// A tap on "Text" opens the phone's messages app with the invite written; it
// proves nothing went out (UX_07, UX_08). A text invite is recorded only when
// she marks it Sent. Sweep: in every file that records an invite or a nudge
// as reached, no sms: link's own tap records anything. Failed first on four
// links: the kit's text queue and one-guest rows, and the old shell's same
// two; widened to the nudges, it failed first on both nudge text queues.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(__dirname, '../..');
// hostv2 is the only shell (owner, 12/4/2026: hostv4 is retired).
const DIRS = ['src/guestsKit', 'hostv2/src'];
// A file that records an invite or a nudge: it calls invitesReachedEdit or
// nudgedEdit, or it is an Invite* or Nudge* part that takes the shell's
// onReached to do it. The nudge queues joined by the same rule (coordinator
// ruling, 12/4/2026: opening Messages proves nothing, whatever the words).
const files = DIRS.flatMap((d) => fs.readdirSync(path.join(ROOT, d))
  .filter((f) => /\.jsx?$/.test(f)).map((f) => path.join(d, f)))
  .filter((f) => {
    const src = fs.readFileSync(path.join(ROOT, f), 'utf8');
    return /invitesReachedEdit|nudgedEdit/.test(src) || (/^(Invite|Nudge)/.test(path.basename(f)) && /onReached/.test(src));
  });

// Each <a …> whose href is an sms: link (smsHref), up to the end of its tag.
const smsLinks = (src) => {
  const out = [];
  const re = /<a\b/g;
  let m;
  while ((m = re.exec(src))) {
    const end = src.indexOf('</a>', m.index);
    const tag = src.slice(m.index, end < 0 ? m.index + 600 : end);
    if (/href=\{smsHref\(/.test(tag)) out.push({ at: src.slice(0, m.index).split('\n').length, tag });
  }
  return out;
};
// What a tap on it runs, by its onClick (an inline arrow, or a named handler).
const tapRecords = (src, tag) => {
  const on = tag.match(/onClick=\{([\s\S]*?)\}\s*(?:>|[a-zA-Z-]+=)/);
  if (!on) return false;
  const body = on[1];
  const named = body.trim().match(/^([A-Za-z_$][\w$]*)$/);
  const run = named ? (src.match(new RegExp(`const ${named[1]} = ([\\s\\S]*?);\\n\\s*(?:const|return|\\/\\/)`)) || [, ''])[1] : body;
  return /\breached\(|onReached\(|invitesReachedEdit\(|nudgedEdit\(/.test(run);
};

describe('opening messages records nothing', () => {
  it('the sweep finds the invite files (it is not checking nothing)', () => {
    expect(files).toEqual(expect.arrayContaining(['src/guestsKit/SendSheet.jsx', 'hostv2/src/InviteToTheList.jsx', 'src/guestsKit/NudgeSheet.jsx', 'hostv2/src/NudgeTheList.jsx']));
  });
  for (const f of files) {
    it(f, () => {
      const src = fs.readFileSync(path.join(ROOT, f), 'utf8');
      const bad = smsLinks(src).filter((l) => tapRecords(src, l.tag)).map((l) => `${f}:${l.at}`);
      expect(bad).toEqual([]);
    });
  }
});

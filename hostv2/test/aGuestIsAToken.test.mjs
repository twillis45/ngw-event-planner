// ─── A GUEST IS A TOKEN (canvas GI3, GI8; owner's list item 6, invite and sending) ──
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const PAGE = fs.readFileSync(path.join(__dirname, '..', '..', 'src', 'guestsKit', 'GuestsPage.jsx'), 'utf8');
const KIT = fs.readFileSync(path.join(__dirname, '..', '..', 'src', 'guestsKit', 'kit.css'), 'utf8');
const NEU = fs.readFileSync(path.join(__dirname, '..', 'src', 'neu.css'), 'utf8');

describe('each guest row leads with her token, lit by her reply', () => {
  it('initials ride an attribute, so the row reads only her name', () => {
    expect(PAGE).toContain("<i className={'tok r-' + (r || 'none')} data-tok aria-hidden=\"true\" data-ini=");
    expect(NEU).toContain('[data-neu] .gk.gk-v2 .row.guest .tok::before{ content:attr(data-ini); }');
  });
  it('off the flag the token is not drawn; coming and maybe carry the status lights', () => {
    expect(KIT).toContain('.gk .row.guest .tok { display: none; }');
    expect(NEU).toContain('.tok.r-yes::after{ background:var(--neu-status-done);');
    expect(NEU).toContain('.tok.r-maybe::after{ background:var(--neu-status-needs);');
  });
});

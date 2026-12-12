// ─── THE INVITE OFFERS THE OLD OPTIONS FOR NOW (owner, 12/12/2026) ───────────
// "Go back to the old current options for invite until the new invite textures
// and colors are ready," then "add the new palettes of wine, neutrals and the
// colorful": Deep and bright and Wines and neutrals are offered again as color
// switches. The textures (the Stock picker: Linen, Leather, heavy paper) and
// Gold foil stay in the code behind their own switch (lib/inviteNewLooks) and are
// not offered while it is off. A plan that already wears one keeps wearing it:
// only what is OFFERED changes, never what is stored or what a guest sees.
import { describe, it, expect } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import InviteDesignSheet from '../src/InviteDesignSheet.jsx';
import { NEW_INVITE_COLORS, NEW_INVITE_TEXTURES } from '../../src/lib/inviteNewLooks.js';
import { inviteLooks } from '../../src/lib/inviteLooks.js';
import { INVITE_DEEP, INVITE_STOCKS, paperByKey, parseInviteStyle } from '../../src/lib/inviteTone.js';

const html = (inviteStyle) => renderToStaticMarkup(createElement(InviteDesignSheet, {
  event: { id: 'e1', name: 'Sample Dinner', type: 'Dinner Party', date: '2027-03-06', inviteStyle, rsvpCode: 'c1' },
  profile: {}, patchEvent: () => {}, patchProfile: () => {}, signedIn: false, email: '', onDone: () => {},
  renderDeadlineEditor: () => null, hasArtwork: false,
}));
const group = (markup, label) => {
  const m = new RegExp(`<div class="ivd-colors" role="radiogroup" aria-label="${label}"[^>]*>(.*?)</div></div>`, 's').exec(markup);
  return m ? (m[1].match(/role="radio"/g) || []).length : -1;
};
const ev = (inviteStyle) => ({ type: 'Dinner Party', date: '2027-03-06', inviteStyle });

describe('while the new textures and colors are not ready', () => {
  it('the colors are on and the textures are off', () => {
    expect(NEW_INVITE_COLORS).toBe(true);
    expect(NEW_INVITE_TEXTURES).toBe(false);
  });

  it('the sheet offers the older Colors grid plus Deep and bright (16) and Wines and neutrals (10), and no Gold foil or Stock picker', () => {
    const m = html('auto');
    expect(m).toContain('aria-label="Colors"');
    expect(group(m, 'Deep and bright')).toBe(16);
    expect(group(m, 'Wines and neutrals')).toBe(10);
    expect(m.indexOf('aria-label="Colors"')).toBeLessThan(m.indexOf('aria-label="Deep and bright"'));
    expect(m.indexOf('aria-label="Deep and bright"')).toBeLessThan(m.indexOf('aria-label="Wines and neutrals"'));
    expect(m).not.toContain('aria-label="Gold foil"');
    expect(m).not.toContain('data-invite-stocks');
    expect(m).not.toContain('data-stock-pick');
    expect(m).not.toContain('aria-label="Stock"');
  });

  it('the deck deals no stock, and keeps the papers it had before', () => {
    const values = inviteLooks(ev('')).map((l) => l.value);
    for (const s of INVITE_STOCKS) expect(values).not.toContain(s.key);
    expect(values).toContain('plum-suede');
    expect(values).toContain('auto');
  });

  it('a plan that already wears a new paper keeps it: it still parses, resolves and heads its own deck', () => {
    const deep = INVITE_DEEP[0].key;
    expect(paperByKey(deep)).toBeTruthy();
    expect(parseInviteStyle(deep).kind).toBe('paper');
    const stock = INVITE_STOCKS.find((s) => s.palette);
    if (stock) expect(inviteLooks(ev(stock.key))[0].value.split(':')[0]).toBe(stock.key);
  });
});

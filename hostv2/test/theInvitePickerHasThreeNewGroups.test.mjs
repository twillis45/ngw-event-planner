// ─── THE PICKER SHOWS THE THREE NEW GROUPS (owner, 12/8/2026) ───────────────
// "Deep and bright" (16), "Wines and neutrals" (10) and "Gold foil" (11) sit
// under the older Colors grid in the Invite page sheet. A render of the sheet,
// so a group that silently stops rendering, or loses a swatch, fails here.
import { describe, it, expect } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import InviteDesignSheet from '../src/InviteDesignSheet.jsx';
import { INVITE_DEEP, INVITE_WINES, INVITE_GOLD } from '../../src/lib/inviteTone.js';
import { NEW_INVITE_TEXTURES } from '../../src/lib/inviteNewLooks.js';

const html = (inviteStyle) => renderToStaticMarkup(createElement(InviteDesignSheet, {
  event: { id: 'e1', name: 'Sample Dinner', type: 'Dinner Party', date: '2027-03-06', inviteStyle, rsvpCode: 'c1' },
  profile: {}, patchEvent: () => {}, patchProfile: () => {}, signedIn: false, email: '', onDone: () => {},
  renderDeadlineEditor: () => null, hasArtwork: false,
}));
// The radios of one labelled group.
const group = (markup, label) => {
  const m = new RegExp(`<div class="ivd-colors" role="radiogroup" aria-label="${label}"[^>]*>(.*?)</div></div>`, 's').exec(markup);
  return m ? (m[1].match(/role="radio"/g) || []).length : -1;
};

// Gold foil rides the textures switch (lib/inviteNewLooks), off since 12/12/2026; Deep and bright and Wines and
// neutrals are on. theInviteOffersTheOldOptionsForNow pins today's state; this pins all three groups, in order,
// the day the textures are turned on.
describe.skipIf(!NEW_INVITE_TEXTURES)('the Invite page sheet’s color picker', () => {
  const markup = html('auto');
  it('has the three new groups with 16, 10 and 11 swatches, after the older Colors grid', () => {
    expect(group(markup, 'Deep and bright')).toBe(16);
    expect(group(markup, 'Wines and neutrals')).toBe(10);
    expect(group(markup, 'Gold foil')).toBe(11);
    expect(markup.indexOf('aria-label="Colors"')).toBeLessThan(markup.indexOf('aria-label="Deep and bright"'));
    expect(markup.indexOf('aria-label="Deep and bright"')).toBeLessThan(markup.indexOf('aria-label="Wines and neutrals"'));
    expect(markup.indexOf('aria-label="Wines and neutrals"')).toBeLessThan(markup.indexOf('aria-label="Gold foil"'));
  });
  it('each swatch is a named, selectable key from the one list', () => {
    for (const p of [...INVITE_DEEP, ...INVITE_WINES, ...INVITE_GOLD]) {
      expect(markup).toContain(`data-palette="${p.key}"`);
      expect(markup).toContain(p.name.replace('&', '&amp;'));
    }
  });
  it('the older Colors grid is unchanged: Match my event and the 11 palettes', () => {
    expect((/aria-label="Colors" data-invite-colors[^>]*>(.*?)<\/div><div class="ivd-group"/s.exec(markup)[1].match(/role="radio"/g) || []).length).toBe(12);
  });
  it('a saved new paper is the one checked, and its note names it', () => {
    const m = html('gold-ivory');
    expect(/data-palette="gold-ivory"/.test(m)).toBe(true);
    expect(/aria-checked="true" class="ivd-col on" data-palette="gold-ivory"/.test(m)).toBe(true);
    expect(m).toContain('Ivory &amp; Gold. One ground');
  });
});

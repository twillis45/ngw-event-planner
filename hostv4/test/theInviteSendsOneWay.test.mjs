// THE INVITE SENDS ONE WAY (owner, 11/25/2026: "Use the hostv2 sign-in for
// sending in hostv4"). hostv4 sends the invite only through the steps hostv2
// sends with (lib/inviteSend, lib/inviteBatch), on the account hostv2 signed
// in. This fails if the invite page or its send sheet reaches the network any
// other way, builds its own record of a send, or offers to send an invite
// that is missing the day, the time or the place.
import { describe, it, expect } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import InvitePage from '@app/guestsKit/InvitePage.jsx';
import InviteMessagePage from '@app/guestsKit/InviteMessagePage.jsx';

// The Guests screens live in the shared kit since 11/27/2026 (src/guestsKit), read by hostv4 and hostv2.
const dir = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'src', 'guestsKit');
const read = (f) => readFileSync(join(dir, f), 'utf8');
const imports = (src) => [...src.matchAll(/from\s+'([^']+)'/g)].map((m) => m[1]);
const page = read('InvitePage.jsx');
const sheet = read('SendSheet.jsx');
const nudge = read('NudgeSheet.jsx');
const kit = read('sendKit.jsx');
const missing = { id: 'e1', name: 'Rosa’s 40th Birthday', type: 'Birthday', date: '2027-01-04', startTime: '15:00', startTimeSource: 'derived', guests: [] };
const render = (ev) => renderToStaticMarkup(createElement(InvitePage, { ev, save: () => true, nav: null, status: null }));

describe('the invite sends one way', () => {
  it('the page itself reaches no network: sending is the send sheet', () => {
    expect(imports(page).filter((p) => /api|rsvp|supabase|comm|inviteSend|inviteBatch/i.test(p))).toEqual([]);
    expect(page).not.toMatch(/fetch\(/);
  });
  it('the send and nudge sheets send only through the shared steps', () => {
    for (const [name, src] of [['SendSheet', sheet], ['NudgeSheet', nudge]]) {
      const net = imports(src).filter((p) => /api\/|commApi|rsvp|supabase|inviteSend|inviteBatch/i.test(p));
      expect(net.sort(), name).toEqual(['@app/lib/commApi', '@app/lib/inviteBatch', '@app/lib/inviteSend']);
      expect(src, name).not.toMatch(/fetch\(|createMessage|supabase|\.insert\(|\.update\(/);
    }
  });
  it('the account is read, never signed in or out, in one place (sendKit)', () => {
    expect(imports(kit).filter((p) => /supabase|inviteSend/.test(p)).sort()).toEqual(['@app/lib/inviteSend', '@app/lib/supabaseClient']);
    expect([...kit.matchAll(/supabase\.(\w+)/g)].map((m) => m[1]).every((x) => x === 'auth')).toBe(true);
    expect(kit).toMatch(/getSession\(\)/);
    expect(kit).not.toMatch(/signIn|signUp|signOut|fetch\(/);
  });
  it('every send is recorded through the shared edits, never a hand-built patch', () => {
    expect(sheet).toMatch(/invitesReachedEdit\(/);
    expect(nudge).toMatch(/nudgedEdit\(/);
    expect(nudge).not.toMatch(/nudgedAt:|patchSavedEvent|localStorage\.setItem/);
    expect(sheet).toMatch(/inviteSentFields\(/);
    expect(sheet).not.toMatch(/invitesSentAt:/);
    expect(sheet).not.toMatch(/patchSavedEvent|saveCustomEvents|localStorage/);
  });
  // Owner-approved invite renders, frame 1 (12/4/2026): a missing fact is fixed
  // in its own row, and the one Send stays in place but cannot be pressed until
  // nothing is missing. With no shell to open the day and time, the row's fix
  // goes to the current app.
  it('an invite missing the day, the time or the place cannot be sent: its row fixes it, or the current app does', () => {
    const html = render(missing);
    expect(html).toContain('data-gap="time"');
    const send = html.match(/<button class="primary"[^>]*data-open-send[^>]*>[^<]*/g) || [];
    expect(send.length).toBe(1);
    expect(send[0]).toMatch(/disabled=""/);
    expect(html).toContain('data-time-confirm');
    expect(html).toContain('href="../hostv2/"');
  });
  it('a ready invite’s one button opens the send sheet', () => {
    const html = render({ ...missing, name: 'Rosa’s Party', startTimeSource: 'host', venueKind: 'venue', venue: 'Elm Hall', venueAddress: '42 Elm Ct', venueCity: 'Springfield', venueState: 'VA' });
    const buttons = html.match(/class="primary"[^>]*>[^<]*/g) || [];
    expect(buttons.length, html.match(/data-gap="\w+"/g)).toBe(1);
    expect(buttons[0]).toContain('data-open-send');
    expect(buttons[0]).toContain('Send the invite');
  });
  // The words moved to their own Message page (owner-approved frame 4a, 12/4/2026).
  it('the words carry the reply link’s place, never a made-up link', () => {
    const html = renderToStaticMarkup(createElement(InviteMessagePage, { ev: missing, save: () => true, nav: null, status: null }));
    expect(html).toContain('[your reply link goes here]');
    expect(html).not.toMatch(/https?:\/\/[^\s"<]*rsvp/i);
  });
});

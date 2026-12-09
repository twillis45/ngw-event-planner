// @vitest-environment jsdom
// ─── A GUEST'S LINK ON THE HOST'S OWN PHONE IS NOT THE PREVIEW (owner report,
// Galaxy S25, 12/8/2026) ─────────────────────────────────────────────────────
// The invite opened from the delivered email, on the host's own phone, read "Just
// a preview — replies here stay on this phone" with an empty name box: the plan
// is in that phone's storage, so the page took the local copy and never asked the
// server. A URL with her token (?g=) or a tapped reply (?reply=) resolves the
// server's invite, fills her name from the host's row and sends the reply to the
// server. Without either (the host's in-app preview, a code on her own device) the
// local copy still stands. The decision is inviteShared.guestLinkIn, read once.
import { describe, it, expect, vi, beforeEach } from 'vitest';
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { guestLinkIn } from '../src/inviteShared.js';

const fetched = [];
vi.mock('@app/lib/api/rsvp', async (orig) => ({
  ...(await orig()),
  isRsvpApiConfigured: () => true,
  checkRsvpCapability: async () => ({ ready: true }),
  fetchMyRsvp: async () => null,
  flushRsvpOutbox: async () => {},
  fetchPublicInvite: vi.fn(async (code, _s, token) => {
    fetched.push({ code, token });
    return { id: 'srv1', name: 'Ryan’s 50th', date: '2027-03-06', hostName: 'Todd Willis', venue: 'Our place', venueKind: 'home', venueAddress: '1234 Long Example Street', venueCity: 'Annapolis', venueState: 'MD', venueZip: '21401', guest: { id: 'g1', name: 'Maggie Adams' } };
  }),
}));
const TOKEN = 'abcdefghijklmnopqrstuvwx';   // 24 chars: a token's shape
const LOCAL = { id: 'loc1', rsvpCode: 'ABC123', name: 'Ryan’s 50th', type: 'Birthday', date: '2027-03-06', hostName: 'Todd Willis' };
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
let root; let box;
const open = async (search) => {
  window.history.replaceState({}, '', '/' + search);
  localStorage.setItem('ngw-hostv2-custom-event', JSON.stringify(LOCAL));
  const { default: InviteV2 } = await import('../src/InviteV2.jsx');
  box = document.createElement('div'); document.body.appendChild(box); root = createRoot(box);
  await act(async () => { root.render(React.createElement(InviteV2, { code: 'ABC123' })); });
  // The local pool is a dynamic import: wait until the page has left "Loading".
  for (let i = 0; i < 100 && /Loading your invite/.test(box.textContent); i++) await act(async () => { await new Promise((r) => setTimeout(r, 100)); });
};
beforeEach(() => { fetched.length = 0; if (root) { act(() => root.unmount()); box.remove(); root = null; } localStorage.clear(); });

describe('guestLinkIn', () => {
  it('a token or a reply is a guest’s link; nothing else is', () => {
    expect(guestLinkIn('?rsvp=A&g=' + TOKEN)).toMatchObject({ token: TOKEN, viaLink: true });
    expect(guestLinkIn('?rsvp=A&reply=Maybe')).toMatchObject({ reply: 'Maybe', viaLink: true });
    expect(guestLinkIn('?rsvp=A').viaLink).toBe(false);
    expect(guestLinkIn('?rsvp=A&g=short').viaLink).toBe(false);
    expect(guestLinkIn('?rsvp=A&reply=Perhaps').viaLink).toBe(false);
  });
});

describe('the page on the host’s own phone', () => {
  it('with her token: the server’s invite, her name filled in, no preview notice', async () => {
    await open('?rsvp=ABC123&g=' + TOKEN);
    expect(fetched).toEqual([{ code: 'ABC123', token: TOKEN }]);
    expect(box.textContent).not.toMatch(/Just a preview/);
    const name = [...box.querySelectorAll('input')].find((i) => i.value === 'Maggie Adams');
    expect(name).toBeTruthy();
  });
  it('with a tapped reply and no token: still the server’s invite, not the preview', async () => {
    await open('?rsvp=ABC123&reply=Yes');
    expect(fetched.length).toBe(1);
    expect(box.textContent).not.toMatch(/Just a preview/);
  });
  it('with neither: the local copy and its preview notice, nothing fetched', async () => {
    await open('?rsvp=ABC123');
    expect(fetched).toEqual([]);
    expect(box.textContent).toMatch(/Just a preview/);
  });
});

describe('the Where line is two lines: the street, then City, ST ZIP', () => {
  it('the street and the town are separate lines, the ZIP never on a line of its own', async () => {
    await open('?rsvp=ABC123&g=' + TOKEN);
    const where = box.querySelector('[data-invite-where]');
    expect(where).toBeTruthy();
    const street = where.querySelector('[data-invite-street]');
    const town = where.querySelector('[data-invite-town]');
    expect(street.textContent).toMatch(/1234 Long Example Street/);
    expect(town.textContent).toBe('Annapolis, MD 21401');
    expect(street.className).toMatch(/inv2-addr-l/);   // each its own block (styles.css), so the town wraps as a unit
    expect(town.className).toMatch(/inv2-addr-l/);
    expect(street.textContent).not.toMatch(/21401/);
  });
});

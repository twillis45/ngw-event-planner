// @vitest-environment jsdom
// ─── THE INVITE EMAIL CARRIES THE HOST'S INVITATION PICTURE (owner report,
// Samsung Galaxy S25 + Gmail, 12/8/2026) ──────────────────────────────────────
// The email arrived as the plain cream card with no picture of the host's chosen
// invite style, while the invite page showed it. The picture is drawn, uploaded
// and named to the server by its version (invite_card_version); the server uses
// it only then. The Guests kit's send sheet (src/guestsKit/SendSheet.jsx, the
// sheet every host reaches by Send) never asked for one: only the old shell's
// sendInviteTo did, so a fix made there never reached the real path.
//
// This mounts the real SendSheet with the shell's `inviteCard` action and reads
// what it hands emailInviteTo, and what the host is told when no picture could
// be made (it used to be nothing: the email silently went plain).
import { describe, it, expect, vi, beforeEach } from 'vitest';
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';

const sent = [];
vi.mock('@app/lib/inviteSend', async (orig) => ({
  ...(await orig()),
  emailInviteTo: vi.fn(async (_ev, g, opts) => { sent.push({ to: g.email, cardVersion: opts.cardVersion }); return { ok: true }; }),
}));
vi.mock('@app/lib/commApi', () => ({ isCommApiConfigured: () => true, commApi: { guestLinks: async () => ({ links: {} }) } }));
vi.mock('@app/lib/sendGate', async (orig) => ({ ...(await orig()), readyToSend: async () => ({ ok: true }) }));
vi.mock('@app/lib/flowAnalytics', () => ({ trackInviteSent: () => {} }));
vi.mock('../../src/guestsKit/sendKit.jsx', () => ({
  useSendReady: () => ({ acct: { state: 'in', email: 'host@example.com' }, link: { state: 'ready', url: 'https://x.test/?rsvp=abc', reason: null }, ready: true, check: () => {}, recheck: () => {} }),
  useGuestLinks: () => ({ code: '', links: {} }),
  NotReady: () => null,
  readProfile: () => null,
}));

const { default: SendSheet } = await import('../../src/guestsKit/SendSheet.jsx');
const { KitHostContext } = await import('../../src/guestsKit/kitHost.js');

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const EV = { id: 'e1', name: 'Ryan’s 50th', date: '2027-03-06', rsvpCode: 'abc123',
  guests: [{ id: 'g1', name: 'Maggie', email: 'maggie@example.com' }, { id: 'g2', name: 'Jo', email: 'jo@example.com' }] };

let root; let box;
const mount = async (host) => {
  box = document.createElement('div'); document.body.appendChild(box);
  root = createRoot(box);
  await act(async () => {
    root.render(React.createElement(KitHostContext.Provider, { value: host },
      React.createElement(SendSheet, { ev: EV, draft: 'Hi, come celebrate.', subject: 'You’re invited', voice: 'as-written', hostName: 'Todd Willis', save: () => {}, onDone: () => {} })));
  });
};
const flush = () => act(async () => { await new Promise((r) => setTimeout(r, 0)); });
const click = async (sel) => { await act(async () => { box.querySelector(sel).dispatchEvent(new MouseEvent('click', { bubbles: true })); }); await flush(); };
const text = () => box.textContent;
beforeEach(() => { sent.length = 0; if (root) { act(() => root.unmount()); box.remove(); } });

describe('the send sheet puts the host’s picture in each email', () => {
  it('asks the shell for the picture and sends every email with its version', async () => {
    const inviteCard = vi.fn(async () => ({ ok: true, version: 'v-abc' }));
    await mount({ inviteCard });
    await flush();
    await click('[data-send-email]');
    expect(inviteCard).toHaveBeenCalled();
    expect(sent.map((s) => s.cardVersion)).toEqual(['v-abc', 'v-abc']);
  });
});

describe('a picture that could not be made is said, before anything goes out', () => {
  it('names the reason, holds the send, and offers the picture again or the plain card', async () => {
    const inviteCard = vi.fn(async () => ({ ok: false, error: 'Pictures can’t be stored right now.' }));
    await mount({ inviteCard });
    await flush();
    // Said when the sheet opens, before she presses anything.
    expect(sent).toEqual([]);                                   // nothing went out silently plain
    const note = box.querySelector('[data-picture-failed]');
    expect(note).toBeTruthy();
    expect(note.textContent).toMatch(/invitation picture/i);
    expect(note.textContent).toMatch(/Pictures can’t be stored right now/);
    expect(note.textContent).toMatch(/plain card/i);
    expect(box.querySelector('[data-picture-retry]')).toBeTruthy();
    // She chooses the plain card: it goes, with no version, and is said so.
    expect(box.querySelector('[data-send-email]')).toBeFalsy();  // Send is the plain-card button until she retries
    await click('[data-send-plain]');
    expect(sent.map((s) => s.cardVersion)).toEqual([undefined, undefined]);
    expect(box.querySelector('[data-send-result]').textContent).toMatch(/plain card/i);   // and the result says so
  });

  it('"Try the picture again" asks again, and a second answer of yes sends with the picture', async () => {
    const inviteCard = vi.fn()
      .mockResolvedValueOnce({ ok: false, error: 'No connection.' })
      .mockResolvedValue({ ok: true, version: 'v2' });
    await mount({ inviteCard });
    await flush();
    expect(box.querySelector('[data-picture-failed]')).toBeTruthy();
    await click('[data-picture-retry]');
    expect(box.querySelector('[data-picture-failed]')).toBeFalsy();
    await click('[data-send-email]');
    expect(sent.map((s) => s.cardVersion)).toEqual(['v2', 'v2']);
  });
});

// ─── THE SEND BUTTON IS ONE NODE WHILE THE PICTURE BUILDS (CI, 12/8/2026) ───────
// 14 e2e shards could not tap Send: "element is not stable", then "detached from
// the DOM". The button moved under the "making" line, then was swapped for a
// different button when the picture failed. A tap in that window is lost. The
// node, and its place among its siblings, must hold through every picture state.
describe('the send button does not move or remount while the picture builds', () => {
  const slot = (btn) => Array.from(btn.parentNode.children).indexOf(btn);
  const held = () => { let done; const p = new Promise((r) => { done = r; }); return { p, done }; };

  it('is the same node, in the same place, when the picture then succeeds', async () => {
    const h = held();
    await mount({ inviteCard: () => h.p });
    await flush();
    expect(box.querySelector('[data-picture-making]')).toBeTruthy();   // the picture is building
    const btn = box.querySelector('[data-send-email]');
    const at = slot(btn);
    await act(async () => { h.done({ ok: true, version: 'v1' }); await h.p; });
    await flush();
    expect(box.querySelector('[data-picture-making]')).toBeFalsy();
    expect(box.querySelector('[data-send-email]')).toBe(btn);
    expect(slot(btn)).toBe(at);
  });

  it('is the same node, in the same place, when the picture then fails; only its words change', async () => {
    const h = held();
    await mount({ inviteCard: () => h.p });
    await flush();
    const btn = box.querySelector('[data-send-email]');
    const at = slot(btn);
    await act(async () => { h.done({ ok: false, error: 'No connection.' }); await h.p; });
    await flush();
    expect(box.querySelector('[data-picture-failed]')).toBeTruthy();
    expect(box.querySelector('[data-send-plain]')).toBe(btn);
    expect(btn.hasAttribute('data-send-email')).toBe(false);
    expect(slot(btn)).toBe(at);
    expect(btn.textContent).toMatch(/plain card/i);
  });

  it('a tap while the picture builds is kept: the send waits for it, then goes with it', async () => {
    const h = held();
    await mount({ inviteCard: () => h.p });
    await flush();
    await act(async () => { box.querySelector('[data-send-email]').dispatchEvent(new MouseEvent('click', { bubbles: true })); });
    await flush();
    expect(sent).toEqual([]);                                  // still waiting on the picture
    await act(async () => { h.done({ ok: true, version: 'v9' }); await h.p; });
    await flush(); await flush();
    expect(sent.map((s) => s.cardVersion)).toEqual(['v9', 'v9']);
  });
});

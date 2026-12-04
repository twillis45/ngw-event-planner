// @vitest-environment jsdom
// A FAILED RENEWAL REACHES THE SEND GATE (live check of .6, 12/4/2026). With
// an expired session and the account's server failing, the Send sheet sat on
// "Checking your account…" for good, with no Send button and nothing said.
// The client now ends the session read with the session this device holds and
// a RenewalUnreachable error (lib/supabaseClient); the gate (sendKit, used by
// every sheet that sends, hostv2 and hostv4) says it couldn't reach the
// account, never "Sign in", and asks again on Try again.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { createElement, act } from 'react';
import { createRoot } from 'react-dom/client';

const acct = vi.hoisted(() => ({ next: null, asked: 0 }));
vi.mock('@app/lib/supabaseClient', () => ({
  isSupabaseConfigured: () => true,
  supabase: { auth: { getSession: async () => { acct.asked += 1; return acct.next(); } } },
}));
vi.mock('@app/lib/inviteSend', () => ({ replyLinkFor: async () => ({ url: 'https://example.com/r/abc', reason: null }) }));
const { useSendReady, NotReady } = await import('@app/guestsKit/sendKit.jsx');
const { RenewalUnreachable } = await import('@app/lib/renewalUnreachable');

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const USER = { email: 'dana.lane@example.com' };
const HELD = { access_token: 'held.token', user: USER };
function Gate() {
  const s = useSendReady({ id: 'e1', rsvpCode: 'code' });
  return s.ready ? createElement('button', { 'data-send': '' }, 'Send') : createElement(NotReady, s);
}
let host; let root;
beforeEach(() => { acct.asked = 0; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(() => { act(() => root.unmount()); host.remove(); });
const settle = async () => { for (let i = 0; i < 5; i += 1) await act(async () => { await Promise.resolve(); }); };
const mount = async () => { await act(async () => root.render(createElement(Gate))); await settle(); };

describe('the Send gate when the account can’t be reached', () => {
  it('says it couldn’t reach the account, never "Sign in" and never still checking', async () => {
    acct.next = () => ({ data: { session: HELD }, error: new RenewalUnreachable({ status: 503 }) });
    await mount();
    const say = host.querySelector('[data-acct-unreachable]');
    expect(say).not.toBe(null);
    expect(say.textContent).toMatch(/couldn’t reach your account/i);
    expect(say.textContent).toMatch(/check your connection/i);
    expect(host.textContent).not.toMatch(/Checking your account|Sign in/);
    expect(host.querySelector('[data-send]')).toBe(null);
  });

  it('a read that rejects with it says the same', async () => {
    acct.next = () => Promise.reject(new RenewalUnreachable(new TypeError('Failed to fetch')));
    await mount();
    expect(host.querySelector('[data-acct-unreachable]')).not.toBe(null);
  });

  it('Try again asks the account again; once it answers, Send is there', async () => {
    acct.next = () => ({ data: { session: HELD }, error: new RenewalUnreachable({ status: 503 }) });
    await mount();
    expect(acct.asked).toBe(1);
    acct.next = () => ({ data: { session: { access_token: 'renewed.token', user: USER } }, error: null });
    const again = [...host.querySelectorAll('button')].find((b) => b.textContent === 'Try again');
    await act(async () => again.click());
    await settle();
    expect(acct.asked).toBe(2);
    expect(host.querySelector('[data-acct-unreachable]')).toBe(null);
    expect(host.querySelector('[data-send]')).not.toBe(null);
  });

  it('signed out is still "sign in", not "couldn’t reach"', async () => {
    acct.next = () => ({ data: { session: null }, error: null });
    await mount();
    expect(host.querySelector('[data-acct-unreachable]')).toBe(null);
    expect(host.textContent).toMatch(/Sign in/);
  });
});

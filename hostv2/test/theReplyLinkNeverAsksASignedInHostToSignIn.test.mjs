// THE REPLY LINK NEVER ASKS A SIGNED-IN HOST TO SIGN IN (owner's iPad, 12/8/2026):
// the nudge sheet said "Sign in to send it" with a Sign in button, to a host who
// was signed in, on a sample plan. Three cases, one chooser (guestsKit/linkNotReady):
//   sample     -> says it is a sample, no button;
//   signed out -> Sign in (as before);
//   signed in  -> the truth and Try again, never Sign in.
// Made-up data only; nothing is sent.
import { test, expect } from 'vitest';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'node:fs';
import { linkNotReady } from '../../src/guestsKit/linkNotReady.js';
import { NotReady, linkWhy } from '../../src/guestsKit/sendKit.jsx';
import { KitHostContext } from '../../src/guestsKit/kitHost.js';

const signIn = () => {};
const draw = (host, acct, link) => renderToStaticMarkup(
  h(KitHostContext.Provider, { value: host }, h(NotReady, { acct, link, check: () => {}, recheck: () => {} })));
const IN = { state: 'in', email: 'alex@example.com' };
const OUT = { state: 'out', email: '' };
const UNPUBLISHED = { state: 'missing', url: '', reason: 'unpublished' };

test('chooser: signed in + unpublished says the truth and never offers Sign in', () => {
  const n = linkNotReady({ reason: 'unpublished', signedIn: true, host: { openSignIn: signIn } });
  expect(n.action).toBe('try-again');
  expect(n.why).not.toMatch(/sign in/i);
  expect(n.label).toBe('Try again');
});

test('chooser: signed out + unpublished keeps Sign in', () => {
  const n = linkNotReady({ reason: 'unpublished', signedIn: false, host: { openSignIn: signIn } });
  expect(n.action).toBe('sign-in');
  expect(n.why).toBe('Sign in to send it. Your plan comes with you.');
});

test('chooser: a sample plan says so and has no button, signed in or out', () => {
  for (const signedIn of [true, false]) {
    const n = linkNotReady({ reason: 'unpublished', signedIn, host: { openSignIn: signIn, sample: true } });
    expect(n.action).toBe('none');
    expect(n.why).toMatch(/sample/i);
    expect(n.why).not.toMatch(/sign in/i);
  }
});

test('linkWhy follows the chooser (signed in, sample)', () => {
  expect(linkWhy('unpublished', { openSignIn: signIn }, true)).not.toMatch(/sign in/i);
  expect(linkWhy('unpublished', { openSignIn: signIn, sample: true }, false)).toMatch(/sample/i);
  expect(linkWhy('unpublished', { openSignIn: signIn }, false)).toBe('Sign in to send it. Your plan comes with you.');
});

test('the sheet: signed in + unpublished shows Try again, no Sign in', () => {
  const html = draw({ openSignIn: signIn }, IN, UNPUBLISHED);
  expect(html).toContain('Try again');
  expect(html).not.toMatch(/Sign in/);
});

test('the sheet: a sample plan says sample and shows no button, even signed out', () => {
  for (const acct of [IN, OUT]) {
    const html = draw({ openSignIn: signIn, sample: true }, acct, UNPUBLISHED);
    expect(html).toMatch(/sample plan/i);
    expect(html).not.toMatch(/<button|<a /);
    expect(html).not.toMatch(/Sign in/);
  }
});

test('the sheet: signed out still gets Sign in', () => {
  expect(draw({ openSignIn: signIn }, OUT, UNPUBLISHED)).toContain('Sign in');
});

test('one source: every caller reads the chooser, none re-decides', () => {
  for (const f of ['../../src/guestsKit/sendKit.jsx', '../../src/guestsKit/GuestsPage.jsx', '../src/HostShellV2.jsx']) {
    expect(readFileSync(new URL(f, import.meta.url), 'utf8'), f).toContain('linkNotReady');
  }
  const kit = readFileSync(new URL('../src/GuestsKitV2.jsx', import.meta.url), 'utf8');
  expect(kit).toMatch(/sample:\s*!!sample|sample: Boolean\(sample\)/);
});

// ── The Updates page, before the plan has reached the account ──
import { updatesNotReady } from '../../src/guestsKit/linkNotReady.js';

test('updates: signed in + unsynced never says Sign in; Try again is its action', () => {
  const n = updatesNotReady({ signedIn: true, host: { openSignIn: signIn } });
  expect(n.action).toBe('try-again');
  expect(n.why).not.toMatch(/sign in/i);
});

test('updates: a sample says it is one, with no action, signed in or out', () => {
  for (const signedIn of [true, false]) {
    const n = updatesNotReady({ signedIn, host: { openSignIn: signIn, sample: true } });
    expect(n.action).toBe('none');
    expect(n.why).toMatch(/sample plan/i);
    expect(n.why).not.toMatch(/sign in/i);
  }
});

test('updates: signed out keeps Sign in (and the open-the-app link with no host)', () => {
  expect(updatesNotReady({ signedIn: false, host: { openSignIn: signIn } }).action).toBe('sign-in');
  expect(updatesNotReady({ signedIn: false, host: null }).action).toBe('open-app');
});

test('one source: the Updates page and the send refusal read the chooser', () => {
  expect(readFileSync(new URL('../../src/guestsKit/UpdatesPage.jsx', import.meta.url), 'utf8')).toContain('updatesNotReady');
  expect(readFileSync(new URL('../../src/lib/inviteSend.js', import.meta.url), 'utf8')).toContain('linkNotReady');
});

/**
 * @jest-environment jsdom
 */
// Owner 12/30/2026: the new design is the default, with ?neu=1 / ?neu=0 still
// winning. A sign-in that leaves the page (email link, Google) must come back
// to the design it left, so the redirect address keeps that one choice.
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
global.IS_REACT_ACT_ENVIRONMENT = true;

const mockOtp = jest.fn(async () => ({ error: null }));
const mockOauth = jest.fn(async () => ({ error: null }));
jest.mock('@supabase/supabase-js', () => ({
  createClient: () => ({ auth: { getSession: async () => ({ data: {} }), refreshSession: async () => ({ data: {} }), signInWithOtp: (...a) => mockOtp(...a), signInWithOAuth: (...a) => mockOauth(...a) } }),
}));
jest.mock('../../components/SignInCheck', () => ({ __esModule: true, signInCheckOn: () => false, default: () => null }));

process.env.REACT_APP_SUPABASE_URL = 'https://db.example.test';
process.env.REACT_APP_SUPABASE_ANON_KEY = 'anon-test';
process.env.REACT_APP_ENABLE_GOOGLE_AUTH = 'true';
delete process.env.REACT_APP_AUTH_REDIRECT;
delete process.env.REACT_APP_PUBLIC_APP_URL;
const { authRedirectUrl } = require('../supabaseClient');
const { LoginScreen } = require('../../components/AuthGate');

const at = (url) => window.history.pushState({}, '', url);
let host, root;
beforeEach(async () => {
  mockOtp.mockClear(); mockOauth.mockClear();
});
afterEach(async () => {
  if (root) await act(async () => root.unmount());
  if (host) host.remove();
  root = host = null; at('/');
  delete process.env.REACT_APP_AUTH_REDIRECT;
});
const mount = async () => {
  host = document.createElement('div'); document.body.appendChild(host);
  root = createRoot(host);
  await act(async () => { root.render(React.createElement(LoginScreen)); });
};
const emailLink = async () => {
  await mount();
  await act(async () => {
    const el = host.querySelector('input[type=email]');
    Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set.call(el, 'host@example.com');
    el.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await act(async () => { host.querySelector('form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); });
  return new URL(mockOtp.mock.calls[0][0].options.emailRedirectTo);
};
const google = async () => {
  await mount();
  const key = [...host.querySelectorAll('button')].find((b) => /Google/i.test(b.textContent));
  await act(async () => { key.click(); });
  return new URL(mockOauth.mock.calls[0][0].options.redirectTo);
};

test.each(['0', '1'])('the email link comes back with ?neu=%s', async (v) => {
  at('/hostv2/?neu=' + v + '&demo=1');
  const u = await emailLink();
  expect(u.pathname).toBe('/hostv2/');
  expect([...u.searchParams]).toEqual([['neu', v]]);
});

test.each(['0', '1'])('Google sign-in comes back with ?neu=%s', async (v) => {
  at('/hostv2/?neu=' + v);
  expect([...(await google()).searchParams]).toEqual([['neu', v]]);
});

test('no choice on the link: the return address carries none', async () => {
  at('/hostv2/?neu=maybe&demo=1');
  expect((await emailLink()).search).toBe('');
});

test('the admin link keeps both ?admin=1 and the design choice', async () => {
  at('/?admin=1&neu=0');
  const u = await emailLink();
  expect(u.searchParams.get('admin')).toBe('1');
  expect(u.searchParams.get('neu')).toBe('0');
});

test('a configured redirect address keeps the choice too', () => {
  process.env.REACT_APP_AUTH_REDIRECT = 'https://app.example.test/hostv2/';
  at('/?neu=0');
  expect(authRedirectUrl()).toBe('https://app.example.test/hostv2/?neu=0');
});

// THE KIT SAYS SIGN IN IN HOST WORDS (Guests path audit 12/3/2026, F-13):
// "Your plan isn't saved to your account yet. Sign in and it saves." are the
// system's words. Inside hostv2 (a host that can open its own sign-in) the
// kit says what to do and what she keeps. With no host actions (the kit's
// context is null) it keeps its own fallback.
import { test, expect } from 'vitest';
import { linkWhy, LINK_WHY } from '../../src/guestsKit/sendKit.jsx';

test('inside hostv2 the unsaved plan asks her to sign in, in her words', () => {
  expect(linkWhy('unpublished', { openSignIn: () => {} })).toBe('Sign in to send it. Your plan comes with you.');
});

test('with no host actions, the kit keeps its own fallback', () => {
  expect(linkWhy('unpublished', null)).toBe(LINK_WHY.unpublished);
  expect(linkWhy('unavailable', { openSignIn: () => {} })).toBe(LINK_WHY.unavailable);
});

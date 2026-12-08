/** @jest-environment node */
// THE SAMPLE-PLAN MESSAGE SAYS "THIS IS A SAMPLE PLAN" ONCE (QA live check of
// v2026.12.08.1: the nudge sheet read "This is a sample plan. This is a sample
// plan, only here to look around, so nothing can be sent from it."). The head is
// the one place that names it; the reason that follows never repeats it.
const { linkNotReady, updatesNotReady } = require('../../guestsKit/linkNotReady');

const count = (s, re) => (s.match(re) || []).length;
const SAMPLE = /this is a sample plan/gi;

test('the reply-link box on a sample plan names it once, with no button', () => {
  const r = linkNotReady({ reason: 'unpublished', signedIn: false, host: { sample: true } });
  expect(count(`${r.head} ${r.why} ${r.tail}`, SAMPLE)).toBe(1);
  expect(r.action).toBe('none');
});

test('the same holds signed in and with a sign-in host', () => {
  for (const signedIn of [true, false]) {
    const r = linkNotReady({ reason: 'unpublished', signedIn, host: { sample: true, openSignIn: () => {} } });
    expect(count(`${r.head} ${r.why} ${r.tail}`, SAMPLE)).toBe(1);
    expect(r.action).toBe('none');
  }
});

test('the Updates page on a sample plan names it once', () => {
  const r = updatesNotReady({ signedIn: true, host: { sample: true } });
  expect(count(r.why, SAMPLE)).toBe(1);
  expect(r.action).toBe('none');
});

/** @jest-environment node */
// A 409 ON SEND IS "THE PLAN ISN'T IN THE ACCOUNT", NOT "SIGN IN" TO A SIGNED-IN HOST
// (owner's iPad, 12/8/2026, same class as the reply-link box). The words are the
// kit's one chooser (guestsKit/linkNotReady); signed out keeps "sign in to send it".
jest.mock('../api/rsvp', () => ({ checkRsvpCapability: jest.fn() }));
jest.mock('../commApi', () => ({ commApi: { createMessage: jest.fn() } }));
jest.mock('../publicAppUrl', () => ({ publicAppUrl: () => 'https://example.test/app/' }));
jest.mock('../apiAuth', () => ({ isSignedIn: jest.fn() }));

const { emailInviteTo, isRetryable, SEND_WORDS } = require('../inviteSend');
const { commApi } = require('../commApi');
const { isSignedIn } = require('../apiAuth');
const { NOT_SAVED_PHRASE } = require('../../guestsKit/linkNotReady');

const ev = { id: 'cust-1', rsvpCode: 'abcdefghijklmnop12', name: 'Supper at ours' };
const alex = { id: 'g1', name: 'Alex', email: 'alex@example.com' };
beforeEach(() => { commApi.createMessage.mockReset(); commApi.createMessage.mockRejectedValue(new Error('POST /x → 409')); });

test('signed in: a 409 says the plan is not saved online yet, never "sign in", and offers a second try', async () => {
  isSignedIn.mockResolvedValue(true);
  const r = await emailInviteTo(ev, alex, { subject: 's', body: 'b' });
  expect(r).toEqual({ ok: false, error: NOT_SAVED_PHRASE });
  expect(r.error).not.toMatch(/sign in/i);
  expect(isRetryable({ error: r.error })).toBe(true);
});

test('signed out: a 409 keeps "sign in to send it"', async () => {
  isSignedIn.mockResolvedValue(false);
  const r = await emailInviteTo(ev, alex, { subject: 's', body: 'b' });
  expect(r).toEqual({ ok: false, error: SEND_WORDS.signin });
  expect(isRetryable({ error: r.error })).toBe(false);
});

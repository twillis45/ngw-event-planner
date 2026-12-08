/** @jest-environment node */
// EACH REFUSAL SAYS WHAT TO DO (Guests path audit 12/3/2026, F-11). Every 403
// was said as "not saved to your account yet", a guess, and a dead end. The
// server says which refusal it is (backend communication.py): "Only an address
// saved on this event can be emailed." when the guest's new email has not
// reached the saved plan yet, or "You don't have access to this event." (and
// its kin) when this account can't send from the plan. Each is said in host
// words with the one thing to do, and only a refusal that can pass on a second
// try offers "Try again".
import { emailInviteTo, emailNudgeTo, isRetryable } from '../inviteSend';
import { commApi } from '../commApi';

jest.mock('../api/rsvp', () => ({ checkRsvpCapability: jest.fn() }));
jest.mock('../commApi', () => ({ commApi: { createMessage: jest.fn() } }));
jest.mock('../publicAppUrl', () => ({ publicAppUrl: () => 'https://example.test/app/' }));
jest.mock('../apiAuth', () => ({ isSignedIn: jest.fn().mockResolvedValue(false) })); // signed out: a 409 says sign in

const ev = { id: 'cust-1', name: 'Supper', rsvpCode: 'abc' };
const refusal = (status, detail) => Object.assign(new Error(`Comm API POST /x → ${status}`), detail ? { status, detail } : { status });
beforeEach(() => commApi.createMessage.mockReset());

const ADDRESS = 'their new email is still saving — try again in a moment';
const ACCESS = 'this account can’t send from this plan — sign in as its host or a co-host';
const UNKNOWN = 'the email didn’t go — try again';

for (const [name, send] of [['the invite', emailInviteTo], ['the nudge', emailNudgeTo]]) {
  test(`${name}: a 403 says which refusal it is`, async () => {
    commApi.createMessage.mockRejectedValueOnce(refusal(403, 'Only an address saved on this event can be emailed.'));
    expect(await send(ev, { email: 'a@example.com' }, { subject: 's', body: 'b' })).toEqual({ ok: false, error: ADDRESS });
    commApi.createMessage.mockRejectedValueOnce(refusal(403, 'You don’t have access to this event.'));
    expect(await send(ev, { email: 'a@example.com' }, { subject: 's', body: 'b' })).toEqual({ ok: false, error: ACCESS });
    commApi.createMessage.mockRejectedValueOnce(refusal(403, 'You don\'t have access to this event.'));
    expect(await send(ev, { email: 'a@example.com' }, { subject: 's', body: 'b' })).toEqual({ ok: false, error: ACCESS });
    commApi.createMessage.mockRejectedValueOnce(refusal(403, 'No studio for this user.'));
    expect(await send(ev, { email: 'a@example.com' }, { subject: 's', body: 'b' })).toEqual({ ok: false, error: ACCESS });
  });

  test(`${name}: a 403 that doesn't say why is not guessed`, async () => {
    commApi.createMessage.mockRejectedValueOnce(refusal(403));
    expect(await send(ev, { email: 'a@example.com' }, { subject: 's', body: 'b' })).toEqual({ ok: false, error: UNKNOWN });
  });
}

test('only a refusal that can pass on a second try offers Try again', () => {
  expect(isRetryable({ error: ADDRESS })).toBe(true);
  expect(isRetryable({ error: UNKNOWN })).toBe(true);
  expect(isRetryable({ error: 'no connection' })).toBe(true);
  expect(isRetryable({ error: 'request failed' })).toBe(true);
  expect(isRetryable({ error: 'the saved copy of your event is missing the day, time or place — give it a moment to save, then try again' })).toBe(true);
  expect(isRetryable({ error: ACCESS })).toBe(false);
  expect(isRetryable({ error: 'they asked not to get emails about this event — text them instead' })).toBe(false);
  expect(isRetryable({ error: 'sign in to send it — your plan comes with you' })).toBe(false);
  expect(isRetryable(null)).toBe(false);
});

test('a second try adds what it sent and leaves only what still failed', () => {
  // eslint-disable-next-line global-require
  const { mergeRun } = require('../inviteBatch');
  const first = { sent: [{ id: 'a' }], failed: [{ id: 'b', error: ADDRESS }, { id: 'c', error: ACCESS }], notTried: [], capped: false };
  const again = { sent: [{ id: 'b' }], failed: [], notTried: [], capped: false };
  expect(mergeRun(first, again)).toEqual({ sent: [{ id: 'a' }, { id: 'b' }], failed: [{ id: 'c', error: ACCESS }], notTried: [], capped: false });
});

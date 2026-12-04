/** @jest-environment node */
// A SEND WAITS FOR THE SAVE (owner report, 12/2/2026, 11:25 PM EST: "No email
// went out. 2 didn't get it — Ryan and Todd: not saved to your account yet.").
// The server emails only an address in its SAVED copy of the event
// (backend/app/routers/communication.py _assert_email_send_allowed, 403). A
// guest edited a moment before Send can still be on its way, or stuck, so the
// sheet now waits for this event's save to land first, and says in plain words
// why nothing went out when it cannot.
import { readyToSend, SEND_GATE } from '../sendGate';
import { SYNC_STATUS } from '../api/syncState';

const deps = (over = {}) => {
  let inFlight = over.inFlightFor || 0;
  let status = over.status || SYNC_STATUS.SYNCED;
  return {
    status: () => status,
    inFlight: () => (inFlight-- > 0),
    flush: jest.fn(async () => { if (over.flushTo) status = over.flushTo; }),
    // A plan never in the account is uploaded, not flushed (owner's iPad, 12/4/2026).
    upload: jest.fn(async () => { if (over.flushTo) status = over.flushTo; }),
    error: () => null,
    online: () => true,
    account: () => null,
    sleep: async () => {},
    signedIn: over.signedIn !== false,
    ...over.extra,
  };
};

test('a saved plan goes straight through', async () => {
  const d = deps();
  expect(await readyToSend({ id: 'e1' }, d)).toEqual({ ok: true });
  expect(d.flush).not.toHaveBeenCalled();
});

test('a save still on its way is waited for, then the send goes', async () => {
  const d = deps({ inFlightFor: 3 });
  expect(await readyToSend({ id: 'e1' }, d)).toEqual({ ok: true });
});

test('a queued save is pushed now, and the send goes once it lands', async () => {
  const d = deps({ status: SYNC_STATUS.PENDING, flushTo: SYNC_STATUS.SYNCED });
  expect(await readyToSend({ id: 'e1' }, d)).toEqual({ ok: true });
  expect(d.flush).toHaveBeenCalledTimes(1);
});

test('a save that will not land stops the send, with the cause and one thing to do', async () => {
  const r = await readyToSend({ id: 'e1' }, deps({ status: SYNC_STATUS.SYNC_FAILED }));
  expect(r).toEqual({ ok: false, kind: 'unsaved', message: SEND_GATE.unsaved });
  // Each cause in its own words (owner's iPad, 12/4/2026): "connection" only when offline.
  expect(SEND_GATE.unsaved).toBe('Your latest changes didn’t reach your account, so nothing was sent. Tap Send again in a moment.');
  expect(SEND_GATE.offline).toBe('You’re offline, so your latest changes didn’t save and nothing was sent. Check your connection, then tap Send again.');
});

test('a plan changed on another device is not sent from this one', async () => {
  const r = await readyToSend({ id: 'e1' }, deps({ status: SYNC_STATUS.CONFLICT }));
  expect(r.kind).toBe('conflict');
  expect(r.message).toBe('This plan was changed on another device, so nothing was sent. Open it again to get the latest, then send.');
});

test('a plan not in the account says so, with sign-in when signed out', async () => {
  const out = await readyToSend({ id: 'e1' }, deps({ status: SYNC_STATUS.LOCAL_ONLY, signedIn: false }));
  expect(out).toEqual({ ok: false, kind: 'signin', message: 'Sign in to send it. Your plan comes with you. Nothing was sent.' });
  const inAcct = await readyToSend({ id: 'e1' }, deps({ status: SYNC_STATUS.LOCAL_ONLY, flushTo: SYNC_STATUS.LOCAL_ONLY }));
  expect(inAcct.kind).toBe('unsaved');
});

test('the wait for a save on its way is bounded', async () => {
  const r = await readyToSend({ id: 'e1' }, deps({ inFlightFor: 10_000, status: SYNC_STATUS.PENDING }));
  expect(r.ok).toBe(false);
  // Still on its way after the wait: it says so (owner's iPad, 12/4/2026).
  expect(r).toEqual({ ok: false, kind: 'saving', message: SEND_GATE.saving });
});

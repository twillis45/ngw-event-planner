// ─── A SEND WAITS FOR THE SAVE (owner report, 12/2/2026, 11:25 PM EST) ───────
// The server emails only an address that is in its SAVED copy of the event
// (backend/app/routers/communication.py _assert_email_send_allowed answers 403
// otherwise). A guest's email typed a moment before Send can still be on its
// way to the account, or stuck in the queue, and then every address added since
// the last good save is refused: "2 didn't get it — Ryan and Todd: not saved to
// your account yet." So before anything goes out, the send waits for this
// event's write to land, pushes a queued one, and stops with the cause and one
// thing to do when the plan still is not in the account.
//
// PURE apart from the injected reads, so the rule is testable without a browser.
import { getEventSyncStatus, flushPendingEvents, SYNC_STATUS } from './api/syncState';
import { isEventWriteInFlight } from './api/events';

export const SEND_GATE = Object.freeze({
  unsaved: 'Your latest changes didn’t save, so nothing was sent. Check your connection, then tap Send again.',
  conflict: 'This plan was changed on another device, so nothing was sent. Open it again to get the latest, then send.',
  // Host words (audit F-13): what to do, not where the plan is stored.
  signin: 'Sign in to send it. Your plan comes with you. Nothing was sent.',
});

const WAIT_MS = 8000;
const STEP_MS = 200;
const pause = (ms) => new Promise((res) => setTimeout(res, ms));

const verdict = (status, signedIn) => {
  if (status === SYNC_STATUS.SYNCED) return { ok: true };
  if (status === SYNC_STATUS.CONFLICT) return { ok: false, kind: 'conflict', message: SEND_GATE.conflict };
  if (status === SYNC_STATUS.LOCAL_ONLY && !signedIn) return { ok: false, kind: 'signin', message: SEND_GATE.signin };
  return { ok: false, kind: 'unsaved', message: SEND_GATE.unsaved };
};

/**
 * Resolves { ok: true } once this event's latest edit is in the account, or
 * { ok: false, kind: 'unsaved' | 'conflict' | 'signin', message } when it is not.
 * `deps` is for tests; the app uses the real sync state.
 */
export async function readyToSend(event, deps = {}) {
  const id = event && event.id;
  const status = deps.status || (() => getEventSyncStatus({ id }));
  const inFlight = deps.inFlight || (() => isEventWriteInFlight(id));
  const flush = deps.flush || (() => flushPendingEvents());
  const sleep = deps.sleep || pause;
  const signedIn = deps.signedIn !== false;
  if (!id) return verdict(null, signedIn);

  // 1. A write on its way: wait for it, a bounded time.
  let waited = 0;
  while (inFlight() && waited < WAIT_MS) { await sleep(STEP_MS); waited += STEP_MS; }
  let s = status();
  if (s === SYNC_STATUS.SYNCED || s === SYNC_STATUS.CONFLICT) return verdict(s, signedIn);
  // 2. Queued, failed once, or never sent: push it now, then read again.
  if (signedIn) {
    try { await flush(); } catch { /* the read below says what happened */ }
    s = status();
  }
  return verdict(s, signedIn);
}

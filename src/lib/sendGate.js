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
import { getEventSyncStatus, flushPendingEvents, recordSaveResult, lastSyncError, SYNC_STATUS } from './api/syncState';
import { isEventWriteInFlight, saveEvent, accountOfPlan } from './api/events';
import { isSignedIn } from './apiAuth';
import { isSupabaseConfigured } from './supabaseClient';

// EACH CAUSE IN ITS OWN WORDS (owner's iPad, 12/4/2026): a signed-in host read
// "Check your connection" for a plan held for another account, a refused
// sign-in and a plan never uploaded. "Connection" is said only when the
// connection failed (aSignedInHostIsToldTheRealCause sweeps every status).
export const SEND_GATE = Object.freeze({
  offline: 'You’re offline, so your latest changes didn’t save and nothing was sent. Check your connection, then tap Send again.',
  unsaved: 'Your latest changes didn’t reach your account, so nothing was sent. Tap Send again in a moment.',
  saving: 'Your latest changes are still saving, so nothing was sent yet. Tap Send again in a moment.',
  signinAgain: 'Your sign-in ran out on this device, so nothing was sent. Sign in again, then tap Send. Your plan stays here.',
  conflict: 'This plan was changed on another device, so nothing was sent. Open it again to get the latest, then send.',
  // Host words (audit F-13): what to do, not where the plan is stored.
  signin: 'Sign in to send it. Your plan comes with you. Nothing was sent.',
});
export const elsewhereLine = (email) => (email
  ? `This plan is saved to ${email}, so nothing was sent. Sign in as ${email} to send it.`
  : 'This plan is saved to another account, so nothing was sent. Sign in to that account to send it.');

const WAIT_MS = 8000;
const STEP_MS = 200;
const pause = (ms) => new Promise((res) => setTimeout(res, ms));

const NETWORK = /failed to fetch|network|load failed|timed? ?out|offline/i;
const AUTH = /jwt|401|unauthori[sz]ed|not authenticated|session|PGRST30\d/i;
const REFUSED = /42501|row-level security/i;

/** The verdict for what was checked: { ok } or { ok: false, kind, message }. Pure. */
export function sendGateVerdict({ status, signedIn, error, online = true, account = null }) {
  if (status === SYNC_STATUS.SYNCED) return { ok: true };
  if (status === SYNC_STATUS.CONFLICT) return { ok: false, kind: 'conflict', message: SEND_GATE.conflict };
  if (!signedIn && (status === SYNC_STATUS.LOCAL_ONLY || status == null)) return { ok: false, kind: 'signin', message: SEND_GATE.signin };
  const err = String(error || '');
  if (status === SYNC_STATUS.NOT_IN_ACCOUNT || REFUSED.test(err)) return { ok: false, kind: 'elsewhere', message: elsewhereLine(account && account.email) };
  if (!online || NETWORK.test(err)) return { ok: false, kind: 'offline', message: SEND_GATE.offline };
  if (AUTH.test(err)) return { ok: false, kind: 'signin-again', message: SEND_GATE.signinAgain };
  if (status === SYNC_STATUS.PENDING) return { ok: false, kind: 'saving', message: SEND_GATE.saving };
  return { ok: false, kind: 'unsaved', message: SEND_GATE.unsaved };
}

/**
 * Resolves { ok: true } once this event's latest edit is in the account, or
 * { ok: false, kind, message } naming why not. A signed-in host's plan that
 * never reached the account is uploaded here, then checked again.
 * `deps` is for tests; the app uses the real sync state.
 */
export async function readyToSend(event, deps = {}) {
  const id = event && event.id;
  const status = deps.status || (() => getEventSyncStatus({ id }));
  const inFlight = deps.inFlight || (() => isEventWriteInFlight(id));
  const flush = deps.flush || (() => flushPendingEvents());
  const upload = deps.upload || (async (e) => recordSaveResult(e, await saveEvent(e)));
  const error = deps.error || (() => lastSyncError(id));
  const online = deps.online || (() => (typeof navigator === 'undefined' || navigator.onLine !== false));
  const account = deps.account || (() => accountOfPlan(id));
  const sleep = deps.sleep || pause;
  const signedIn = deps.signedIn !== false;
  const verdict = (s) => sendGateVerdict({ status: s, signedIn, error: error(), online: online(), account: account() });
  if (!id) return verdict(null);

  // 1. A write on its way: wait for it, a bounded time.
  let waited = 0;
  while (inFlight() && waited < WAIT_MS) { await sleep(STEP_MS); waited += STEP_MS; }
  let s = status();
  if (s === SYNC_STATUS.SYNCED || s === SYNC_STATUS.CONFLICT) return verdict(s);
  if (signedIn) {
    // 2. Signed in, and this plan never reached the account: nothing is queued
    //    for a flush to push, so upload it now.
    if (s === SYNC_STATUS.LOCAL_ONLY) {
      try { await upload(event); } catch { /* the read below says what happened */ }
    } else {
      // 3. Queued, or failed once: push it now.
      try { await flush(); } catch { /* the read below says what happened */ }
    }
    s = status();
  }
  return verdict(s);
}

// ─── EVERY SEND GOES THROUGH THE GATE (owner rule 12/4/2026: one source) ────
// The gate is run by the API calls that send, not by the sheets that call them:
// commApi.createMessage (every email: invite, nudge, one guest, vendor details,
// both shells and the old sheet), postAnnouncement and emailHelperJob. A sheet
// cannot forget it. A refusal is a SendGated error carrying the verdict, so the
// caller says the gate's words, never a guess.
export class SendGated extends Error {
  constructor(verdict) { super(verdict.message); this.name = 'SendGated'; this.gate = verdict; }
}
export const isSendGated = (e) => !!(e && e.name === 'SendGated' && e.gate);

const PLAN_STORES = ['ngw-hostv2-custom-events', 'ngw-events'];
/** The plan on this device with this id, from either shell's store, or null. */
function planOnDevice(id) {
  for (const k of PLAN_STORES) {
    try {
      const list = JSON.parse((typeof localStorage !== 'undefined' && localStorage.getItem(k)) || '[]');
      const hit = Array.isArray(list) ? list.find((e) => e && e.id === id) : null;
      if (hit) return hit;
    } catch { /* an unreadable store holds nothing */ }
  }
  return null;
}

/** Throws SendGated unless the plan `eventId` is in the account. `deps` as readyToSend's. */
export async function gateSend(eventId, deps = {}) {
  if (eventId == null) return;
  // No accounts on this build (dev bypass): there is no account to wait for.
  if (!deps.status && !isSupabaseConfigured()) return;
  const plan = planOnDevice(eventId);
  let signedIn = deps.signedIn;
  if (signedIn === undefined) { try { signedIn = await isSignedIn(); } catch { signedIn = true; } }
  const v = await readyToSend(plan || { id: eventId }, {
    // With no copy on this device there is nothing to upload; the read says why.
    ...(plan ? {} : { upload: async () => {} }),
    ...deps, signedIn,
  });
  if (!v.ok) throw new SendGated(v);
}

// What a second try can fix: the save was on its way, or the connection dropped.
export const GATE_RETRYABLE = new Set(['offline', 'unsaved', 'saving']);

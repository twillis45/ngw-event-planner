// ─── Communication API client (FastAPI backend) ───────────────────────────────
// Talks to the FastAPI service at REACT_APP_API_BASE_URL. When unset, the app
// keeps using its localStorage comms — isCommApiConfigured() is false and nothing
// here is called. UI wiring is deferred until the backend is deployed + testable.
//
// Sprint 58.2: channel type mapping, capabilities endpoint, email delivery fields.
// Sprint 64: stripe_configured added to capabilities, forwarded to stripeApi.
//
// The planner token is a TEMPORARY dev gate (matches backend PLANNER_DEV_TOKEN)
// until Supabase Auth is wired. It is sent as X-Planner-Token.
import { supabase, isSupabaseConfigured } from './supabaseClient';
import { isSignedIn, authedFetch } from './apiAuth';
import { gateSend } from './sendGated';
import { setStripeConfigured, setStripeCanHonourPurchases, setPassSalesPaused } from './stripeApi';
import { setPassPriceTest } from './passPrice';

const BASE  = process.env.REACT_APP_API_BASE_URL;
const TOKEN = process.env.REACT_APP_PLANNER_TOKEN; // transition fallback only

export const isCommApiConfigured = () => Boolean(BASE);

// Whether planner-gated writes can be authenticated at all (Supabase sign-in or
// the legacy shared token). UI uses this to decide read-only vs. writable.
export const canAuthenticatePlanner = () => isSupabaseConfigured() || Boolean(TOKEN);

// ── Channel type mapping ─────────────────────────────────────────────────────
// Frontend uses lowercase short names ('client', 'vendor', 'team'). The backend
// expects the canonical channel_type enum ('CLIENT', 'INTERNAL_TEAM'). Vendor
// messages go through the CLIENT channel (vendor is a thread-level concept, not
// a separate backend channel).
const CHANNEL_MAP = {
  client:   'CLIENT',
  vendor:   'CLIENT',
  team:     'INTERNAL_TEAM',
  internal: 'INTERNAL_TEAM',
  // Pass-through if already uppercase
  CLIENT:        'CLIENT',
  INTERNAL_TEAM: 'INTERNAL_TEAM',
};
const mapChannel = (ch) => CHANNEL_MAP[ch] || 'CLIENT';

// Build auth headers per request: prefer the signed-in Supabase session, fall
// back to the shared dev token during the auth rollout.
// EXPORTED as plannerAuthHeaders (2026-08-07): the webhook relay became
// planner-only when its SSRF was closed, and webhookService needs exactly these
// headers. Re-deriving them there would be a second place to update when the
// auth rollout finishes, so there is one.
export async function plannerAuthHeaders() { return authHeaders(); }
// No session and no dev token: a planner read can only come back 401, so its
// caller answers "signed out" without asking (live check, 11/26/2026).
export async function plannerCanAsk() { return Boolean(TOKEN) || isSignedIn(); }
async function authHeaders() {
  const headers = {};
  if (isSupabaseConfigured() && supabase) {
    try {
      const { data } = await supabase.auth.getSession();
      const token = data?.session?.access_token;
      if (token) headers['Authorization'] = `Bearer ${token}`;
    } catch { /* fall through to token */ }
  }
  if (TOKEN) headers['X-Planner-Token'] = TOKEN;
  return headers;
}

const req = async (method, path, body) => {
  if (!BASE) throw new Error('Comm API not configured');
  const res = await authedFetch(`${BASE}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(await authHeaders()),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    // The server's own reason travels with the error (`detail`), so a refusal is
    // said as the one it is (audit F-11, 12/3/2026), not guessed from the status.
    let detail = '';
    try { const j = await res.json(); detail = (j && typeof j.detail === 'string') ? j.detail : ''; } catch { /* no body */ }
    throw Object.assign(new Error(`Comm API ${method} ${path} → ${res.status}`), { status: res.status, detail });
  }
  return res.status === 204 ? null : res.json();
};

const withMetadata = (row) => {
  if (!row || typeof row.metadata !== 'string') return row;
  let md = {};
  try { md = JSON.parse(row.metadata) || {}; } catch { md = {}; }
  return { ...row, metadata: typeof md === 'object' ? md : {} };
};
const base = (eventId) => `/api/events/${encodeURIComponent(eventId)}/communication`;

// ── Capabilities cache ───────────────────────────────────────────────────────
// Sprint 58.2: one-shot fetch of backend capabilities so the frontend knows
// whether email delivery is available. Cached per session.
let _capCache = null;
let _capPromise = null;

export const getCapabilities = async () => {
  if (_capCache) return _capCache;
  if (_capPromise) return _capPromise;
  if (!BASE) return { email_configured: false };
  _capPromise = (async () => {
    try {
      const res = await fetch(`${BASE}/api/capabilities`);
      if (!res.ok) return { email_configured: false };
      const data = await res.json();
      _capCache = data;
      if (data.stripe_configured) setStripeConfigured(true);
      // Only a BOOLEAN answer is recorded. An older backend that does not send
      // this key leaves the flag `null` — "not known" — which the pass sheet
      // treats as "carry on", never as "cannot honour". Reading a missing key
      // as false would hide the buy button on every deployment that has not
      // redeployed yet.
      if (typeof data.stripe_can_honour_purchases === 'boolean') {
        setStripeCanHonourPurchases(data.stripe_can_honour_purchases);
      }
      // Same rule: an older backend without the key leaves it `null`.
      if (typeof data.pass_sales_paused === 'boolean') {
        setPassSalesPaused(data.pass_sales_paused);
      }
      // The price test (G86): any SUCCESSFUL answer settles the price. A
      // backend without the key has no test, and charges $39. A failed fetch
      // settles nothing, so a billing-live build keeps showing no price.
      setPassPriceTest(data.pass_price_test);
      return data;
    } catch {
      return { email_configured: false };
    } finally {
      _capPromise = null;
    }
  })();
  return _capPromise;
};

// Synchronous check — returns cached value or false if not yet fetched.
// Callers that need a guaranteed result should await getCapabilities() first.
export const isEmailConfigured = () => _capCache?.email_configured ?? false;

// ── Sprint 58P.4c — Public client-portal approval response ──────────────────
// Posts the client's approve/reject verdict directly. NO auth headers — the
// portal_token in the body is the credential (matched against
// metadata.portal_token persisted on the approval_request message at create
// time). Throws on non-2xx so the caller can fall back to localStorage and
// surface honest "saved on this device only" copy.
export const portalRespond = async (eventId, messageId, payload) => {
  if (!BASE) throw new Error('Comm API not configured');
  const res = await fetch(
    `${BASE}${base(eventId)}/messages/${encodeURIComponent(messageId)}/portal-respond`,
    {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify(payload),
    },
  );
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    const msg = err.detail || `portal-respond ${res.status}`;
    const e = new Error(msg);
    e.status = res.status;
    throw e;
  }
  return res.json();
};

// ── The Messages view's one read (owner, 11/20/2026) ─────────────────────────
// GET …/communication/sent: every email the app sent for this event, with its
// delivery status, and (host only) the co-host invitations. A NAMED result, so
// a refused read is never shown as an empty list: 401 → signed-out, any other
// failure → unavailable. `delivery` may arrive as JSON text (the pool has no
// jsonb codec — see withMetadata); it is decoded here.
export const listSentMessages = async (eventId) => {
  if (!BASE) return { status: 'not-configured' };
  if (!(await plannerCanAsk())) return { status: 'signed-out' };
  try {
    const res = await authedFetch(`${BASE}${base(eventId)}/sent`, { headers: await authHeaders() });
    if (res.status === 401) return { status: 'signed-out' };
    if (!res.ok) return { status: 'unavailable' };
    const data = await res.json();
    const emails = (Array.isArray(data && data.emails) ? data.emails : []).map((m) => {
      let d = m && m.delivery;
      if (typeof d === 'string') { try { d = JSON.parse(d); } catch { d = {}; } }
      return { ...m, delivery: d && typeof d === 'object' ? d : {} };
    });
    return { status: 'ok', emails, cohosts: Array.isArray(data && data.cohosts) ? data.cohosts : null };
  } catch {
    return { status: 'unavailable' };
  }
};

export const commApi = {
  listChannels:   (eventId)                       => req('GET',  `${base(eventId)}/channels`),
  ensureChannels: (eventId)                       => req('POST', `${base(eventId)}/channels/ensure`),
  listMessages:   (eventId, channelType, limit=100) => req('GET', `${base(eventId)}/channels/${mapChannel(channelType)}/messages?limit=${limit}`),
  // The row comes back with `metadata` as JSON TEXT (the server's pool has no
  // jsonb codec), so `res.metadata.delivery` read undefined and every real
  // email send showed as failed (live alias check, 11/19/2026). Decoded here,
  // once, for every caller.
  // An email waits for the plan to be in the account (sendGate.gateSend), here,
  // so no sheet can send around it.
  createMessage:  async (eventId, channelType, msg) => {
    if (msg && msg.deliver_email) await gateSend(eventId);
    return req('POST', `${base(eventId)}/channels/${mapChannel(channelType)}/messages`, msg).then(withMetadata);
  },
  // Her own reply link for the texts the host sends (owner GO, 12/5/2026):
  // { links: { guestId: token } }, only for guests on the saved event with a phone.
  guestLinks:     (eventId, guestIds)             => req('POST', `${base(eventId)}/guest-links`, { guest_ids: guestIds }),
  updateMessage:  (eventId, messageId, patch)     => req('PATCH', `${base(eventId)}/messages/${messageId}`, patch),
  deleteMessage:  (eventId, messageId)            => req('DELETE', `${base(eventId)}/messages/${messageId}`),
  pinMessage:     (eventId, messageId, opts={})   => req('POST', `${base(eventId)}/messages/${messageId}/pin`, opts),
  unpinMessage:   (eventId, messageId)            => req('DELETE', `${base(eventId)}/messages/${messageId}/pin`),
  markRead:       (eventId, channelType, readerKey) => req('POST', `${base(eventId)}/channels/${mapChannel(channelType)}/read`, { reader_key: readerKey }),
  // Sprint 58P.4c — public portal verdict path; no planner auth.
  portalRespond,
  getCapabilities,
  listSentMessages,
  // The invitation as a picture, for the invite email (owner, 11/19/2026). The
  // raw JPEG is the body; the server re-encodes it (backend invite_cards).
  uploadInviteCard: async (eventId, blob) => {
    if (!BASE) throw new Error('Comm API not configured');
    const res = await authedFetch(`${BASE}/api/events/${encodeURIComponent(eventId)}/invite-card`, {
      method: 'POST', headers: { 'Content-Type': 'image/jpeg', ...(await authHeaders()) }, body: blob,
    });
    if (!res.ok) throw new Error(`invite card → ${res.status}`);
    return res.json();
  },
};

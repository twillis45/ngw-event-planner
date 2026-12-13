// Sprint 52B — frontend client for the secure server-side AI feature proxy.
// The provider API key lives ONLY on the backend (Render env, OPENAI_API_KEY).
// The browser POSTs {feature, prompt, context} to /api/ai/feature with the
// planner's Supabase token; the backend validates, builds a server-owned system
// prompt, calls the model, and returns only the text. No key reaches the client.
import { authHeaders } from './apiAuth';

const BASE = process.env.REACT_APP_API_BASE_URL;

// Must stay in sync with backend FEATURE_SYSTEM_PROMPTS (routers/ai.py). The
// Sprint 60D dedicated features (proposal/budget/schedule/readiness) share the
// same OPENAI_API_KEY — they only add tuned server-side system prompts.
export const AI_FEATURES = ['event_brief', 'vendor_followup', 'document_summary', 'checklist_help',
  'proposal', 'budget', 'schedule', 'readiness', 'message'];

export function isAiProxyConfigured() {
  return !!BASE;
}

// The planner identity now lives in lib/apiAuth.js so /api/ai/feature,
// /api/ai/extract-document and /api/docusign/send-envelope (the last two
// secured 2026-07-30) share ONE derivation instead of growing copies.
// Re-exported here because existing callers already import it from aiProxy.
export { authHeaders };

// callAiFeature(feature, prompt, context?) → { ok, text, usage } | throws Error.
// Honest failure surface: throws with a friendly message the UI can show.
export async function callAiFeature(feature, prompt, context = null) {
  if (!BASE) throw new Error('AI is not configured.');
  if (!AI_FEATURES.includes(feature)) throw new Error(`Unknown AI feature: ${feature}`);
  let res;
  try {
    res = await fetch(`${BASE}/api/ai/feature`, {
      method: 'POST',
      headers: await authHeaders(),
      body: JSON.stringify({ feature, prompt, context }),
    });
  } catch {
    throw new Error('Could not reach the AI service. Please try again.');
  }
  if (res.status === 401) throw new Error('Please sign in to use AI features.');
  if (res.status === 429) throw new Error('You’re going a bit fast — please wait a moment and try again.');
  if (res.status === 503) throw new Error('AI is unavailable right now.');
  if (!res.ok) throw new Error('AI service error — please try again.');
  const data = await res.json().catch(() => null);
  if (!data?.ok) throw new Error('AI returned no result.');
  return data; // { ok, feature, text, usage }
}

// parseVendorReply(reply, vendorCtx?) → { ok, fields, confidence, truncated, disclaimer } | throws.
// `truncated` (2026-07-14 audit F8): true when the server read only the first
// part of a long reply — surface a plain note, never trim silently.
// `confidence` is diagnostic/logging only — never show it as a user-facing
// confidence claim (audit F4, 06_AI_GROUNDING).
// Agent Opportunity Audit P0: extracts structured vendor fields from a pasted
// vendor reply so the planner reviews a diff and applies it (never auto-write).
// Structured-JSON path (not callAiFeature, which returns text) — same auth,
// same honest failure surface. `fields` is keyed by src/lib/vendorReplyParse.js.
//
// PROVIDER (B4 migration, 2026-07-17): Sprint 2's D1 decision routes parse/classify
// to Claude Haiku; B4 built that path and left callers on the OpenAI default until
// the key was confirmed live. It is (GET /api/ai/status → orchestrator: true), so
// this is that migration. The server keeps the SAME prompt, JSON parse, allow-list
// filter, and response shape for both providers, and vendorReplyParse.js — the
// honesty core (null-unless-stated, evidence-quoted, manual apply) — is untouched
// either way. Overridable per call so the OpenAI path stays one argument away:
// pass { provider: 'openai' } to roll back without a deploy.
export async function parseVendorReply(reply, vendorCtx = {}) {
  if (!BASE) throw new Error('AI is not configured.');
  const text = (reply || '').trim();
  if (!text) throw new Error('Paste the vendor’s message first.');
  let res;
  try {
    res = await fetch(`${BASE}/api/ai/parse-vendor-reply`, {
      method: 'POST',
      headers: await authHeaders(),
      body: JSON.stringify({
        reply_text: text,
        vendor_name: vendorCtx.vendorName || null,
        vendor_category: vendorCtx.vendorCategory || null,
        event_name: vendorCtx.eventName || null,
        provider: vendorCtx.provider || 'claude',
      }),
    });
  } catch {
    throw new Error('Could not reach the AI service. Please try again.');
  }
  if (res.status === 401) throw new Error('Please sign in to use AI features.');
  if (res.status === 429) throw new Error('You’re going a bit fast — please wait a moment and try again.');
  if (res.status === 503) throw new Error('AI is unavailable right now.');
  if (!res.ok) throw new Error('AI service error — please try again.');
  const data = await res.json().catch(() => null);
  if (!data?.ok) throw new Error('AI returned no result.');
  return data; // { ok, fields, confidence, truncated, disclaimer }
}

// extractDocumentAI({documentUrl, vendorName, eventName, documentType}) →
// { ok, extracted: {key_dates[], payment_terms{}, key_contacts[], action_items[],
//   cancellation_policy, important_notes[], confidence, disclaimer}, document_type }
// | throws Error with a friendly message.
//
// The backend only fetches document_url through safe_fetch's storage-host
// allowlist (2026-07-30 security fix) — a pasted external link that isn't on
// the app's own storage will fail honestly (403), not silently.
export async function extractDocumentAI({ documentUrl, vendorName, eventName, documentType = 'contract' }) {
  if (!BASE) throw new Error('AI is not configured.');
  if (!documentUrl) throw new Error('No document to analyze.');
  let res;
  try {
    res = await fetch(`${BASE}/api/ai/extract-document`, {
      method: 'POST',
      headers: await authHeaders(),
      body: JSON.stringify({
        document_url: documentUrl,
        document_type: documentType,
        vendor_name: vendorName || null,
        event_name: eventName || null,
      }),
    });
  } catch {
    throw new Error('Could not reach the AI service. Please try again.');
  }
  if (res.status === 401) throw new Error('Please sign in to use AI features.');
  if (res.status === 403) throw new Error('That document isn’t on a file the AI can read — try re-attaching it.');
  if (res.status === 429) throw new Error('You’re going a bit fast — please wait a moment and try again.');
  if (res.status === 503) throw new Error('AI is unavailable right now.');
  if (!res.ok) throw new Error('AI service error — please try again.');
  const data = await res.json().catch(() => null);
  if (!data?.ok) throw new Error('AI returned no result.');
  return data;
}

// parseReceiptPhoto({ base64, mediaType, signal }) → the server's { ok, receipt, disclaimer } | throws.
// A model reads a receipt photo (POST /api/ai/parse-receipt, which validates what it
// read). The result is a DRAFT: the caller fills fields the host can edit and never
// saves from it (lib/receiptPhoto.js). Every failure is one plain sentence that ends
// with the way out, the typed total; the server's own `reason` is used when it sent one.
// Transport is base64 in JSON, like every other route here (authHeaders is JSON).
// A cancelled read throws the browser's AbortError so the caller can stay quiet.
export async function parseReceiptPhoto({ base64, mediaType = 'image/jpeg', signal } = {}) {
  const typed = 'You can still type the total.';
  if (!BASE) throw new Error('Reading a photo isn’t available here. ' + typed);
  let res;
  try {
    res = await fetch(`${BASE}/api/ai/parse-receipt`, {
      method: 'POST',
      headers: await authHeaders(),
      body: JSON.stringify({ image_base64: base64, media_type: mediaType }),
      signal,
    });
  } catch (e) {
    if (e && e.name === 'AbortError') throw e;
    throw new Error('We couldn’t reach the reader. Check your connection, or type the total.');
  }
  if (res.status === 401) throw new Error('Sign in to read a photo. ' + typed);
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    const said = body && (typeof body.reason === 'string' ? body.reason : typeof body.detail === 'string' ? body.detail : '');
    if (said) throw new Error(said);
    if (res.status === 429) throw new Error('You’re going a bit fast. Wait a moment and try again.');
    throw new Error('We couldn’t read that photo. ' + typed);
  }
  let data;
  try { data = await res.json(); } catch { data = null; }
  if (!data || data.ok !== true) throw new Error('We couldn’t read that photo. ' + typed);
  return data;
}

// receiptReadAvailable() → true only when the server says it can read a receipt photo.
// One request per session: an answer from the server (yes or no) is cached, so the sheet
// can hide "Read from a photo" instead of offering a button that can only refuse. A request
// that never got an answer (offline, 5xx) is not cached, so the next open asks again.
let receiptReadPromise = null;
export function receiptReadAvailable() {
  if (!receiptReadPromise) {
    const ask = (async () => {
      if (!BASE) return false;
      try {
        const res = await fetch(`${BASE}/api/ai/status`);
        if (!res.ok) { receiptReadPromise = null; return false; }
        const data = await res.json();
        return !!data && data.receipt_parse === true;
      } catch { receiptReadPromise = null; return false; }
    })();
    receiptReadPromise = ask;
  }
  return receiptReadPromise;
}
export function _resetReceiptReadAvailableForTests() { receiptReadPromise = null; }

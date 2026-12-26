// ─── Sentry error monitoring ──────────────────────────────────────────────────
// No-op unless REACT_APP_SENTRY_DSN is set, so the public demo and local dev stay
// clean. A Sentry DSN is non-secret by design (safe to embed in the bundle).
import * as Sentry from '@sentry/react';

const DSN = process.env.REACT_APP_SENTRY_DSN;

// Dev sessions must never report to Sentry: localhost work (including test
// harnesses driving the preview) otherwise pollutes the project with
// eval/probe noise that reads like product errors. Dev keeps console
// warnings via captureError; only production builds send.
const SEND = Boolean(DSN) && process.env.NODE_ENV === 'production';

export const isSentryConfigured = () => SEND;

// Which build an error came from (owner, 11/22/2026). The SAME stamp the page
// already carries: window.__BUILD__ (hostv2 main.jsx, from vite.config.js's
// RELEASE_SHA), else the REACT_APP_RELEASE_SHA baked from that same value. A
// local "dev" or "unreported" build sends no release, never a guess.
// Pinned by lib/__tests__/sentryNamesTheRelease.test.js.
export function releaseFromBuild() {
  const real = (v) => (typeof v === 'string' && v && v !== 'dev' && v !== 'unreported' ? v : undefined);
  const w = typeof window !== 'undefined' ? window.__BUILD__ : undefined;
  return real(w && w.commit) || real(process.env.REACT_APP_RELEASE_SHA);
}

// A CAPABILITY LINK IS A CREDENTIAL (12/25/2026): ?rsvp=CODE&g=TOKEN returns a
// guest's phone and email; vendor, helper, family, portal and intake links open
// their pages with no sign-in; sign-in and DocuSign returns and signed storage
// links carry tokens. The public API carries the code in its path. One list and
// one scrub for all that Sentry is sent: every string, at any depth. It returns
// a copy (a console breadcrumb holds the app's own objects). A new parameter
// the app reads fails sentryScrubsGuestLinks.test.js until it is listed here or
// there; a name only Supabase reads is listed by hand. The server's copy is
// backend/app/link_scrub.py, held equal by test_sentry_scrubs_links.py.
export const LINK_SECRETS = [
  'g', 'rsvp', 'vendor', 'helper', 'family', 'portal', 'intake', 'session_id',
  'docusign_access_token', 'docusign_refresh_token',
  'access_token', 'refresh_token', 'token_hash', 'code',
  'token', 'provider_token', 'provider_refresh_token',
  // Third-party API keys that travel in a query string.
  'appid', 'api_key', 'key',
];
// Public routes whose secret is the third part, not the second.
export const TWO_PART_ROUTES = ['questions/unsubscribe', 'email/stop'];

// A link inside another link arrives percent-encoded, once or more.
const encoded = (hex) => `%(?:25)*(?:${hex})`;
const SLASH = `(?:/|${encoded('2F')})`;
const PLAIN_LEAD = '^|[?#]|&(?:amp;)?';
const ANY_LEAD = `^|[?#]|(?:&|${encoded('26')})(?:amp(?:;|${encoded('3B')}))?|${encoded('23|3F')}`;
const NAMES = LINK_SECRETS.join('|');
const VALUE = `[^&#\\s"'<>]`;
// Written plainly, the whole value goes. Inside an encoded link it ends at the
// next encoded & or #, so what follows is read in turn.
const PLAIN_VALUE = new RegExp(`((?:${PLAIN_LEAD})(?:${NAMES})=)${VALUE}+`, 'gi');
const WRAPPED_VALUE = new RegExp(`((?:${ANY_LEAD})(?:${NAMES})(?:=|${encoded('3D')}))(?:(?!${encoded('23|26')})${VALUE})+`, 'gi');
const PART = `(?:(?!${encoded('23|26|2F|3F')})[^/?#&\\s"'<>])+`;
const ROUTE = [...TWO_PART_ROUTES.map((r) => r.replace('/', SLASH)), PART].join('|');
const PUBLIC_CODE = new RegExp(`(${SLASH}api${SLASH}public${SLASH}(?:${ROUTE})${SLASH})${PART}`, 'gi');

const scrubText = (text) => text
  .replace(PLAIN_VALUE, '$1[removed]')
  .replace(WRAPPED_VALUE, '$1[removed]')
  .replace(PUBLIC_CODE, '$1[removed]');

export function scrubGuestLinks(value, seen = new Map()) {
  if (typeof value === 'string') return scrubText(value);
  const isArray = Array.isArray(value);
  if (!isArray && Object.prototype.toString.call(value) !== '[object Object]') return value;
  if (seen.has(value)) return seen.get(value);
  const out = isArray ? [] : {};
  seen.set(value, out);
  Object.keys(value).forEach((k) => { out[k] = scrubGuestLinks(value[k], seen); });
  return out;
}

export function initSentry() {
  if (!SEND) return;
  Sentry.init({
    dsn: DSN,
    release: releaseFromBuild(),
    environment: process.env.NODE_ENV || 'production',
    integrations: [Sentry.browserTracingIntegration()],
    // Keep volume/cost modest; tune in the Sentry dashboard as needed.
    tracesSampleRate: 0.1,
    // Don't send PII (the app handles client names/emails).
    sendDefaultPii: false,
    // Errors, transactions, their spans (and spans sent alone), breadcrumbs.
    beforeSend: (event) => scrubGuestLinks(event),
    beforeSendTransaction: (event) => scrubGuestLinks(event),
    beforeSendSpan: (span) => scrubGuestLinks(span),
    beforeBreadcrumb: (crumb) => scrubGuestLinks(crumb),
  });
}

// Sprint 60.Y (board: Majors) — explicit capture for otherwise-swallowed catches,
// so support can answer "why didn't it save?". Tags context (where, online state,
// queue depth). No-op (console only) when no DSN. Telemetry must never throw.
export function captureError(err, context = {}) {
  try {
    if (SEND) {
      const { tags, ...extra } = context;
      Sentry.captureException(err instanceof Error ? err : new Error(String(err)), { extra, ...(tags ? { tags } : {}) });
    }
    if (process.env.NODE_ENV !== 'production') console.warn('[captureError]', context.where || '', err, context);
  } catch (e) { /* never throw from telemetry */ }
}

export { Sentry };

import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import ErrorBoundary from './ErrorBoundary.jsx';
import { applyStudioMatte } from './theme.js';
import { applyPaletteAB } from './paletteAB.js';
import { initSentry, captureError } from '@app/lib/sentry';
import { pruneBackupExcess } from '@app/lib/customEventStore';
import { BUILD } from './BuildLine.jsx';
import './styles.css';

// Which commit is loaded, readable from the console after a deploy
// (owner, 11/21/2026). The same value as <meta name="ngw-build">.
window.__BUILD__ = BUILD;

// ?vendor=TOKEN is a PUBLIC vendor brief — VB2 short code or legacy base64
// snapshot — and it renders HERE, in its own chunk (VendorBriefV2.jsx), the
// way ?rsvp= renders InviteV2. Until 11/13/2026 this file redirected it one
// directory up to the frozen CRA shell's page (App.js, A1 freeze, scheduled
// for deletion); that page stays in App.js untouched, reachable again only by
// reverting this routing. A vendor's link must never answer with a host shell.
// ── THE OFFLINE SHELL (host ruling 2026-09-27) ─────────────────────────────
// Registered LAST, after the app has mounted, so a worker can never be on the
// critical path of a first paint. Everything about why this exists — and the
// two boards that banned its predecessor — is in src/offline/ and in
// docs/audits/2026-08-16_OFFLINE_SHELL_BOARD.md.
//
// The escape hatch is a URL a host can be read over the phone:
//   <site>/hostv2/?nosw=1   turns it off on that device and keeps it off.
import { registerOfflineShell } from './offline/register';
import { watchLayoutViewport } from './layoutViewport.js';
import { watchKeyboardSight } from './keyboardSight.js';
import './neuScreenName.js';
import { watchFocusRingEdge } from './focusRingEdge.js';

// A VENDOR IS NEVER GIVEN A WORKER. That was true by redirect (a synchronous
// replace() pre-empted the `load` listener below); now that the brief renders
// in this bundle it is true by this flag, read before the registration at the
// foot of the file. A vendor opens one emailed link once — installing an
// offline shell for an app they are not using is cost with no return.
// test/offlineShell.test.mjs pins it.
const vendorToken = (() => {
  try { const t = new URLSearchParams(window.location.search).get('vendor'); return t && t.trim() ? t : null; } catch { return null; }
})();
// ?helper=CODE is a host's helper opening their job (helper link, 11/15/2026):
// a public page in its own chunk, exactly like ?vendor=, and given no worker
// for the same reason.
const helperCode = (() => {
  try { const t = new URLSearchParams(window.location.search).get('helper'); return t && t.trim() ? t.trim() : null; } catch { return null; }
})();
// ?family=CODE is the READ-ONLY family link (owner, 11/16/2026): the plan to
// look at, never to change. Its own chunk and no worker, like ?helper=.
const familyCode = (() => {
  try { const t = new URLSearchParams(window.location.search).get('family'); return t && t.trim() ? t.trim() : null; } catch { return null; }
})();

// ERROR REPORTING ON THE SHELL THAT ACTUALLY SHIPS (2026-08-07).
// Sentry was wired in src/index.js — the FROZEN CRA host — and never here, so
// every crash in the live hostv2 shell went to the user's console and nowhere
// else. initSentry no-ops unless REACT_APP_SENTRY_DSN is set AND the build is
// production, so local dev and the public demo stay silent.
initSentry();

// Studio Matte doctrine tokens land on :root before first paint.
applyStudioMatte();

// One-time, before first paint: cut the saved copies already on this device to
// the caps (docs/audits/2026-12-14_BACKUP_CAP.md). Backup keys only; never throws.
try { pruneBackupExcess(); } catch { /* never block a first paint */ }
// PALETTE A/B REVIEW INSTRUMENT — no-op unless ?palette=warm. Overrides a few
// surface/accent custom properties AFTER the production tokens so the two
// variants can be photographed on identical composition and content. Production
// doctrine (src/theme/palette.js) is untouched. See paletteAB.js.
// Static import, not a top-level await: the build targets chrome87 and TLA is
// not available there. The module is a few hundred bytes and is inert without
// the flag, so there is nothing to defer.
try {
  applyPaletteAB((() => {
    try {
      const q = new URLSearchParams(window.location.search).get('theme');
      if (q === 'light' || q === 'dark') return q;
      return localStorage.getItem('ngw-theme') === 'light' ? 'light' : 'dark';
    } catch (_) { return 'dark'; }
  })());
} catch (_) { /* review-only: never block boot */ }

// Fit the fixed 393×852 phone frame to the window without distorting its shape.
function fitPhone() {
  const fit = Math.min(1, (window.innerHeight - 52) / 852);
  document.documentElement.style.setProperty('--fit', fit.toFixed(4));
}
window.addEventListener('resize', fitPhone);
fitPhone();

// An iPad turned mid-session can keep the old layout width (#236); see
// layoutViewport.js. Writes nothing on any screen where the widths agree.
try { watchLayoutViewport(); } catch (_) { /* never block boot */ }
// The field being typed in stays above the keyboard, on every page this file mounts; see keyboardSight.js.
try { watchKeyboardSight(); } catch (_) { /* never block boot */ }
try { watchFocusRingEdge(); } catch (_) { /* never block boot */ }

// ?rsvp=CODE is the PUBLIC self-RSVP invite (same mechanic as the original
// app) — guests get the invite page, never the host shell.
const rsvpCode = (() => {
  try { return new URLSearchParams(window.location.search).get('rsvp'); } catch { return null; }
})();

// ?invite-preview=PLAN_ID (owner, 11/26/2026: "start the invite preview"): the
// guest's own invite page for a plan saved in THIS browser, in preview mode —
// nothing fetched, sent, counted or stored. The Guests kit's Your invite frames it, so
// the host sees exactly what a guest opens without a copy of the page.
const invitePreviewId = (() => {
  try { return new URLSearchParams(window.location.search).get('invite-preview'); } catch { return null; }
})();
// &edit=1: the depth look's card editor draws the card alone, its face (InviteV2 previewEdit).
const invitePreviewEdit = (() => {
  try { return new URLSearchParams(window.location.search).get('edit') || false; } catch { return false; }   // '1': the card and its sockets; 'card': the card alone
})();
const planInThisBrowser = (id) => {
  try {
    const list = JSON.parse(localStorage.getItem('ngw-hostv2-custom-events') || '[]');
    return (Array.isArray(list) ? list : []).find((e) => e && String(e.id) === String(id)) || null;
  } catch { return null; }
};

// The plan the framing page has open (src/guestsKit/InvitePreview.jsx hands it
// over): a plan from her account, a sync or the samples is open in front of her
// but not in the saved list above. Copied across, so nothing here holds the
// parent's objects. Null when opened on its own or across origins.
const planFromTheFramingPage = (id) => {
  try {
    if (window.parent === window) return null;
    const handed = window.parent.__ngwInvitePreviewPlans;
    const p = handed && handed[String(id)];
    return p ? JSON.parse(JSON.stringify(p)) : null;
  } catch { return null; }
};

// Her photo's version, as the photo row saved it on her profile (null: none).
const hostPhotoInThisBrowser = () => {
  try { return (JSON.parse(localStorage.getItem('ngw-profile')) || {}).hostPhoto || null; } catch { return null; }
};

// Code-split: load ONLY the surface this URL needs. A guest on ?rsvp=CODE gets
// the invite chunk; the ~8,500-line host shell is never downloaded for them.
// Each branch dynamic-imports its own component, so they land in separate chunks.
{
  const root = createRoot(document.getElementById('root'));
  const mount = (el) => root.render(<ErrorBoundary>{el}</ErrorBoundary>);
  // ?demo=lodging is the REIMAGINED where-everyone-stays cockpit, running beside
  // the live sheet on the same real event out of localStorage. It is a real
  // behavioural change to the surface every destination host uses, so it gets
  // driven and judged here before it replaces anything. Its own chunk: a host
  // who never asks for it never downloads it.
  const demo = (() => {
    try { return new URLSearchParams(window.location.search).get('demo'); } catch { return null; }
  })();
  const load = vendorToken
    ? import('./VendorBriefV2.jsx').then(m => <m.default token={vendorToken} />)
    : helperCode
    ? import('./HelperLinkV2.jsx').then(m => <m.default code={helperCode} />)
    : familyCode
    ? import('./FamilyViewV2.jsx').then(m => <m.default code={familyCode} />)
    : invitePreviewId
    ? Promise.all([import('./InviteV2.jsx'), import('./HostPhotoRow.jsx')]).then(([m, photo]) => {
      const plan = planFromTheFramingPage(invitePreviewId) || planInThisBrowser(invitePreviewId);
      if (!plan) return <p className="grounding">That plan isn’t saved in this browser, so there’s nothing to preview.</p>;
      // HER PHOTO IN THE PREVIEW (owner report 12/1/2026: the preview showed
      // her initial where her photo belongs). The photo row saves one thing,
      // the version on her profile (ngw-profile.hostPhoto); the preview reads
      // that same version and fetches it as her own photo, exactly as the row
      // and the old Invite page sheet do. When the row saves a new photo while
      // this frame is open, the storage event brings the new version in.
      function InvitePreviewWithPhoto() {
        const [version, setVersion] = useState(hostPhotoInThisBrowser);
        useEffect(() => {
          const onStorage = (e) => { if (!e || e.key === null || e.key === 'ngw-profile') setVersion(hostPhotoInThisBrowser()); };
          window.addEventListener('storage', onStorage);
          return () => window.removeEventListener('storage', onStorage);
        }, []);
        const url = photo.useMyHostPhoto(version);
        return <m.default code={plan.rsvpCode || plan.id} preview={plan} previewPhotoUrl={url} previewEdit={invitePreviewEdit} />;
      }
      return <InvitePreviewWithPhoto />;
    })
    : rsvpCode
    ? import('./InviteV2.jsx').then(m => <m.default code={rsvpCode} />)
    : demo === 'lodging'
      ? import('./LodgingCockpit.jsx').then(m => <m.default />)
      : import('./HostShellV2.jsx').then(m => <m.default />);
  // THE COCKPIT'S WAY BACK, IN PLACE (dead-ends audit F4): the stay cockpit is its own page, and leaving it reloaded
  // the whole app and replayed the splash. This swaps the shell in under the same root, same session, with the
  // address cleaned of ?demo; that page's first paint drew no splash, so none plays. Returns true when it took over.
  if (demo === 'lodging') {
    window.__ngwEnterShell = () => {
      try {
        const u = new URL(window.location.href);
        u.searchParams.delete('demo'); u.searchParams.delete('focus');
        window.history.pushState(null, '', u.pathname + u.search + u.hash);
        // The shell seeds its state from CUSTOM_EVENTS_AT_LOAD, read when the app started. Edits made on the stay page since
        // then (the answer to "is anyone traveling in?", a typed town) would be written over by that stale copy: refresh it
        // in place from the store first.
        import('./eventPool.js').then((pool) => {
          try { const fresh = pool.loadCustomEvents() || []; pool.CUSTOM_EVENTS_AT_LOAD.splice(0, pool.CUSTOM_EVENTS_AT_LOAD.length, ...fresh); } catch { /* the shell falls back to what it had */ }
        }).catch(() => {}).then(() => import('./HostShellV2.jsx')).then((m) => mount(<m.default />));
        return true;
      } catch { return false; }
    };
  }
  load.then(mount).catch((err) => {
    // A chunk that fails to load must say so, not hang on a blank frame — and
    // it must be reported, because a host who sees this sees a dead app.
    captureError(err, { where: 'main.chunkLoad', rsvp: Boolean(rsvpCode), vendor: Boolean(vendorToken), helper: Boolean(helperCode), family: Boolean(familyCode), demo });
    mount(<div data-app-failed="load" style={{ padding: 24, fontFamily: 'system-ui', color: '#9aa7b2' }}>Couldn’t load — please refresh.</div>);
  });
}

// After mount, and never awaited: a failed or slow registration must not be
// able to delay or break the app the host already has.
if (typeof window !== 'undefined' && !vendorToken && !helperCode && !familyCode) {
  window.addEventListener('load', () => {
    registerOfflineShell(
      new URL('sw.js', document.baseURI).href,
      window.location,
      // A newer shell is installed and waiting for the next load. The shell
      // says so itself rather than us documenting the two-load rule and
      // hoping a host reads it.
      () => window.dispatchEvent(new Event('ngw-shell-update-waiting')),
    ).catch(() => {});
  });
}

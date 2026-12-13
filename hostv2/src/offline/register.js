// ─── REGISTERING IT, AND BEING ABLE TO TAKE IT BACK ────────────────────────
//
// READ THIS FIRST: docs/audits/2026-08-16_OFFLINE_SHELL_BOARD.md — two boards
// banned a service worker here and a third lifted the ban on 2026-09-27 with
// named conditions. The whole decision, including what is still owed, lives
// there. This file is one of its three conditions.
//
// TO TURN IT OFF ON A DEVICE:  <site>/hostv2/?nosw=1
// TO TURN IT OFF FOR EVERYONE: publish `sw-kill.txt` containing "kill" at the
//                              site root. Every installed worker removes
//                              itself on its next activation, with no action
//                              from any host.
//
// RECOVERY TAKES TWO PAGE LOADS, not one, and that is by design. There is no
// skipWaiting, so a new worker installs on one load and activates on the
// next — a host who opens the app once a week is a week behind. The kill
// file is therefore the PATCH path, not an emergency-only lever.
//
// The second and third of the 2026-08-16 board's conditions live here: a
// tested update path, and a kill switch that works from OUTSIDE the worker.
//
// A kill switch inside the worker is not enough on its own. If the worker
// itself is broken the code that would disable it may never run. So there
// are two, and they are independent:
//
//   1. IN THE PAGE, before anything is registered. `?nosw=1` unregisters
//      every worker and clears every cache, on a URL a host can be given
//      over the phone. It runs from the network-loaded page, so it works
//      even if the worker is serving a broken shell — because navigation is
//      network-first, a host with signal always gets the live page.
//   2. IN THE WORKER, on activate, against sw-kill.txt at the site root.
//      That one needs no host action at all: publish one file and every
//      installed worker removes itself on its next activation.
//
// AND IT DOES NOT REGISTER AT ALL unless the page was served over https or
// from localhost, because a worker cannot install anywhere else and the
// attempt only produces console noise in dev.
import { markSignal } from './lastSignal';

const KILLED_KEY = 'ngw-sw-killed';

// Tell a worker to stop touching caches, and wait for it to say so (or 1 s).
function tellWorkerToStop(w) {
  return new Promise((resolve) => {
    try {
      const ch = new MessageChannel();
      const t = setTimeout(resolve, 1000);
      ch.port1.onmessage = () => { clearTimeout(t); resolve(); };
      w.postMessage({ type: 'ngw-kill' }, [ch.port2]);
    } catch (_) { resolve(); }
  });
}

/** Tear down every worker and cache this origin has. Safe to call twice. */
export async function disableOfflineShell() {
  try { localStorage.setItem(KILLED_KEY, '1'); } catch (_) { /* no storage */ }
  try {
    const regs = await navigator.serviceWorker.getRegistrations();
    // FIRST every worker stops (11/16/2026): an unregistered worker still serves
    // this open page, and without this it re-created the cache after the delete.
    const workers = new Set([navigator.serviceWorker.controller,
      ...regs.flatMap((r) => [r.active, r.waiting, r.installing])].filter(Boolean));
    await Promise.all([...workers].map(tellWorkerToStop));
    await Promise.all(regs.map((r) => r.unregister()));
  } catch (_) { /* nothing registered */ }
  try {
    const sweep = async () => {
      const keys = await caches.keys();
      await Promise.all(keys.map((k) => caches.delete(k)));
      return keys.length;
    };
    await sweep();
    // THEN SWEEP UNTIL IT STAYS CLEAN (11/16/2026). The worker can start nothing
    // new once it has been told, but a request it took BEFORE the kill (this
    // runs on 'load', after the page's own files) can still open its cache
    // after the delete above: cache storage does not order the worker's open
    // against this page's delete. Measured: an empty cache back 300-450 ms
    // later. Two clean looks in a row, 250 ms apart, at most ~1.5 s.
    for (let i = 0, clean = 0; i < 6 && clean < 2; i += 1) {
      await new Promise((r) => setTimeout(r, 250));
      clean = (await sweep()) === 0 ? clean + 1 : 0;
    }
  } catch (_) { /* no cache api */ }
  // When the kill finished, for anyone (a support check, the e2e) who needs to
  // know it is over rather than guess with a timer.
  try { sessionStorage.setItem('ngw-sw-kill-done', String(Date.now())); } catch (_) { /* no storage */ }
}

/** Has a host (or we) disabled it on this device? */
export function offlineShellKilled() {
  try { return localStorage.getItem(KILLED_KEY) === '1'; } catch (_) { return false; }
}

/**
 * Tell the page when a new worker is INSTALLED BUT NOT YET IN CHARGE.
 *
 * This exists because recovery takes two page loads and a host cannot be
 * expected to know that. Without it the only honest host-facing statement
 * would be a permanent "updates arrive eventually", which is not a statement
 * at all. With it the app can say "close this and open it again" exactly when
 * that sentence is true and never when it is not.
 *
 * It fires only when a controller ALREADY EXISTS. On a first install the new
 * worker is not replacing anything a host is looking at, so there is nothing
 * to tell them.
 */
function watchForWaitingWorker(reg, onUpdateWaiting) {
  if (typeof onUpdateWaiting !== 'function') return;
  const announce = () => {
    // No controller = first install = nothing is being replaced.
    if (!navigator.serviceWorker.controller) return;
    onUpdateWaiting();
  };
  if (reg.waiting) announce();
  reg.addEventListener('updatefound', () => {
    const next = reg.installing;
    if (!next) return;
    next.addEventListener('statechange', () => {
      if (next.state === 'installed') announce();
    });
  });
}

/**
 * "Update now": ask the waiting worker to take over, reload when it has.
 *
 * A bare reload does not do this. The worker has no skipWaiting of its own, so
 * a reload left the new worker waiting, and the host tapped again and again
 * (measured in Chromium, 12/12/2026: four reloads, still waiting). The reload
 * waits for the worker to be in charge, or for `timeoutMs`, so a worker that
 * never answers cannot strand the button; it fires once either way.
 * @returns {Promise<'activating'|'reloaded'>}
 */
export async function applyWaitingUpdate({ timeoutMs = 3000, reload = () => window.location.reload() } = {}) {
  const go = (() => { let done = false; return () => { if (done) return; done = true; try { reload(); } catch (_) { /* nothing to do */ } }; })();
  try {
    const sw = typeof navigator !== 'undefined' && navigator.serviceWorker;
    const reg = sw && (await sw.getRegistration());
    const waiting = reg && reg.waiting;
    if (!waiting) { go(); return 'reloaded'; }
    sw.addEventListener('controllerchange', go, { once: true });
    setTimeout(go, timeoutMs);
    waiting.postMessage({ type: 'ngw-skip-waiting' });
    return 'activating';
  } catch (_) {
    go();
    return 'reloaded';
  }
}

/**
 * @param {string} swUrl  where the built worker lives
 * @param {Location} loc
 * @param {() => void} [onUpdateWaiting]  called when a newer shell is installed
 *                                        and waiting for the next page load
 * @returns {Promise<'registered'|'killed'|'unsupported'|'skipped'>}
 */
export async function registerOfflineShell(swUrl, loc = window.location, onUpdateWaiting) {
  // This load reached the page over the network, which is the only thing
  // "last signal" ever means. Recorded BEFORE any early return so a host who
  // has killed the worker still gets an honest timestamp.
  markSignal();

  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return 'unsupported';

  // THE PAGE-SIDE KILL SWITCH, and it runs before registration on purpose.
  if (/[?&]nosw=1\b/.test(loc.search || '')) {
    await disableOfflineShell();
    return 'killed';
  }
  if (offlineShellKilled()) {
    await disableOfflineShell();     // idempotent; also cleans a later install
    return 'killed';
  }

  const secure = loc.protocol === 'https:' || loc.hostname === 'localhost' || loc.hostname === '127.0.0.1';
  if (!secure) return 'skipped';

  try {
    const reg = await navigator.serviceWorker.register(swUrl);
    watchForWaitingWorker(reg, onUpdateWaiting);
    return 'registered';
  } catch (_) {
    // A failed registration is not an error a host should ever see. They get
    // the app they already had.
    return 'skipped';
  }
}

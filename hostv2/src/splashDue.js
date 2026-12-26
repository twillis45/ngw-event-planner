// ─── WHEN THE SPLASH PLAYS, ONE RULE (owner 12/26/2026, "Use Opus rule") ──────────────────────────────────────
// Once a browser session, and never on a day of the event she would land on. Asked ONCE, by the first paint's script
// (splashBoot.js); the app reads what that drew (splashDrawn) and never asks again, so the two cannot disagree: not at midnight,
// not when an alert's link has left the address by the time the app draws, not when the script did not arrive (no cover then).
import { isDuringEvent } from '@app/lib/dates';
import { LS_CUSTOMS } from '@app/lib/customEventStore';
import { readEventLink } from '@app/lib/eventLink';
import { LS_LAST_EVENT, LS_ACCOUNT_EVENTS } from './storageKeys.js';

export const SPLASH_SHOWN_KEY = 'ngw-splash-shown';
export const SPLASH_ATTR = 'data-spl';   // on <html>: the first paint drew the splash (src/splash.js styles it)

export function splashDue(win, now = new Date()) {
  // ?splashhold is the design-review address: it always shows the cover, and holds it.
  if (new URLSearchParams(win.location.search).has('splashhold')) return true;
  try { if (win.sessionStorage.getItem(SPLASH_SHOWN_KEY)) return false; } catch { /* no storage: it plays */ }
  try {
    const plans = [LS_CUSTOMS, LS_ACCOUNT_EVENTS].flatMap((k) => { try { return JSON.parse(win.localStorage.getItem(k)) || []; } catch { return []; } });
    const own = (id) => id && plans.find((e) => e && e.id === id);
    const event = own(readEventLink(win.location.href).id) || own(win.localStorage.getItem(LS_LAST_EVENT));
    return !(event && isDuringEvent(event, now));
  } catch { return true; }
}

export const splashDrawn = (win) => win.document.documentElement.hasAttribute(SPLASH_ATTR);

// The app's cover has started. The mark leaves the page too, so an app that starts again in it (a crash screen's retry) shows no
// second cover, storage or not.
export const markSplashShown = (win) => {
  win.document.documentElement.removeAttribute(SPLASH_ATTR);
  try { win.sessionStorage.setItem(SPLASH_SHOWN_KEY, '1'); } catch { /* private mode: it may play again on the next load */ }
};

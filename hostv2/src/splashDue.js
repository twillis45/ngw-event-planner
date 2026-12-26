// ─── WHEN THE SPLASH PLAYS, ONE RULE (owner 12/26/2026, "Use Opus rule") ──────────────────────────────────────
// Once a browser session, and never on a day of the event she would land on. Read by the first paint's script (splashBoot.js,
// so a reload or the day itself draws no cover) and by the app. The session flag is set when the app's cover starts.
import { isDuringEvent } from '@app/lib/dates';
import { LS_CUSTOMS } from '@app/lib/customEventStore';
import { LS_LAST_EVENT } from './storageKeys.js';

export const SPLASH_SHOWN_KEY = 'ngw-splash-shown';

export function splashDue(win, now = new Date()) {
  // ?splashhold is the design-review address: it always shows the cover, and holds it.
  if (new URLSearchParams(win.location.search).has('splashhold')) return true;
  try { if (win.sessionStorage.getItem(SPLASH_SHOWN_KEY)) return false; } catch { /* no storage: it plays */ }
  try {
    const id = win.localStorage.getItem(LS_LAST_EVENT);
    const event = (JSON.parse(win.localStorage.getItem(LS_CUSTOMS)) || []).find((e) => e && e.id === id);
    return !(event && isDuringEvent(event, now));
  } catch { return true; }
}

export const markSplashShown = (win) => {
  try { win.sessionStorage.setItem(SPLASH_SHOWN_KEY, '1'); } catch { /* private mode: it may play again */ }
};

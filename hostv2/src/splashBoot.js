// The first paint's one script, bundled by vite.config.js into splash-boot-<hash>.js (a file, because the content security policy
// refuses inline script): is this the host's address, which theme did this browser save, and is the splash due (splashDue.js).
import { color } from './neuTokens.json';
import { THEME_KEY } from './storageKeys.js';
import { splashDue, SPLASH_ATTR } from './splashDue.js';

// Addresses that are a guest's or a helper's page, or the stay cockpit: no splash, the plain loading dot stays (main.jsx routes them).
const NOT_THE_HOST = ['rsvp', 'vendor', 'helper', 'family', 'invite-preview'];

export function splashBoot(win, now) {
  try {
    const q = new URLSearchParams(win.location.search);
    if (NOT_THE_HOST.some((k) => q.get(k)) || q.get('demo') === 'lodging') return;
    let t = q.get('theme');
    if (t !== 'light' && t !== 'dark') { try { t = win.localStorage.getItem(THEME_KEY); } catch { /* dark */ } }
    t = t === 'light' ? 'light' : 'dark';
    const d = win.document.documentElement;
    d.setAttribute('data-spl-theme', t);
    const m = win.document.querySelector('meta[name="theme-color"]');
    if (m) m.setAttribute('content', color[t].page);
    if (splashDue(win, now)) d.setAttribute(SPLASH_ATTR, '');
  } catch { /* the plain loading dot stays */ }
}

// ─── WHICH DESIGN, ONE READER (owner 12/30/2026) ────────────────────────────
// The new design is the default for every host. Two things decide it:
//   1. the link: ?neu=1 or ?neu=0 always wins;
//   2. else the build: on, unless it was built with REACT_APP_NEW_DESIGN=off
//      (turning it off is a redeploy; no code change).
// A sign-in that leaves the page carries the link's choice back (withDesignChoice).
const PARAM = 'neu';

/** The link's own choice: '1', '0', or null when it makes none. */
export function designChoice(search) {
  try {
    const v = new URLSearchParams(search || '').get(PARAM);
    return v === '1' || v === '0' ? v : null;
  } catch { return null; }
}

/** True when this page draws the new design. */
export function newDesignOn(search) {
  const choice = designChoice(search);
  return choice ? choice === '1' : process.env.REACT_APP_NEW_DESIGN !== 'off';
}

/** `url` with this page's design choice on it, so returning there keeps it. */
export function withDesignChoice(url, search = window.location.search) {
  const choice = designChoice(search);
  if (!choice) return url;
  const u = new URL(url);
  u.searchParams.set(PARAM, choice);
  return u.href;
}

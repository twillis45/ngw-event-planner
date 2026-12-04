// Preload for the standard set after #417 (option a, parent 12/4/2026): every hostv2 page a script opens gets
// &shell=old&parts=old, the opt-out path kept one release, so the old-shell scripts stay comparable to aa7f9e28.
// Use: NODE_OPTIONS="--require ./livecheck/oldpath-shim.cjs" node livecheck/<script>.cjs ...
// Only page.goto is rewritten (the app keeps the query on its own navigations). The RSVP page (?rsvp=) is left alone.
const pw = require('playwright');
const FLAGS = process.env.OLDPATH_FLAGS || 'shell=old&parts=old';
const fix = (url) => {
  try { if (typeof url !== 'string' || !/\/hostv[24]\//.test(url) || /[?&]rsvp=/.test(url)) return url;
    const u = new URL(url); for (const kv of FLAGS.split('&')) { const [k, v] = kv.split('='); if (!u.searchParams.has(k)) u.searchParams.set(k, v); } return u.toString(); } catch { return url; }
};
const wrapPage = (p) => { if (!p || p.__oldpath) return p; const g = p.goto.bind(p); p.goto = (url, o) => g(fix(url), o); p.__oldpath = true; return p; };
const wrapCtx = (c) => { if (!c || c.__oldpath) return c; const np = c.newPage.bind(c); c.newPage = async (...a) => wrapPage(await np(...a)); c.on('page', wrapPage); c.__oldpath = true; return c; };
const wrapBrowser = (b) => { const nc = b.newContext.bind(b); b.newContext = async (...a) => wrapCtx(await nc(...a)); const np = b.newPage.bind(b); b.newPage = async (...a) => wrapPage(await np(...a)); return b; };
for (const t of ['chromium', 'firefox', 'webkit']) { const bt = pw[t]; if (!bt) continue; const l = bt.launch.bind(bt); bt.launch = async (...a) => wrapBrowser(await l(...a));
  const lp = bt.launchPersistentContext && bt.launchPersistentContext.bind(bt); if (lp) bt.launchPersistentContext = async (...a) => wrapCtx(await lp(...a)); }

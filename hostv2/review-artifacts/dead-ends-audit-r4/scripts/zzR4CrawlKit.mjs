// ─── DEAD-ENDS CRAWLER KIT (independent audit 12/14/2026) ────────────────────
// Read-only on product code. Drives the BUILT app (e2e bundle) in a real browser, finds every visible interactive element on a screen,
// activates each one, and records before/after: url, top-layer title, open layers, scroll, focus, DOM text hash, storage hash, console
// errors, network, popups. Classifies against the owner's seven definitions (see the audit doc).
// NEVER activates a purchase / send / delete / sign-out style control: SKIP below. Never leaves localhost (every other host is answered
// with an empty 200 or aborted, and logged).
import { createHash } from 'node:crypto';

export const VP = {
  d1440: { name: '1440x900', w: 1440, h: 900, touch: false },
  t1180: { name: '1180x820 touch', w: 1180, h: 820, touch: true },
  t820: { name: '820x1180 touch', w: 820, h: 1180, touch: true },
  p390: { name: '390x844 touch', w: 390, h: 844, touch: true, mobile: true },
  l844: { name: '844x390 sideways touch', w: 844, h: 390, touch: true, mobile: true },
};

// Controls this audit refuses to activate (owner: the app is billing-live on production; run only against the local e2e build, and never press a
// final purchase / confirm-charge / send / delete). Matched against the control's accessible name and its href.
export const SKIP = /\b(pay now|pay \$|pay with|buy|purchase|checkout|check out|place order|charge|subscribe|upgrade|get the (one-event )?pass|get (the|your) pass|unlock|send( now| it| the| to| invites?| reminders?| nudges?| updates?| a reminder| messages?| text| email)?\b|text (them|everyone|all)|email (them|everyone|all)|invite (them|everyone|all)|delete|erase|wipe|sign ?out|log ?out|remove|discard|reset|start over|clear (all|everything|the)|cancel (my|the|this) (plan|event|pass|trip)|refund|mark (it )?as paid|mark paid|hold to|confirm (and|&) (pay|book|send)|book (it|now|this)|reserve now|donate)\b/i;
export const EXTERNAL = /^(mailto:|tel:|sms:|webcal:|https?:\/\/(?!127\.0\.0\.1|localhost))/i;

export const sha = (s) => createHash('sha1').update(String(s)).digest('hex').slice(0, 10);

// One recorder per page: console errors, page errors, requests that are not static assets, popups, dialogs, downloads.
export const recorder = (page) => {
  const r = { errors: [], reqs: [], popups: [], dialogs: [], downloads: [], blocked: [], expected401: [] };
  page.on('console', (m) => { if (m.type() === 'error') { const t = m.text(); if (/status of 401/.test(t)) { r.expected401.push(t.slice(0, 120)); return; } if (!/Failed to load resource.*(e2e-mock|invalid)|net::ERR_(NAME_NOT_RESOLVED|BLOCKED|FAILED)/i.test(t)) r.errors.push(t.slice(0, 240)); else r.blocked.push(t.slice(0, 120)); } });
  page.on('pageerror', (e) => r.errors.push('PAGEERROR ' + String(e.message || e).slice(0, 240)));
  page.on('request', (q) => { const t = q.resourceType(); if (['fetch', 'xhr', 'websocket', 'eventsource', 'ping'].includes(t) || (t === 'document' && q.isNavigationRequest())) r.reqs.push(q.method() + ' ' + q.url().replace(/\?.*$/, '').slice(0, 140)); });
  page.on('popup', (p) => { r.popups.push(p.url().slice(0, 140)); p.close().catch(() => {}); });
  page.on('dialog', (d) => { r.dialogs.push(d.type() + ': ' + d.message().slice(0, 80)); d.dismiss().catch(() => {}); });
  page.on('download', (d) => r.downloads.push(d.suggestedFilename()));
  return r;
};
export const mark = (r) => ({ e: r.errors.length, q: r.reqs.length, p: r.popups.length, d: r.dialogs.length, dl: r.downloads.length });
export const since = (r, m) => ({ errors: r.errors.slice(m.e), reqs: r.reqs.slice(m.q), popups: r.popups.slice(m.p), dialogs: r.dialogs.slice(m.d), downloads: r.downloads.slice(m.dl) });

export const newCtx = async (browser, vp, { base } = {}) => {
  const ctx = await browser.newContext({ viewport: { width: vp.w, height: vp.h }, hasTouch: !!vp.touch, isMobile: !!vp.mobile, deviceScaleFactor: vp.touch ? 2 : 1, baseURL: base });
  // Nothing leaves the machine: the fake API host answers an empty 200; every other non-local host is blocked (and shows in the log).
  await ctx.route((u) => !/^(127\.0\.0\.1|localhost)$/.test(u.hostname), (route) => {
    const u = route.request().url();
    if (/e2e-mock\.invalid|passgate-mock|rsvpsync-mock|synctest|supabase\.co/.test(u)) return route.fulfill({ status: 200, json: { ok: true } });
    return route.abort('blockedbyclient');
  });
  const page = await ctx.newPage();
  return { ctx, page, rec: recorder(page) };
};

export const seed = async (page, ev, { clock = '2027-04-20T10:00:00', theme = 'dark', calm = false } = {}) => {
  if (clock) await page.clock.setFixedTime(new Date(clock));
  await page.addInitScript(([e, th, calm]) => {
    if (sessionStorage.getItem('zz-seeded')) return; sessionStorage.setItem('zz-seeded', '1'); if (!calm) sessionStorage.setItem('ngw-neu-calm-seen', '1');
    if (e) { localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id); }
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
    localStorage.setItem('ngw-analytics-notice-seen', '1'); localStorage.setItem('ngw-theme', th);
  }, [ev, theme, calm]);
};

// ── IN-PAGE: everything is one function so it can be injected as a string and reused by snapshot and listing ──
const IN_PAGE = `(() => {
  const seen = (e) => { const r = e.getBoundingClientRect(); if (!(r.width > 0 && r.height > 0)) return false; const cs = getComputedStyle(e); if (cs.visibility === 'hidden' || cs.display === 'none' || +cs.opacity < 0.02) return false; for (let p = e; p && p !== document.body; p = p.parentElement) { const c = getComputedStyle(p); if (c.display === 'none' || c.visibility === 'hidden' || p.hasAttribute('hidden') || p.getAttribute('aria-hidden') === 'true' && false) return false; } return true; };
  const onScreen = (e) => { const r = e.getBoundingClientRect(); return !(r.bottom <= 0 || r.top >= innerHeight || r.right <= 0 || r.left >= innerWidth); };
  const txt = (e) => (e.innerText || e.textContent || '').replace(/\\s+/g, ' ').trim();
  const nameOf = (e) => { const lb = e.getAttribute('aria-labelledby'); let n = e.getAttribute('aria-label') || (lb && lb.split(/\\s+/).map((i) => { const x = document.getElementById(i); return x ? txt(x) : ''; }).join(' ').trim()) || txt(e) || e.getAttribute('title') || e.getAttribute('alt') || e.getAttribute('placeholder') || (e.querySelector('img[alt]') || {}).alt || (e.querySelector('svg title') || {}).textContent || e.value || ''; return String(n).replace(/\\s+/g, ' ').trim().slice(0, 90); };
  const LAYER = '.sheet, [role="dialog"], [aria-modal="true"], [data-parts-kit], [data-guests-kit], [data-palette], [data-search-palette], .palette, [data-shell-menu-open], .events-sheet, [data-neu-calm]';
  const layers = () => [...document.querySelectorAll(LAYER)].filter((e) => seen(e) && !e.hasAttribute('data-under'));
  const topLayer = () => { const l = layers().filter((e) => !layers().some((o) => o !== e && e.contains(o))); return l.length ? l[l.length - 1] : null; };
  const titleOf = (root) => { const t = root && (root.querySelector('#sheet-title, [data-sheet-title], h1, h2, .sheet-t, [class*="-title"]')); return t ? txt(t).slice(0, 80) : ''; };
  const paneTitle = () => { const t = [...document.querySelectorAll('.shell-pane-t, [data-shell-pane-title]')].find(seen); return t ? txt(t).slice(0, 60) : ''; };
  const placeOn = () => { const p = document.querySelector('[data-shell-place][aria-current="page"], [data-shell-tab].on, [data-shell-tab][aria-current="page"], [data-shell-tab][aria-selected="true"]'); return p ? (p.getAttribute('data-shell-place') || p.getAttribute('data-shell-tab')) : ''; };
  const scrollers = () => [...document.querySelectorAll('*')].filter((e) => e.scrollHeight > e.clientHeight + 4 && /(auto|scroll)/.test(getComputedStyle(e).overflowY) && e.clientHeight > 40);
  const scrollSum = () => Math.round(scrollY + scrollers().reduce((a, e) => a + e.scrollTop, 0));
  const sig = (a) => !a || a === document.body ? 'body' : a.tagName.toLowerCase() + (a.id ? '#' + a.id : '') + '[' + (a.getAttribute('aria-label') || txt(a).slice(0, 30) || a.getAttribute('name') || '') + ']' + '.' + String(a.className || '').split(/\\s+/).slice(0, 2).join('.');
  const states = () => ['aria-expanded', 'aria-pressed', 'aria-checked', 'aria-selected', 'aria-current', 'data-on', 'data-open'].map((k) => k + ':' + [...document.querySelectorAll('[' + k + ']')].map((e) => e.getAttribute(k)).join('')).join('|');
  const fields = () => [...document.querySelectorAll('input, select, textarea')].map((e) => (e.type === 'checkbox' || e.type === 'radio' ? e.checked : e.value)).join('~');
  const store = () => { try { return JSON.stringify(Object.entries(localStorage).filter(([k]) => !/clock|seen|splash|analytics|ts$/i.test(k)).sort()) + JSON.stringify(Object.entries(sessionStorage).filter(([k]) => !/zz-|seen/.test(k)).sort()); } catch { return ''; } };
  const chromeRoot = () => document.body;
  window.__zz = { seen, onScreen, txt, nameOf, layers, topLayer, titleOf, paneTitle, placeOn, scrollSum, sig, states, fields, store, scrollers };
  return true;
})()`;

export const inject = (page) => page.evaluate(IN_PAGE);

// The state a host can see and the state under it.
export const snap = async (page) => {
  await inject(page);
  return page.evaluate(() => {
    const z = window.__zz; const top = z.topLayer(); const a = document.activeElement;
    const root = top || document.body;
    const heads = [...root.querySelectorAll('h1, h2, h3, [role="heading"]')].filter(z.seen).slice(0, 4).map((h) => z.txt(h).slice(0, 60));
    const body = z.txt(root);
    const allHeads = [...document.querySelectorAll('h1, h2, h3, [role="heading"], .shell-pane-t, #sheet-title')].filter(z.seen).slice(0, 14).map((h) => z.txt(h).slice(0, 70));
    const h1 = (allHeads.find((x, i) => i < 14 && document.querySelectorAll('h1')[0] && z.txt(document.querySelectorAll('h1')[0]).startsWith(x.slice(0, 20))) || '').slice(0, 50);
    const kind = top ? (top.getAttribute('data-parts-kit') ? 'part:' + top.getAttribute('data-parts-kit') : top.hasAttribute('data-guests-kit') ? 'guests' : top.className && String(top.className).split(/\s+/)[0] || top.getAttribute('role') || 'layer') : 'screen';
    return {
      url: location.pathname.replace(/^.*\/hostv2\//, '/') + location.search + location.hash,
      place: z.placeOn(), pane: z.paneTitle(), layerKind: kind, layers: z.layers().length, title: top ? z.titleOf(top) : '', heads, allHeads, h1,
      scroll: z.scrollSum(), focus: z.sig(a), focusIn: !!a && a !== document.body && root.contains(a),
      text: body.length, textHash: body.slice(0, 4000), states: z.states(), fields: z.fields(), store: z.store(), doc: document.title,
      vw: innerWidth, vh: innerHeight, sw: document.documentElement.scrollWidth,
    };
  });
};
export const keyOf = (s) => (s.layerKind + '|' + (s.title || s.heads[0] || s.pane || '') + '|' + (s.layerKind !== 'screen' ? s.h1 : '') + '|' + s.place).toLowerCase();
export const diff = (a, b) => {
  const d = [];
  if (a.url !== b.url) d.push('url'); if (a.layers !== b.layers) d.push('layers'); if (keyOf(a) !== keyOf(b)) d.push('screen');
  if (Math.abs(a.scroll - b.scroll) > 4) d.push('scroll'); if (a.focus !== b.focus) d.push('focus');
  if (sha(a.textHash) !== sha(b.textHash)) d.push('text'); if (a.states !== b.states) d.push('states'); if (a.fields !== b.fields) d.push('fields'); if (a.store !== b.store) d.push('storage');
  return d;
};

// Every visible interactive element in the top layer (or the page), in document order, stamped data-zz so Playwright can hit it.
export const controls = async (page, { scope = 'top', pointer = true } = {}) => {
  await inject(page);
  return page.evaluate(([scope, pointer]) => {
    const z = window.__zz; const top = scope === 'top' ? z.topLayer() : null; const root = top || document.body;
    document.querySelectorAll('[data-zz]').forEach((e) => e.removeAttribute('data-zz'));
    const SEL = 'a[href], button, [role="button"], [role="tab"], [role="menuitem"], [role="option"], [role="link"], [role="switch"], [role="checkbox"], [role="radio"], summary, input:not([type="hidden"]), select, textarea, [tabindex]:not([tabindex="-1"]), [onclick]';
    const out = []; const seenEl = new Set();
    const add = (e, why) => { if (seenEl.has(e) || !z.seen(e) || e.closest('[inert]')) return; seenEl.add(e); const i = out.length; e.setAttribute('data-zz', String(i)); const r = e.getBoundingClientRect();
      out.push({ i, why, tag: e.tagName.toLowerCase(), role: e.getAttribute('role') || '', type: e.getAttribute('type') || '', name: z.nameOf(e) || '(unnamed)', href: e.getAttribute('href') || '', disabled: e.disabled === true || e.getAttribute('aria-disabled') === 'true', current: e.getAttribute('aria-current') === 'page' || e.getAttribute('aria-current') === 'true' || e.getAttribute('aria-selected') === 'true' || /\bon\b|\bis-focus\b/.test(String(e.className)) && !!e.closest('[data-shell-side]'),
        title: e.getAttribute('title') || '', describedby: !!e.getAttribute('aria-describedby'), cls: String(e.className || '').slice(0, 50), x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), onScreen: z.onScreen(e),
        near: (e.parentElement ? z.txt(e.parentElement) : '').slice(0, 160), chrome: !!e.closest('[data-shell-side], [data-shell-tabs], .srail, nav') && !top }); };
    root.querySelectorAll(SEL).forEach((e) => add(e, 'sel'));
    // Rows and tiles that LOOK tappable (cursor:pointer) but are not interactive elements: the only way a row has no destination.
    if (pointer) for (const e of root.querySelectorAll('*')) { if (seenEl.has(e) || !z.seen(e)) continue; const cs = getComputedStyle(e); if (cs.cursor !== 'pointer') continue; if (e.closest('a[href], button, [role="button"], summary, label, select')) continue; if (e.querySelector('a[href], button, [role="button"], input, select')) continue; add(e, 'pointer'); }
    return out;
  }, [scope, pointer]);
};

// Click it the way the device clicks (tap on touch, mouse on desktop). Returns how it ended.
export const press = async (page, c, vp) => {
  const loc = page.locator(`[data-zz="${c.i}"]`).first();
  try {
    if (vp.touch) await loc.tap({ timeout: 3500 }); else await loc.click({ timeout: 3500 });
    return { ok: true };
  } catch (e) {
    const m = String(e.message || e);
    let who = ''; if (/intercepts pointer events/.test(m)) who = await page.evaluate((i) => { const e = document.querySelector(`[data-zz="${i}"]`); if (!e) return 'gone'; const r = e.getBoundingClientRect(); const l = document.elementsFromPoint(r.x + r.width / 2, r.y + r.height / 2).slice(0, 4).map((x) => x.tagName.toLowerCase() + '.' + String(x.className).split(/\s+/)[0]); return JSON.stringify({ rect: [r.x, r.y, r.width, r.height].map(Math.round), stack: l, vp: [innerWidth, innerHeight] }); }, c.i).catch(() => '');
    const hit = (m.match(/<[^>\n]{0,140}>[^\n]{0,60}intercepts pointer events/) || [''])[0].slice(0, 200); return { ok: false, who, why: /intercepts pointer events/.test(m) ? 'obscured' : /not visible|outside of the viewport|detached|not stable/.test(m) ? 'unreachable' : 'error', msg: (hit || m.replace(/\x1b\[[0-9;]*m/g, '').split('\n').filter((l) => /waiting for|element|retrying|Timeout/.test(l)).slice(0, 5).join(' | ')).slice(0, 360) };
  }
};

export const settleBriefly = async (page, ms = 650) => { await page.waitForTimeout(ms); };

// What is owed when a control is activated. `changed` is the list of fields that differ.
export const classify = ({ c, before, after, net, ext }) => {
  const changed = diff(before, after);
  const moved = changed.length > 0 || net.reqs.length > 0 || net.popups.length > 0 || net.downloads.length > 0 || net.dialogs.length > 0;
  return { changed, moved, dead: !moved, errored: net.errors.length > 0 };
};

// Words of a name that say where it goes.
const STOP = new Set(['the', 'a', 'an', 'and', 'or', 'to', 'for', 'of', 'in', 'on', 'my', 'your', 'our', 'it', 'is', 'this', 'that', 'more', 'open', 'see', 'go', 'add', 'set', 'show', 'view', 'edit', 'next', 'done', 'back', 'close', 'all', 'now', 'with', 'what', 'how', 'who', 'plan', 'step', 'steps']);
export const words = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').split(/\s+/).filter((w) => w.length > 3 && !STOP.has(w)).map((w) => w.replace(/(ing|ers|er|es|s|ed)$/, ''));
// A wrong-landing CANDIDATE: the name names a destination and none of those words appear in where we landed. Always reviewed by hand with a screenshot.
export const wrongLanding = (name, after) => {
  const nw = words(name); if (!nw.length) return false;
  const land = words([after.title, after.pane, ...(after.allHeads || after.heads), after.textHash.slice(0, 600)].join(' '));
  return !nw.some((w) => land.some((l) => l.startsWith(w.slice(0, 4)) || w.startsWith(l.slice(0, 4))));
};

// Close what a click opened, the way a host would: Escape, then a Back / Done / Close control.
export const closeLayers = async (page, to) => {
  for (let i = 0; i < 4; i++) {
    const s = await snap(page);
    if (s.layers <= to.layers && keyOf(s) === keyOf(to)) return true;
    await page.keyboard.press('Escape'); await page.waitForTimeout(350);
    const s2 = await snap(page);
    if (s2.layers < s.layers || keyOf(s2) !== keyOf(s)) continue;
    const back = page.getByRole('button', { name: /^(‹ )?(back|done|close|‹ sections|‹ your plan|cancel|not now|dismiss|got it)$/i }).last();
    if (await back.count() && await back.isVisible().catch(() => false)) { await back.click({ timeout: 2000 }).catch(() => {}); await page.waitForTimeout(350); }
  }
  const s = await snap(page); return s.layers <= to.layers && keyOf(s) === keyOf(to);
};

// Disabled controls with no visible reason: no title, no aria-describedby, and no nearby sentence that says why.
export const explained = (c) => c.title || c.describedby || /\b(first|need|needs|until|required|once|after|before|sign in|choose|pick|add|set|fill|enter|select|waiting|soon|coming|not yet|no \w+ yet|because)\b/i.test(c.near.replace(c.name, ''));

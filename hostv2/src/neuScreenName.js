/* ─── THE SCREEN'S NAME, ON THE FIRST PLATE (owner 12/18/2026, "option B") ─────────────────────────────────────────────
   On the side-rail stage a screen draws no "< Your plan" Back and no title over its plates (neu-panel-top.css). The screen's name moves into
   its FIRST plate, as that plate's first line, in ONE style (.neu-screen-name in neu-panel-top.css). One reader, no per-page styling:
     name  = the lit key's own label in the sidebar (the same words she just tapped), else the page's own title (.lt);
     plate = the first raised plate on the stage, topmost then leftmost (carved wells and the sidebar are not plates); Next step's is its question
             card, named outright: the parts bar lies over its top, so the search passed it by and printed the name over the Calendar column (12/26/2026);
     a screen that is one sheet (Split the costs, Share with family, Co-hosts, Ask, Feeling stuck?, You & settings) already names itself in
     its #sheet-title, which wears the same style from CSS, so nothing is added there.
   Your plan is the exception (owner 12/28/2026): its own title stays, at the top of its column of keys, and no plate is named.
   Off the rail stage (the phone, the tall iPad) nothing is added and anything added is removed: those screens keep their Back and title. */
const STAGE = '.stagewrap[data-neu][data-shell="side"][data-rail="1"]';
const MARK = 'data-screen-name';

const shown = (el) => {
  const r = el.getBoundingClientRect();
  if (r.width < 4 || r.height < 4) return false;
  const cs = getComputedStyle(el);
  return cs.visibility !== 'hidden' && cs.display !== 'none';
};

const nameOf = (stage) => {
  const lit = stage.querySelector('.srail [aria-current] .srail-l');
  const t = lit && (lit.textContent || '').trim();
  if (t) return t;
  const lt = stage.querySelector('.view .lt');
  return lt ? (lt.textContent || '').trim() : '';
};

const firstPlate = (stage) => {
  const found = [];
  for (const el of stage.querySelectorAll('*')) {
    if (el.closest('.srail') || el.hasAttribute(MARK)) continue;
    const b = el.getBoundingClientRect();
    if (b.width < 240 || b.height < 100) continue;
    if (b.width >= innerWidth * 0.95 && b.height >= innerHeight * 0.95) continue;
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || cs.display === 'none' || cs.boxShadow === 'none') continue;
    if (cs.borderTopLeftRadius.endsWith('%')) continue; // a dial or a puck is not a plate: a name on it is printed across it (The Day, 12/25/2026)
    if (!cs.boxShadow.split(/,\s(?=rgba?\()/).some((l) => !/\binset\b/.test(l))) continue;
    // Under the splash the app is inert, so nothing on it can be hit-tested: the name goes in there all the same, so the page does
    // not move as the cover lifts (12/26/2026).
    if (!document.querySelector('.splash')) {
      const hit = document.elementFromPoint(b.left + b.width / 2, b.top + Math.min(b.height / 2, 90));
      if (!hit || !el.contains(hit)) continue;
    }
    if (found.some((f) => f.el.contains(el))) continue;
    found.push({ el, top: b.top, left: b.left });
  }
  found.sort((a, c) => (Math.abs(a.top - c.top) > 2 ? a.top - c.top : a.left - c.left));
  return found.length ? found[0].el : null;
};

/* the ⋯ menu: ONE place on every rail screen, on the name's line, right after the name, inside the first plate. Right after the name (not at the
   plate's right edge) because a plate's right end is where its own controls live (Your money's The well / Line by line, the lit key); the name's line is
   ours. It stays in the page where it is; a transform walks it there, so nothing is re-parented. */
const DOT = '.view > .ltrow :is(.ic, button)';
/* a size of the depth look, read where theme.js sets it (neuTokens.json), so the seats move with the stylesheets' own steps */
const tok = (stage, name) => parseFloat(getComputedStyle(stage).getPropertyValue(name)) || 0;
/* A header row a page lays out itself (data-sn-skip on its .ltrow: the flights step row, then the menu at its right end) keeps its own order and places; walking
   its controls to the name's line stacked the step pill and the menu on one spot and put both under Compare's side panel. */
const seatDots = (stage, host, nameEl) => {
  let used = 0; // two keys (Guests: ⋯ and ＋) stand side by side after the name, not on one spot
  for (const d of stage.querySelectorAll(DOT)) {
    if (d.parentElement.closest('.view > .ltrow button')) continue; // a key's own glyph rides with the key
    if (!host || !nameEl || d.closest('[data-sn-skip]')) { d.style.removeProperty('transform'); continue; }
    d.style.transform = 'none';
    const r = d.getBoundingClientRect(); if (r.width < 4) continue;
    const hr = host.getBoundingClientRect(); const nr = nameEl.getBoundingClientRect();
    const mid = nr.top + nr.height / 2;
    const inset = tok(stage, '--neu-sp-gapRow'); const gap = tok(stage, '--neu-sp-gapKey');
    const top = Math.max(hr.top + inset, mid - r.height / 2);
    const left = Math.min(nr.right + gap + used, hr.right - inset - r.width);
    used += r.width + gap;
    d.style.transform = `translate(${Math.round(left - r.left)}px, ${Math.round(top - r.top)}px)`;
  }
};

/* Where the name's line ends (the name, then the menu keys seated after it), from the pane's left edge. The page's bar pill shares that line from the
   right and takes only what is left (neu-panel-top.css): its long label wraps instead of being drawn over the name and the ⋯ menu (12/26/2026). */
const LINE_END = 'data-sn-line-end';
const clearLineEnd = () => { for (const a of document.querySelectorAll('[' + LINE_END + ']')) { a.removeAttribute(LINE_END); a.style.removeProperty('--sn-line-end'); } };
const markLineEnd = (stage, host, nameEl) => {
  const app = host.closest('.gk-app'); const pill = app && app.querySelector(':scope > .action > *');
  if (!pill || pill.getBoundingClientRect().top >= nameEl.getBoundingClientRect().bottom) return; // no key, or one that sits elsewhere (a bottom bar)
  const end = Math.max(nameEl.getBoundingClientRect().right, ...[...stage.querySelectorAll(DOT)].map((d) => d.getBoundingClientRect()).filter((r) => r.width >= 4).map((r) => r.right));
  app.style.setProperty('--sn-line-end', Math.round(end - app.getBoundingClientRect().left) + 'px');
  app.setAttribute(LINE_END, '');
};

/* What rides the name's line is taller than it: a pill that wrapped, and the menu and add keys (a tap row against the name's one line). Where one would be
   drawn over the page's own words (the headline under the name), the page's content starts under it (--sn-under, neu-panel-top.css), as the column beside
   Make it yours already does. The menu and add keys ARE the name's line: the words start under them whether or not they stand in the same column, so the
   gap under the line never hangs on how far in the name stands (12/31/2026: 8px further right, "Planning for 10" touched "Guests"). Measured as the
   page sits unscrolled. */
const clearUnderLine = (stage, host, nameEl) => {
  host.style.removeProperty('--sn-under');
  const app = host.closest('.gk-app'); const pill = app && app.matches('[' + LINE_END + ']') && app.querySelector(':scope > .action > *');
  const box = (e) => e.getBoundingClientRect(); const nr = box(nameEl); const slack = tok(stage, '--neu-sp-gapRow');
  // a key on the name's line stands for the whole line (`line`): words start --neu-sp-gapRow under it wherever they are across the plate
  const over = [...(pill ? [box(pill)] : []), ...[...stage.querySelectorAll(DOT)].map(box)].filter((r) => r.width >= 4)
    .map((r, i) => ({ left: r.left, right: r.right, top: r.top, bottom: r.bottom, line: (i > 0 || !pill) && r.top < nr.bottom && r.bottom > nr.top }));
  if (!over.length) return;
  // words set in a corner of the plate by their own position (Your money's view switch) do not move with the padding, and are not under the line
  const placed = (el) => { for (let a = el; a && a !== host; a = a.parentElement) if (getComputedStyle(a).position === 'absolute') return true; return false; };
  // a switch that shares the line, past the name and its keys (Your money's two views), is on the line and not under it
  const end = Math.max(nr.right, ...over.filter((p) => p.line).map((p) => p.right));
  const shares = (el) => { const b = box(el.closest('[role="tablist"]') || el); return b.left >= end && b.top < nr.bottom; };
  const range = document.createRange(); const walker = document.createTreeWalker(host, NodeFilter.SHOW_TEXT);
  let under = 0;
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const el = n.parentElement;
    if (!n.nodeValue.trim() || el === nameEl || el.closest('.ltrow') || !shown(el) || shares(el)) continue;
    let scrolled = 0; for (let a = el; a; a = a.parentElement) scrolled += a.scrollTop;
    range.selectNodeContents(n);
    const set = placed(el);
    for (const r of range.getClientRects()) {
      for (const p of over) {
        const whole = p.line && !set;
        if ((whole || (r.right > p.left && r.left < p.right)) && r.top + scrolled < p.bottom + (whole ? slack : 0) && r.bottom + scrolled > p.top) under = Math.max(under, 1, p.bottom - (r.top + scrolled));
      }
    }
  }
  if (under) host.style.setProperty('--sn-under', Math.ceil(under) + 'px');
};

const clearHost = (h) => { h.removeAttribute('data-sn-host'); h.style.removeProperty('--sn-pt'); h.style.removeProperty('--sn-top'); h.style.removeProperty('--sn-left'); h.style.removeProperty('--sn-line'); h.style.removeProperty('--sn-under'); h.style.removeProperty('--sn-prog'); if (h.hasAttribute('data-sn-pos')) { h.style.removeProperty('position'); h.removeAttribute('data-sn-pos'); } };

/* one name, once: a plate that already opens with an eyebrow saying the same words ("Your checklist · checked off", "Who sits where · seated so far")
   keeps only what the eyebrow adds ("Checked off", "Seated so far"); an eyebrow that is only the name is hidden. Same rule on every screen. */
const lc = (t) => t.replace(/\s+/g, ' ').trim().toLowerCase();
const dedupe = (host, name, own) => {
  const want = lc(name); if (!want) return;
  const walker = document.createTreeWalker(host, NodeFilter.SHOW_TEXT);
  let seen = 0;
  for (let n = walker.nextNode(); n && seen < 8; n = walker.nextNode()) {
    const el = n.parentElement; const t = lc(n.nodeValue || '');
    if (!el || el === own || !t || el.closest('[' + MARK + ']') || el.closest('[data-sn-dup]')) continue;
    if (!shown(el)) continue;
    seen += 1;
    if (t === want) { el.setAttribute('data-sn-dup', ''); return; }
    if (t.startsWith(want + ' · ')) {
      const rest = (n.nodeValue || '').replace(/\s+/g, ' ').trim().slice(want.length).replace(/^\s*·\s*/, '');
      n.nodeValue = rest.charAt(0).toUpperCase() + rest.slice(1);
      return;
    }
  }
};

/* the part's progress line ("● ● ● ● The space and access   3 of 4", .neu-dt-kick, ONE class every part page uses for it): the page draws it in a row
   ABOVE its first plate, so the plate did not start on the sidebar's top line. On the rail stage its row is collapsed to nothing (neu-panel-top.css) and
   it is walked, by a transform, into the first plate as the row under the screen's name; the plate gains one row of padding for it. It stays in the page
   where it is, so nothing is re-parented. The Next step's "Plan parts" bar is not this line and is not moved (owner 12/17/2026). */
const KICK = '.gk-part .view > .neu-dt-kick';
const seatProg = (stage, host, nameEl) => {
  const kicks = [...stage.querySelectorAll(KICK)];
  for (const k of kicks) { k.style.removeProperty('transform'); k.style.removeProperty('width'); k.removeAttribute('data-sn-kick-off'); }
  // a page whose card under the line opens with the same words marks its line (data-sn-said), and the line is left off at every rail size (Venue printed
  // them twice at 1024x768; 12/26/2026). Nothing is asked of the hit test: it read a line scrolled off screen as covered, and a resize then took its row back.
  for (const k of kicks) if (k.hasAttribute('data-sn-said')) k.setAttribute('data-sn-kick-off', '');
  const kick = kicks.find((k) => !k.hasAttribute('data-sn-kick-off') && (k.scrollHeight > 4 || k.getBoundingClientRect().width > 4));
  if (!kick || !nameEl || !host.closest('.gk-part')) { host.removeAttribute('data-sn-has-prog'); return; }
  host.setAttribute('data-sn-has-prog', '');
  const hr = host.getBoundingClientRect(); const nr = nameEl.getBoundingClientRect(); const kr = kick.getBoundingClientRect();
  const pad = parseFloat(host.style.getPropertyValue('--sn-left'));
  kick.style.width = Math.min(tok(stage, '--neu-sz-progMax'), Math.round(hr.width - 2 * pad)) + 'px';
  // the row is collapsed to no height, so its words and lights are drawn above and below its own box: what goes one gap under the name is what is DRAWN
  const drawn = [...kick.children].map((c) => c.getBoundingClientRect());
  const drawnTop = Math.min(...drawn.map((r) => r.top));
  // one gap under the name, and under the menu and add keys where their tap row reaches lower than that gap (the ⋯ sat over the line's words)
  const top = Math.max(nr.bottom + tok(stage, '--neu-sp-gapTight'), ...[...stage.querySelectorAll(DOT)].map((d) => d.getBoundingClientRect()).filter((r) => r.width >= 4).map((r) => r.bottom));
  kick.style.transform = `translate(${Math.round(hr.left + pad - kr.left)}px, ${Math.round(top - drawnTop)}px)`;
  // the room the plate gives the line under the name: where it was seated plus what it draws
  host.style.setProperty('--sn-prog', Math.ceil(top - nr.bottom + Math.max(...drawn.map((r) => r.bottom)) - drawnTop) + 'px');
};

let queued = 0;
let last = null; let settling = 0; let tries = 0;
const run = () => {
  queued = 0;
  const stage = document.querySelector(STAGE);
  const olds = [...document.querySelectorAll('[' + MARK + ']')];
  const rail = stage && stage.querySelector('.srail');
  const sheetOwn = stage && [...stage.querySelectorAll('#sheet-title')].some(shown);
  // a sheet is never the page's plate: under one, the name and the progress line stay where they stand (12/26/2026)
  if (stage && rail && shown(rail) && !sheetOwn && stage.querySelector('.gk-sheet')) return;
  clearLineEnd();
  if (!stage || !rail || !shown(rail) || sheetOwn) { olds.forEach((o) => o.remove()); document.querySelectorAll('[data-sn-host]').forEach(clearHost); last = null; if (stage) seatDots(stage, null); return; }
  // a part page is up: The Day's and Next step's own plates behind it are not the screen, though they still measure as shown (names went to them; 12/26/2026)
  const covered = !!stage.querySelector('.gk');
  // Your plan titles itself at the top of its column of keys, so no plate is named for it (owner 12/28/2026)
  const own = !covered && [...stage.querySelectorAll('.board[data-shell-view="plan"] .yp-title')].some(shown);
  const name = own ? '' : nameOf(stage);
  // a part page she has scrolled keeps the plate it has: its top is off screen, not covered, and the hit test would hand the name to a lower plate
  const held = [...stage.querySelectorAll('.gk-part [data-sn-host]')].find((e) => { for (let p = e; p && p !== stage; p = p.parentElement) if (p.scrollTop > 0) return e.getClientRects().length > 0; return false; });
  const plate = name ? (held || stage.querySelector('.gk[data-guests-kit] .view[data-view="updates"]') || [...stage.querySelectorAll('section[data-neu-day-preview] > .neu-day-plate')].find((e) => !covered && shown(e)) || [...stage.querySelectorAll('.board[data-shell-view="next"] > .hero > .escreen')].find((e) => !covered && shown(e)) || firstPlate(stage)) : null;
  const host = name ? (plate || [...stage.querySelectorAll('.view > .partpage .neu-vp-step')].find(shown) || stage.querySelector('.view > .partpage') || stage.querySelector('section.neu-af') || stage.querySelector('.app .content > section') || null) : null;
  if (!host) { olds.forEach((o) => o.remove()); document.querySelectorAll('[data-sn-host]').forEach(clearHost); last = null; return; }
  let mine = null;
  for (const o of olds) { if (!mine && o.parentElement === host) mine = o; else o.remove(); }
  for (const h of document.querySelectorAll('[data-sn-host]')) if (h !== host) clearHost(h);
  // read the plate's own padding with our shift off, then shift its content down one line. With the shift off the page is shorter, and a scroller at its
  // foot would be left one row up (a 28px jump after a resize; 12/26/2026): put each one back where it stood.
  const scrolled = [];
  for (let e = host; e; e = e.parentElement) if (e.scrollTop) scrolled.push([e, e.scrollTop]);
  host.removeAttribute('data-sn-host');
  const cs = getComputedStyle(host);
  const pt = parseFloat(cs.paddingTop) || 0; const pl = parseFloat(cs.paddingLeft) || 0;
  host.style.setProperty('--sn-pt', pt + 'px');
  host.style.setProperty('--sn-top', Math.max(pt, 14) + 'px');
  host.style.setProperty('--sn-left', Math.max(pl, tok(stage, '--neu-sp-pad')) + 'px');
  if (cs.position === 'static') { host.style.position = 'relative'; host.setAttribute('data-sn-pos', ''); }
  host.setAttribute('data-sn-host', '');
  if (!mine) {
    mine = document.createElement('h1');
    mine.setAttribute(MARK, '');
    mine.className = 'neu-screen-name';
    host.appendChild(mine);
  }
  if (mine.textContent !== name) mine.textContent = name;
  for (const [e, y] of scrolled) e.scrollTop = y;
  // where the name's foot is for the plate's content: its own drawn height, plus whatever the first row pulls itself up by (The Day's Sample mark)
  const pull = host.firstElementChild === mine ? 0 : Math.max(0, -parseFloat(getComputedStyle(host.firstElementChild).marginTop) || 0);
  host.style.setProperty('--sn-line', mine.offsetHeight + pull + 'px');
  seatDots(stage, host, mine);
  markLineEnd(stage, host, mine);
  dedupe(host, name, mine);
  seatProg(stage, host, mine);
  clearUnderLine(stage, host, mine);
  // the page is still animating in when the first pass runs (a plate can fail the hit test then): look once more after it settles
  // (and while the page is still moving and no real plate is found yet, keep looking, a few times)
  if (host !== last || (!plate && !host.matches('.neu-vp-step') && tries < 24)) { if (host !== last) tries = 0; else tries += 1; last = host; if (!settling) settling = setTimeout(() => { settling = 0; run(); }, plate ? 500 : 150); }
};

export const queueScreenName = () => { if (!queued) queued = setTimeout(run, 120); };

if (typeof document !== 'undefined' && typeof MutationObserver !== 'undefined') {
  const start = () => {
    new MutationObserver((muts) => {
      // our own insert/remove must not wake us again
      if (muts.every((m) => m.type !== 'characterData' && [...m.addedNodes, ...m.removedNodes].every((n) => n.nodeType === 1 && n.hasAttribute && n.hasAttribute(MARK)) && !(m.type === 'attributes'))) return;
      queueScreenName();
    }).observe(document.body, { childList: true, subtree: true, attributes: true, characterData: true, attributeFilter: ['class', 'aria-current', 'data-rail', 'data-shell'] });
    addEventListener('resize', queueScreenName);
    // a page sliding in carries a transform, which holds its keys' row while it runs: seat them again where the page comes to rest
    addEventListener('animationend', queueScreenName, true);
    queueScreenName();
  };
  if (document.body) start(); else addEventListener('DOMContentLoaded', start);
}

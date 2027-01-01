// The one-column rule as data checks (owner 12/25/2026), read by oneColumn.spec.mjs. Every number comes from a token or from the sidebar.
import { settled, openShellMenu, unfoldYourPlanMore } from './fixtures.mjs';
export const TOKENS = { colMain: '--neu-sz-colMain', gapWide: '--neu-sp-gapWide', gapWays: '--neu-sp-gapWays', gapRow: '--neu-sp-gapRow', ipPageX: '--neu-sp-ipPageX', stageY: '--neu-sp-stageY', stageMax: '--neu-sz-stageMax', mainMax: '--neu-sz-mainMax', plateTop: '--neu-col-plate-top', tap: '--neu-sz-tap' };

/** Runs in the page: the sidebar, the outermost raised plates on screen, the screen's title. */
export const readScreen = (names) => {
  const vis = (e) => { const c = getComputedStyle(e); return c.visibility !== 'hidden' && c.display !== 'none' && +c.opacity > 0.05 && e.getClientRects().length; };
  const stage = document.querySelector('.stagewrap');
  const probe = document.createElement('div'); probe.style.cssText = 'position:absolute;visibility:hidden'; stage.appendChild(probe);
  const tokens = {}; for (const [k, n] of Object.entries(names)) { probe.style.width = `var(${n})`; tokens[k] = probe.getBoundingClientRect().width; }
  probe.style.width = 'env(safe-area-inset-top, 0px)'; tokens.notch = probe.getBoundingClientRect().width;
  probe.remove();
  const rail = document.querySelector('.srail'); const rb = rail && rail.getBoundingClientRect();
  const railShown = !!(rb && rb.width && rail.contains(document.elementFromPoint(rb.left + rb.width / 2, rb.top + 20)));
  const seen = []; const plates = [];
  for (const el of document.body.querySelectorAll('*')) {
    if (el.closest('.srail,[data-shell-tabs],[data-tt-bar],.toast,nav')) continue;
    const b = el.getBoundingClientRect(); if (b.width < Math.min(240, innerWidth * 0.55) || b.height < 64) continue;
    if (b.width >= innerWidth * 0.95 && b.height >= innerHeight * 0.9) continue;
    if (!vis(el)) continue; const cs = getComputedStyle(el); if (cs.boxShadow === 'none' || cs.borderTopLeftRadius.endsWith('%')) continue;
    if (!cs.boxShadow.split(/,\s(?=rgba?\()/).some((l) => !/\binset\b/.test(l))) continue;
    if (b.bottom <= 0 || b.top >= innerHeight || b.right <= 0 || b.left >= innerWidth) continue;
    const hit = document.elementFromPoint(Math.min(innerWidth - 2, Math.max(1, b.left + b.width / 2)), Math.max(1, Math.min(innerHeight - 2, b.top + Math.min(b.height / 2, 60))));
    if (!hit || !(el.contains(hit) || el.classList.contains('neu-day-plate')) || seen.some((s) => s.contains(el))) continue;
    // a plate is a box on the page: a key, or a row raised inside a carved well, is not one
    if (el.tagName === 'BUTTON' || parseFloat(cs.borderTopLeftRadius) * 2 >= b.width - 1) continue;   // nor is a round dial
    let carved = false; for (let a = el.parentElement; a && a !== stage; a = a.parentElement) if (/\binset\b/.test(getComputedStyle(a).boxShadow)) { carved = true; break; }
    if (carved) continue;
    seen.push(el); plates.push({ x: b.left, y: b.top, w: b.width, id: el.tagName.toLowerCase() + '.' + String(el.className).trim().split(/\s+/).slice(0, 2).join('.') });
  }
  // the title line: the topmost line of words on the page, under the way back (a Back row, a link or a key is not the title line)
  let title = null;
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let node = walk.nextNode(); node; node = walk.nextNode()) {
    const el = node.parentElement; if (!node.textContent.trim() || el.closest('nav,.srail,.navbar,[data-shell-tabs],.toast,[aria-hidden="true"]')) continue;
    if (el.closest('button,a') && parseFloat(getComputedStyle(el).fontSize) < 20) continue;   // a title can be a button (the plan's name)
    if (!vis(el) || getComputedStyle(el).clip !== 'auto') continue;
    const range = document.createRange(); range.selectNodeContents(node); const r = range.getClientRects()[0]; if (!r) continue;
    if (r.width < 4 || r.top < 0 || r.top > 200) continue;
    const hit = document.elementFromPoint(Math.min(innerWidth - 2, r.left + 2), r.top + r.height / 2); if (!hit || !(el.contains(hit) || hit.contains(el))) continue;
    const mid = r.top + r.height / 2; title = title == null ? mid : Math.min(title, mid);
  }
  // the keys that ride the name's line (+ and ⋯), and Next step's parts bar, are on top where they stand: a plate or a scroller that clips or covers them hides them
  const hidden = [...document.querySelectorAll('.view > .ltrow :is(.ic, button), .board[data-shell-view="next"] > .neu-dn-prog button')].filter((k) => { const r = k.getBoundingClientRect(); if (!r.width || !vis(k) || r.top >= innerHeight || r.bottom <= 0) return false;
    const h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !(h && (k.contains(h) || h.contains(k) && h.closest('button'))); }).map((k) => (k.getAttribute('aria-label') || k.textContent).trim());
  // Next step's parts bar is a row of its question card: nothing it draws runs past the card's sides
  const bar = [...document.querySelectorAll('.board[data-shell-view="next"] > .neu-dn-prog')].filter(vis)[0]; const card = document.querySelector('.board[data-shell-view="next"] > .hero > .escreen'); const past = [];
  if (railShown && bar && card) { const c = card.getBoundingClientRect(); const drawn = [bar, ...bar.querySelectorAll('*')].map((e) => e.getBoundingClientRect()).filter((r) => r.width);
    const l = Math.min(...drawn.map((r) => r.left)); const r = Math.max(...drawn.map((r) => r.right));
    if (l < c.left - 1 || r > c.right + 1) past.push(`the parts bar (${Math.round(l)}..${Math.round(r)}) runs past its card (${Math.round(c.left)}..${Math.round(c.right)})`); }
  // The Day's first plate is a box behind its column (.neu-day-plate, a fixed number of grid rows): every row of the day stands inside it
  const day = [...document.querySelectorAll('section[data-neu-day-preview]')].filter(vis)[0]; const back = day && day.querySelector(':scope > .neu-day-plate'); const below = [];
  if (railShown && back) { const p = back.getBoundingClientRect(); for (const c of day.children) { const r = c.getBoundingClientRect(); if (c === back || c.matches('.neu-day-tail') || !r.height || !vis(c)) continue;
    if (r.bottom > p.bottom + 1 || r.top < p.top - 1) below.push(`"${c.textContent.trim().slice(0, 30)}" (${Math.round(r.top)}..${Math.round(r.bottom)}) stands outside The Day's plate (${Math.round(p.top)}..${Math.round(p.bottom)})`); } }
  // no key in a header stands on the header's own name (the pencil did, inside the plate two days after)
  const boxes = (e) => [...e.getClientRects()]; const crosses = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1;
  const crossed = [...document.querySelectorAll('.tt-head')].flatMap((h) => { const names = [...h.querySelectorAll('.tt-name')].filter(vis).flatMap(boxes);
    return [...h.querySelectorAll('button:not(.tt-title), a')].filter((k) => vis(k) && boxes(k).some((r) => names.some((n) => crosses(r, n)))).map((k) => (k.getAttribute('aria-label') || k.textContent).trim()); });
  // the way back, Done and the page's own keys are wholly on the screen, below a notch (on the sheets and part pages the line stood partly above the top edge)
  const cut = [...document.querySelectorAll('.navbar button, .navbar a, .sheet-back, .sheet-head .sheet-done, .gk-app > .action > .primary')].filter((k) => { const r = k.getBoundingClientRect(); return r.width && vis(k) && r.bottom > 0 && r.top < tokens.notch - 1; }).map((k) => k.textContent.trim());
  // the lowest edge of the page's name: it stands in the row above the plate, never running into it
  const nameEnd = Math.max(0, ...[...document.querySelectorAll('.sheet-head strong, .gk .view > h1.lt, .gk .view > .ltrow > .lt, .yp-title, .day-title, .shell-pane-t')].filter(vis).map((e) => e.getBoundingClientRect().bottom));
  // the upright iPad's bar holds the menu key and the screen's name (owner 12/26/2026, "Approve the quiet iPad version"): there the name is on the menu key's
  // row, and the page does not name itself a second time. A sheet over the bar has no menu key on screen. A full page over the bar keeps the key, on its
  // "Your plan" row (owner 12/27/2026, menu first, then "Your plan"); its name stands on its own title line under that row, so it is measured there.
  const menuKey = [...document.querySelectorAll('.shell-panebar-top [data-shell-menu]')].filter((k) => { const r = k.getBoundingClientRect(); return r.width && k.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)); })[0];
  const fullPage = document.querySelector('.stagewrap[data-shell="pane"]') && !document.querySelector('.sheet, .scrim, .gk-panelhost') ? [...document.querySelectorAll('[data-guests-kit], [data-parts-kit]')].filter(vis)[0] : null;
  const menu = menuKey && !fullPage ? { top: menuKey.getBoundingClientRect().top, bottom: menuKey.getBoundingClientRect().bottom } : null;
  const twice = menu ? [...document.querySelectorAll('.yp-title, .day-title, .neu-page-name')].filter(vis).map((e) => e.textContent.trim()) : [];
  // off the sidebar the tab's scroller is the one plate: the page inside it draws none of its own (After's words stood on the edge of a second one)
  const inner = railShown ? [] : [...document.querySelectorAll('.app > .content > section')].filter((e) => vis(e) && getComputedStyle(e).boxShadow.split(/,\s(?=rgba?\()/).some((l) => l !== 'none' && !/\binset\b/.test(l))).map((e) => e.className);
  // no page name is cut to an ellipsis (owner 12/26/2026)
  const cutNames = [...document.querySelectorAll('.sheet-head strong, .gk .view > h1.lt, .gk .view > .ltrow > .lt, .yp-title, .day-title, .neu-page-name')].filter((e) => vis(e) && e.getBoundingClientRect().width > 4 && e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent.trim());
  // off the sidebar: a page's lit key is level with the way back, and the progress row keeps a gap from the card under it
  const box1 = (sel) => [...document.querySelectorAll(sel)].filter(vis).map((e) => e.getBoundingClientRect()); const loose = [];
  if (fullPage) {
    const way = [...fullPage.querySelectorAll('.navbar .backbtn')].filter(vis)[0]; const k = menuKey && menuKey.getBoundingClientRect(); const w = way && way.getBoundingClientRect();
    if (!k) loose.push('a full page has no menu key on screen');
    else if (!w || Math.abs((k.top + k.bottom) / 2 - (w.top + w.bottom) / 2) > 2 || k.right > w.left) loose.push(`the menu key (${Math.round(k.top)}..${Math.round(k.bottom)}) is not first on the "Your plan" row (${w ? Math.round(w.top) + '..' + Math.round(w.bottom) : 'none'})`);
  }
  if (!railShown) {
    const back = box1('.gk-app .navbar button')[0]; const act = box1('.gk .tablet .gk-app > .action')[0]; const view = box1('.gk .tablet .view')[0];
    if (back && act && view && (Math.abs((back.top + back.bottom) / 2 - (act.top + act.bottom) / 2) > 2 || act.right > view.right + 1)) loose.push(`the lit key (${Math.round(act.top)}..${Math.round(act.bottom)}, right ${Math.round(act.right)}) is off the way-back line (${Math.round(back.top)}..${Math.round(back.bottom)}, right ${Math.round(view.right)})`);
    const kick = box1('.gk-part .view > .neu-dt-kick')[0]; const under = box1('.gk-part .view > .partpage')[0];
    if (kick && under && under.top - kick.bottom < tokens.gapRow - 1) loose.push(`the progress row ends at ${Math.round(kick.bottom)}, the card under it starts at ${Math.round(under.top)}`);
  }
  // NOTHING IN THE TOP ROWS IS PRINTED OVER ANYTHING ELSE (CO3c review, 12/26/2026): the screen's name over Menu, the + and ⋯ keys over the
  // "Planning for" line. The top rows are two tap rows under the line the plates start on. A unit is a key (its box) or a line of words outside a key,
  // cut to what its scrollers and clips let through; it counts only where it is the thing on top somewhere (a page under a sheet is not on screen).
  const rowsEnd = (railShown ? rb.top : tokens.plateTop) + tokens.tap * 2;
  const KEY = 'button, a, input, select, [role="button"]';
  const clipped = (el, r, own) => { let { left, top, right, bottom } = r;
    let out = false;   // an absolute box is not clipped by the unpositioned scrollers it stands outside of (the + and ⋯ keys over the guests' list)
    for (let a = el; a && a !== document.documentElement; a = a.parentElement) { const c = getComputedStyle(a); if (+c.opacity < 0.05) return null;
      const clips = a !== own && (!out || c.position !== 'static') && (c.overflowX !== 'visible' || c.overflowY !== 'visible');
      out = c.position === 'absolute' || (out && c.position === 'static');
      if (clips) { const b = a.getBoundingClientRect(); left = Math.max(left, b.left); top = Math.max(top, b.top); right = Math.min(right, b.right); bottom = Math.min(bottom, b.bottom); } }
    return right - left > 2 && bottom - top > 2 && top < rowsEnd && bottom > 0 && right > 0 && left < innerWidth ? { left, top, right, bottom } : null; };
  const units = []; const add = (el, r, what, holder, own = el) => {   // a box is cut by what is around it; words are cut by their own holder too (an ellipsis)
    const c = getComputedStyle(el); if (c.visibility === 'hidden' || c.display === 'none' || c.clip !== 'auto') return;
    const b = clipped(holder || (own === el ? el : own), r, holder ? null : own); if (b) units.push({ el, b, what: what.replace(/\s+/g, ' ').trim().slice(0, 40) }); };
  // a line of words is its em box: the font's own leading above and below touches the next line without printing on it
  const emBoxes = (node) => { const em = parseFloat(getComputedStyle(node.parentElement).fontSize); const range = document.createRange(); range.selectNodeContents(node);
    return [...range.getClientRects()].map((r) => { const air = Math.max(0, (r.height - em) / 2); return { left: r.left, right: r.right, top: r.top + air, bottom: r.bottom - air }; }); };
  // a key is what it draws: its own face where it has one, else its words and marks (a tap box tucked over the line under it prints nothing there)
  const faced = (e) => { const c = getComputedStyle(e); return c.boxShadow !== 'none' || c.backgroundImage !== 'none' || !/^(transparent|rgba\(.*, 0\))$/.test(c.backgroundColor) || (parseFloat(c.borderTopWidth) > 0 && !/^(transparent|rgba\(.*, 0\))$/.test(c.borderTopColor)); };
  const wordsOf = (root, each) => { const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); for (let node = w.nextNode(); node; node = w.nextNode()) if (node.textContent.trim()) each(node, node.parentElement); };
  for (const k of document.querySelectorAll(KEY)) { if (k.closest('.toast')) continue; const what = k.getAttribute('aria-label') || k.textContent || k.tagName;
    if (faced(k) || k.matches('input, select')) { add(k, k.getBoundingClientRect(), what); continue; }
    wordsOf(k, (node, el) => { if (getComputedStyle(el).visibility !== 'hidden') for (const r of emBoxes(node)) add(k, r, what, el); });
    for (const m of k.querySelectorAll('*')) if (m.matches('svg, img') || (!m.closest('svg') && !m.children.length && faced(m))) add(k, m.getBoundingClientRect(), what, null, m);
  }
  wordsOf(document.body, (node, el) => { if (!el.closest(KEY) && !el.closest('.toast, script, style, svg')) for (const r of emBoxes(node)) add(el, r, node.textContent, el); });
  // words that let taps through (the screen's name) still answer "what is on top here"
  const sheet = new CSSStyleSheet(); sheet.replaceSync('*{pointer-events:auto !important}'); document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
  const onTop = units.filter((u) => [0.1, 0.3, 0.5, 0.7, 0.9].some((fx) => [0.25, 0.5, 0.75].some((fy) => {
    const h = document.elementFromPoint(u.b.left + (u.b.right - u.b.left) * fx, u.b.top + (u.b.bottom - u.b.top) * fy); return h && (u.el === h || u.el.contains(h)); })));
  document.adoptedStyleSheets = document.adoptedStyleSheets.filter((a) => a !== sheet);
  const over = onTop.flatMap((u, i) => onTop.slice(i + 1).filter((v) => !u.el.contains(v.el) && !v.el.contains(u.el) && Math.min(u.b.right, v.b.right) - Math.max(u.b.left, v.b.left) > 1.5 && Math.min(u.b.bottom, v.b.bottom) - Math.max(u.b.top, v.b.top) > 1.5)
    .map((v) => `"${u.what}" (${Math.round(u.b.top)}..${Math.round(u.b.bottom)}) and "${v.what}" (${Math.round(v.b.top)}..${Math.round(v.b.bottom)}) are printed over each other`));
  return { past, below, menu, twice, inner, over, hidden, crossed, loose, cut, cutNames, nameEnd, vw: innerWidth, next: !!document.querySelector('.board[data-shell-view="next"] .escreen'), tokens, rail: railShown ? { top: rb.top, right: rb.right } : null, plates, title };
};

const near = (a, b) => Math.abs(a - b) <= 1;
const n = Math.round;

/** The misses on one screen, as words. `line` is the title line of the reference screen (only without the sidebar). */
export const misses = (s, line) => {
  const out = [...s.past, ...s.below, ...s.twice.map((k) => `the page's name "${k}" is said twice`), ...s.inner.map((k) => `a second plate (${k}) inside the page's plate`), ...s.over, ...s.hidden.map((k) => `the key "${k}" is covered`), ...s.crossed.map((k) => `the key "${k}" sits on the event's name`), ...s.loose, ...s.cut.map((k) => `the key "${k}" runs off the top`), ...s.cutNames.map((k) => `the page's name "${k}" is cut`)]; const t = s.tokens;
  if (s.vw >= 1024) {
    if (!s.rail) return ['no sidebar'];
    if (!s.plates.length) return ['no plate'];
    const off = (s.vw - Math.min(s.vw, t.stageMax)) / 2;
    const L = s.rail.right + t.stageY; const R = s.vw - off - t.stageY; const first = Math.min(t.colMain, (R - L - t.gapWide) / 2);
    const tops = {};
    for (const p of s.plates) {
      // Next step (owner 12/1 and 12/25): the question (mainMax at most) beside the Calendar's column, pinned to the shared outer edges
      if (s.next) { const q = near(p.x, L) && p.w <= t.mainMax + 1; const cal = near(p.x + p.w, R); if (q || cal) { tops[q ? 'first' : 'second'] = Math.min(tops[q ? 'first' : 'second'] ?? 1e9, p.y); continue; } }
      const col = near(p.x, L) && near(p.w, R - L) ? 'full' : near(p.x, L) && near(p.w, first) ? 'first' : near(p.x, L + first + t.gapWide) && near(p.x + p.w, R) ? 'second' : null;
      if (!col) { out.push(`${p.id} is at x${n(p.x)} w${n(p.w)} (frame ${n(L)}..${n(R)}, first column ${n(first)})`); tops.other = Math.min(tops.other ?? 1e9, p.y); continue; }
      tops[col] = Math.min(tops[col] ?? 1e9, p.y);
    }
    if (tops.first != null || tops.second != null) delete tops.full;   // a full-width plate under two columns is a second row
    for (const [col, y] of Object.entries(tops)) if (!near(y, s.rail.top)) out.push(`${col} column starts at ${n(y)}, the sidebar at ${n(s.rail.top)}`);
    return out;
  }
  const m = s.vw < 601 ? t.gapWays : t.ipPageX;
  // without the sidebar every screen's first plate starts on the one line, and the page's name stands above it (owner 12/25/2026, option A)
  if (!s.next) {
    const top = s.plates.length ? Math.min(...s.plates.map((p) => p.y)) : null;
    if (top == null) out.push('no plate'); else if (!near(top, t.plateTop)) out.push(`first plate starts at ${n(top)}, the line is ${n(t.plateTop)}`);
    if (top != null && s.nameEnd > top + 1) out.push(`the page's name ends at ${n(s.nameEnd)}, inside the plate (${n(top)})`);
    if (top != null && s.title != null && s.title > top) out.push(`the page's name (${n(s.title)}) is not above the plate`);
  }
  // from 601 wide two panes (owner 12/28): two equal plates on one line, one gapWide apart, filling the frame
  const [a, b] = [...s.plates].sort((x, y) => x.x - y.x);
  const pair = s.vw >= 601 && s.plates.length === 2 && near(a.y, b.y) && near(a.w, b.w) && near(b.x - (a.x + a.w), t.gapWide) && near(a.x, m) && near(b.x + b.w, s.vw - m);
  for (const p of pair ? [] : s.plates) if (!near(p.x, m) || !near(p.x + p.w, s.vw - m)) out.push(`${p.id} is ${n(p.x)}..${n(p.x + p.w)}, not ${n(m)}..${n(s.vw - m)}`);
  if (line != null && s.menu) { if (s.title == null || s.title < s.menu.top || s.title > s.menu.bottom) out.push(`the name (${n(s.title ?? -1)}) is not on the menu key's row (${n(s.menu.top)}..${n(s.menu.bottom)})`); }
  else if (line != null) { if (s.title == null) out.push('no title'); else if (Math.abs(s.title - line) > 8) out.push(`title line ${n(s.title)}, not ${n(line)}`); }
  return out;
};

/** Without the sidebar: the highest plate on every screen starts on one line. No screen is the reference; every screen off the commonest line is a miss. */
export const plateLine = (screens) => {
  const tops = screens.map((s) => ({ name: s.name, y: s.plates.length ? Math.min(...s.plates.map((p) => p.y)) : null }));
  const on = (y) => tops.filter((t) => t.y != null && near(t.y, y)).length;
  const line = tops.reduce((best, t) => (t.y != null && on(t.y) > on(best) ? t.y : best), -1e9);
  return tops.filter((t) => t.y == null || !near(t.y, line)).map((t) => `${t.name}: ${t.y == null ? 'no plate' : `first plate starts at ${n(t.y)}, the line is ${n(line)} (title at ${n(screens.find((s) => s.name === t.name).title ?? -1)})`}`);
};

// opening a screen at rest: oneColumn.spec.mjs and the notch cells in aPhoneOnItsSideWearsTheShell.spec.mjs
export const boot = async (page, plan, sample = 'ev-x-wanda') => {
  await page.addInitScript(({ e, sample }) => {
    localStorage.setItem('ngw-theme', 'dark');
    localStorage.setItem('ngw-neu-calm-seen', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
    if (e) { localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id); }
    else localStorage.setItem('ngw-hostv2-last-event', sample);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, { e: plan || null, sample });
  await page.clock.setFixedTime(new Date('2026-11-24T10:00:00'));
  await page.goto('?elegant=1&neu=1&theme=dark'); await settled(page);
  const go = page.locator('[data-neu-calm-go]'); if (await go.count()) await go.first().click();
  await page.waitForTimeout(700);
};
export const toPlan = async (page) => {
  const t = page.locator('[data-shell-tabs]');
  if (await t.count()) await t.getByRole('button', { name: 'Your plan', exact: true }).click();
  else { await openShellMenu(page); await page.locator('[data-shell-place="plan"]').first().click(); }
  await page.waitForTimeout(600);
  await unfoldYourPlanMore(page);
  await page.waitForTimeout(400);
};
export const openDoor = async (page, d) => {
  await toPlan(page);
  await page.locator(`[${d.attr}="${d.id}"]:not(.srail *)`).filter({ visible: true }).first().click(); await page.waitForTimeout(900);
  const key = page.locator('[data-dp-plate]:not([inert] *) [data-dp-key]:not([inert] *)').filter({ visible: true }); if (await key.count()) await key.first().click({ timeout: 1500 }).catch(() => {});
};

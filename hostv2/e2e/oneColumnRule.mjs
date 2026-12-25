// The one-column rule as data checks (owner 12/25/2026), read by oneColumn.spec.mjs. Every number comes from a token or from the sidebar.
export const TOKENS = { colMain: '--neu-sz-colMain', gapWide: '--neu-sp-gapWide', gapWays: '--neu-sp-gapWays', ipPageX: '--neu-sp-ipPageX', stageY: '--neu-sp-stageY', stageMax: '--neu-sz-stageMax' };

/** Runs in the page: the sidebar, the outermost raised plates on screen, the screen's title. */
export const readScreen = (names) => {
  const vis = (e) => { const c = getComputedStyle(e); return c.visibility !== 'hidden' && c.display !== 'none' && +c.opacity > 0.05 && e.getClientRects().length; };
  const stage = document.querySelector('.stagewrap');
  const probe = document.createElement('div'); probe.style.cssText = 'position:absolute;visibility:hidden'; stage.appendChild(probe);
  const tokens = {}; for (const [k, n] of Object.entries(names)) { probe.style.width = `var(${n})`; tokens[k] = probe.getBoundingClientRect().width; }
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
    if (!hit || !el.contains(hit) || seen.some((s) => s.contains(el))) continue;
    seen.push(el); plates.push({ x: b.left, y: b.top, w: b.width, id: el.tagName.toLowerCase() + '.' + String(el.className).trim().split(/\s+/).slice(0, 2).join('.') });
  }
  const title = [...document.querySelectorAll('#sheet-title, .neu-screen-name, .view > .ltrow .lt, .day-title')].find((e) => vis(e) && e.getBoundingClientRect().width > 4 && getComputedStyle(e).clip === 'auto');
  const tb = title && title.getBoundingClientRect();
  return { vw: innerWidth, tokens, rail: railShown ? { top: rb.top, right: rb.right } : null, plates, title: tb ? tb.top + tb.height / 2 : null };
};

const near = (a, b) => Math.abs(a - b) <= 1;
const n = Math.round;

/** The misses on one screen, as words. `line` is the title line of the reference screen (only without the sidebar). */
export const misses = (s, line) => {
  const out = []; const t = s.tokens;
  if (s.vw >= 1024) {
    if (!s.rail) return ['no sidebar'];
    if (!s.plates.length) return ['no plate'];
    const off = (s.vw - Math.min(s.vw, t.stageMax)) / 2;
    const L = s.rail.right + t.stageY; const R = s.vw - off - t.stageY; const first = Math.min(t.colMain, (R - L - t.gapWide) / 2);
    const tops = {};
    for (const p of s.plates) {
      const col = near(p.x, L) && near(p.w, R - L) ? 'full' : near(p.x, L) && near(p.w, first) ? 'first' : near(p.x, L + first + t.gapWide) && near(p.x + p.w, R) ? 'second' : null;
      if (!col) { out.push(`${p.id} is at x${n(p.x)} w${n(p.w)} (frame ${n(L)}..${n(R)}, first column ${n(first)})`); tops.other = Math.min(tops.other ?? 1e9, p.y); continue; }
      tops[col] = Math.min(tops[col] ?? 1e9, p.y);
    }
    for (const [col, y] of Object.entries(tops)) if (!near(y, s.rail.top)) out.push(`${col} column starts at ${n(y)}, the sidebar at ${n(s.rail.top)}`);
    return out;
  }
  const m = s.vw < 601 ? t.gapWays : t.ipPageX;
  for (const p of s.plates) if (!near(p.x, m) || !near(p.x + p.w, s.vw - m)) out.push(`${p.id} is ${n(p.x)}..${n(p.x + p.w)}, not ${n(m)}..${n(s.vw - m)}`);
  if (line != null) { if (s.title == null) out.push('no title'); else if (!near(s.title, line)) out.push(`title line ${n(s.title)}, not ${n(line)}`); }
  return out;
};

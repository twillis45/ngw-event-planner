// ─── THE NEUMORPHISM STANDARDS, MEASURED (owner 12/12/2026: "make sure we are adhering to some neumorphism standards including spacing") ──
// Run in a real browser against a screen, so a number decides and nobody has to look. The rules are the canvas's own (the approved
// boards: keys 8px apart, plates with 12px inside, one lit key) and the repo's attention system (one hero, one accent):
//   R1  RAISED OR CARVED NEIGHBOURS keep a gap of at least 6px (the canvas minimum) so one's shadow never lands on the other,
//       and every gap is on the 2px grid.
//   R2  RHYTHM: the blocks of a screen stack with ONE gap, not a different one each time.
//   R3  A PLATE'S INSIDE: content sits at least 10px from the edge of the plate that holds it.
//   R4  ONE LIGHT, top left: every outer shadow's dark half falls down and right, its light half up and left.
//   R5  TEXT CLEARS 4.5:1 on the surface it sits on (the lit LED and the rim are lights, not text).
//   R6  ONE LIT KEY per screen (the attention system): at most one .neu-af-cta in view.
//   R7  NOTHING IS COVERED: the centre of every control on screen hits that control, not a welcome gate, a sheet or any other overlay
//       (the floating dock may glide over a control mid-scroll; the board clears it at rest; a toast is a receipt that leaves on its own). A DOM that merely contains a button passes on a
//       blank page; this is the check that reads what a thumb would touch.
//       { reach: true } is for a scope that scrolls (the sidebar's key grid, owner 12/24/2026): R7 is then the shared `covered`
//       of fixtures.mjs with { reach: true }, which scrolls each control into view before it reads what a thumb would touch.
// Returns the violations as short strings; an empty list is a pass.
import { covered } from './fixtures.mjs';
export async function neuAudit(page, scope, { minGap = 6, minInside = 10, rhythm = null, reach = false } = {}) {
  const found = await page.locator(scope).first().evaluate((root, o) => {
    const out = [];
    const px = (v) => parseFloat(v) || 0;
    const vis = (el) => el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden' && el.getBoundingClientRect().width > 0;
    const shadows = (el) => {
      const s = getComputedStyle(el).boxShadow;
      if (!s || s === 'none') return [];
      // split on commas that are not inside rgb()/rgba()
      return s.split(/,(?![^(]*\))/).map((p) => {
        const inset = /inset/.test(p);
        const nums = (p.replace(/rgba?\([^)]*\)/, '').match(/-?\d+(?:\.\d+)?px/g) || []).map(px);
        return { inset, x: nums[0] || 0, y: nums[1] || 0, blur: nums[2] || 0, spread: nums[3] || 0 };
      });
    };
    const name = (el) => (el.getAttribute('aria-label') || el.className.toString().split(' ').find((c) => c.startsWith('neu-af')) || el.tagName).toString().slice(0, 32);
    const els = [root, ...root.querySelectorAll('*')].filter(vis);
    const raised = (el) => shadows(el).some((s) => !s.inset && s.blur >= 6);
    const carved = (el) => shadows(el).some((s) => s.inset && s.blur >= 6);
    const surface = (el) => raised(el) || carved(el);

    // R1: the gap between two surfaces that are NEXT TO EACH OTHER in the same parent (a label between them is not a neighbour)
    for (const parent of els) {
      // a surface the host places by hand (the floor plan's tables, absolutely positioned and dragged) is not on the grid by design
      const kids = [...parent.children].filter(vis).filter((k) => getComputedStyle(k).position !== 'absolute');
      for (let a = 0; a + 1 < kids.length; a++) {
        if (!surface(kids[a]) || !surface(kids[a + 1])) continue;
        const ra = kids[a].getBoundingClientRect(), rb = kids[a + 1].getBoundingClientRect();
        const gx = Math.max(rb.left - ra.right, ra.left - rb.right), gy = Math.max(rb.top - ra.bottom, ra.top - rb.bottom);
        const overlapX = Math.min(ra.right, rb.right) - Math.max(ra.left, rb.left) > 2, overlapY = Math.min(ra.bottom, rb.bottom) - Math.max(ra.top, rb.top) > 2;
        const gap = overlapY && gx >= 0 ? gx : overlapX && gy >= 0 ? gy : null;          // only neighbours that face each other
        if (gap == null) continue;
        const g = Math.round(gap * 10) / 10;
        if (g < o.minGap) out.push('R1 gap ' + g + 'px < ' + o.minGap + ': ' + name(kids[a]) + ' | ' + name(kids[a + 1]));
        else if (Math.round(g) % 2) out.push('R1 gap ' + g + 'px off the 2px grid: ' + name(kids[a]) + ' | ' + name(kids[a + 1]));
      }
    }
    // R2: the screen's own blocks stack on one gap
    const body = root.querySelector('.neu-af-body') || root;
    // the screen's name on the rail stage (src/neuScreenName.js, laid over the plate's padding by hand) is not one of the stack; any other block still counts
    const blocks = [...body.children].filter(vis).filter((k) => !k.hasAttribute('data-screen-name'));
    const gaps = [];
    for (let i = 1; i < blocks.length; i++) gaps.push(Math.round(blocks[i].getBoundingClientRect().top - (blocks[i - 1].getBoundingClientRect().bottom + px(getComputedStyle(blocks[i - 1]).marginBottom))));
    const want = o.rhythm != null ? o.rhythm : gaps[0];
    for (let i = 0; i < gaps.length; i++) if (gaps[i] !== want) out.push('R2 rhythm: gap ' + gaps[i] + 'px after ' + name(blocks[i]) + ', the rest are ' + want + 'px');
    // R3: inside a plate
    for (const el of els) {
      if (!surface(el) || el === root) continue;
      const kids = [...el.children].filter(vis);
      if (!kids.length) continue;
      const r = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      if (cs.display === 'inline' || r.width < 80 || r.height < 56) continue;           // a key's label is not a plate's contents
      if (kids.length === 1 && el.tagName === 'BUTTON') continue;
      const inset = kids.every((k) => surface(k) || k.tagName === 'BUTTON') ? Math.min(o.minInside, 6) : o.minInside;     // keys in a well (a segmented control) sit at the canvas's 6
      let worst = null;
      const inner = Math.min(...kids.map((k) => { const kr = k.getBoundingClientRect(); const m = Math.min(kr.left - r.left, r.right - kr.right, kr.top - r.top, r.bottom - kr.bottom); if (!worst || m < worst.m) worst = { m, k }; return m; }));
      if (inner < inset) out.push('R3 inside ' + Math.round(inner) + 'px < ' + inset + ': ' + name(el) + ' (child: ' + name(worst.k) + ' ' + worst.k.className.toString().slice(0, 40) + '; plate ' + [r.left, r.top, r.right, r.bottom].map(Math.round) + ', child ' + (([a]) => [a.left, a.top, a.right, a.bottom].map(Math.round))([worst.k.getBoundingClientRect()]) + ')');
    }
    // R4: one light, top left
    for (const el of els) {
      if (el.getBoundingClientRect().width < 24) continue;                              // a dot's glow is a light, not a surface
      const outer = shadows(el).filter((s) => !s.inset && s.blur >= 3);      // small keys draw a 2/3px pair with a 4px blur
      if (!outer.length) continue;
      const dark = outer.filter((s) => s.x > 0 && s.y > 0), light = outer.filter((s) => s.x < 0 && s.y < 0);
      if (outer.some((s) => (s.x > 0) !== (s.y > 0) && s.x !== 0 && s.y !== 0)) out.push('R4 crossed light: ' + name(el));
      if (dark.length && !light.length) out.push('R4 dark shadow with no light half: ' + name(el) + ' [' + getComputedStyle(el).boxShadow.slice(0, 140) + ']');
    }
    // R5: contrast on the surface behind
    const rgb = (c) => { const m = c.match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(',').map((x) => parseFloat(x)); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; };
    const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b); };
    const back = (el) => { for (let n = el; n; n = n.parentElement) { const c = rgb(getComputedStyle(n).backgroundColor); if (c && c.a > 0.95) return c; } return { r: 30, g: 32, b: 36, a: 1 }; };
    const seen = new Set();
    for (const el of els) {
      const own = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
      if (!own || el.closest('[aria-hidden="true"]')) continue;
      const cs = getComputedStyle(el); const fg = rgb(cs.color); if (!fg) continue;
      if (cs.opacity !== '1' || el.disabled || el.closest('button:disabled')) continue;   // a disabled key is allowed to recede
      const bg = back(el); const L1 = lum(fg), L2 = lum(bg);
      const ratio = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
      const key = name(el) + Math.round(ratio * 10);
      if (ratio < 4.5 && !seen.has(key)) { seen.add(key); out.push('R5 contrast ' + ratio.toFixed(2) + ' < 4.5: "' + el.textContent.trim().slice(0, 24) + '"'); }
    }
    // R6: one lit key
    const lit = [...root.querySelectorAll('.neu-af-cta')].filter(vis);
    if (lit.length > 1) out.push('R6 ' + lit.length + ' lit keys on one screen');
    // R7: nothing is covered
    for (const el of o.reach ? [] : root.querySelectorAll('button, a[href], input, textarea, select')) {
      if (!vis(el)) continue;
      const r = el.getBoundingClientRect(); const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      if (cx < 0 || cy < 0 || cx > innerWidth || cy > innerHeight) continue;            // off screen: scrolled away, not covered
      // Same for a box that scrolls its own contents (a column's plate, owner 12/25 option A):
      // a control wholly past its edge is scrolled away. overflow hidden/clip is not excused.
      let past = false;
      // Climb by what a box actually scrolls with: an absolute or fixed one goes to its containing
      // block, so a key pinned above the scroller it is a child of is never "scrolled away".
      const holder = (n) => (/(absolute|fixed)/.test(getComputedStyle(n).position) ? n.offsetParent : n.parentElement);
      for (let s = holder(el); s && !past; s = holder(s)) {
        if (!/(auto|scroll)/.test(getComputedStyle(s).overflowY) || s.scrollHeight <= s.clientHeight) continue;
        const b = s.getBoundingClientRect(); past = cy < b.top || cy > b.bottom;
      }
      if (past) continue;
      const top = document.elementFromPoint(cx, cy);
      if (!top || el.contains(top) || top.contains(el) || top.closest('[data-shell-tabs]') || top.closest('.toast')) continue;   // a receipt is a notice that retires on its own (carved, never lit)
      out.push('R7 covered by ' + name(top) + ': ' + name(el));
    }
    return out;
  }, { minGap, minInside, rhythm, reach });
  return reach ? [...found, ...(await covered(page, scope, { reach: true })).map((who) => 'R7 covered: ' + who)] : found;
}

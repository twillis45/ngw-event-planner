// ─── EVERY KEY IN THE SIDEBAR IS SEEN OR SCROLLED TO (owner 12/18/2026, "sidebar key grid clipped under After" at 860x430) ───
// On a short window the sidebar is taller than the stage. Rule: the sidebar's key area (the grid of section keys, then Search, Feeling stuck?,
// Settings) is the part that scrolls inside the sidebar; the sidebar itself never grows past the stage, and the LAST key can be scrolled to
// and then sits fully inside the sidebar. Measured: for each control in the sidebar, it is fully inside the sidebar's box, or its scroll
// container (overflow auto/scroll, inside the sidebar) can bring it fully inside. SELF-PINNED (playwright.config.mjs): it sets its own sizes.
import { test, expect, settled, openSectionByName } from './fixtures.mjs';

// The third number is how many of the rail's doors are pinned to its bottom (Search and the foot) at that height: two from 600 to 899 tall (neu-panel-top.css,
// pinned by test/theShortRailPinsSearchAndTheFoot.test.mjs), none above and below. A key may never stay behind a pinned door.
const SIZES = [[860, 430, 0], [1024, 768, 2], [1180, 820, 2], [1280, 720, 2], [1366, 768, 2], [1440, 900, 0]];

for (const [w, h, pinned] of SIZES)
  test(`every sidebar key is seen or scrolled to, Venue open — ${w}x${h}`, async ({ page }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width: w, height: h });
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.addInitScript(() => {
      localStorage.setItem('ngw-theme', 'dark');
      if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
      localStorage.setItem('ngw-hostv2-last-event', 'ev-x-wanda'); localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
      localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
    });
    await page.clock.setFixedTime(new Date('2026-11-24T10:00:00'));
    await page.goto('?elegant=1&neu=1&theme=dark'); await settled(page);
    const go = page.locator('[data-neu-calm-go]'); if (await go.count()) await go.first().click();
    await page.waitForTimeout(800);
    await page.locator('[data-shell-place]').first().click(); await page.waitForTimeout(400);
    await openSectionByName(page, 'Venue', { timeout: 6000 }); await page.waitForTimeout(1200);
    // Tall enough (900 and up): the keys through Calendar and Calls are fully inside the grid's visible box. Shorter: the WHOLE sidebar scrolls
    // (the grid is not its own small scroller), so no tile is cut mid-row inside a little window.
    const shape = await page.evaluate(() => {
      const rail = document.querySelector('.stagewrap[data-rail="1"] .srail'); const grid = rail.querySelector('.srail-g:has(.srail-prog)');
      const gb = grid.getBoundingClientRect(); const out = [];
      for (const el of grid.querySelectorAll(':scope > .srail-row')) {
        const t = (el.textContent || '').trim(); if (!/^(Calendar|Calls)/.test(t)) continue;
        const r = el.getBoundingClientRect(); if (r.bottom > gb.bottom + 0.5) out.push(t.slice(0, 10) + ' ends at ' + Math.round(r.bottom) + ', the key grid at ' + Math.round(gb.bottom));
      }
      return { tall: innerHeight >= 900, cut: out, railScrolls: /auto|scroll/.test(getComputedStyle(rail).overflowY), gridScrolls: /auto|scroll/.test(getComputedStyle(grid).overflowY) };
    });
    if (shape.tall) expect(shape.cut, 'tall enough: Calendar and Calls are fully shown').toEqual([]);
    else { expect(shape.railScrolls, 'short: the whole sidebar scrolls').toBe(true); expect(shape.gridScrolls, 'short: the key grid is not its own small scroller').toBe(false); }
    const bad = await page.evaluate((pinnedCount) => {
      const rail = document.querySelector('.stagewrap[data-rail="1"] .srail'); const rb = rail.getBoundingClientRect(); const out = [];
      const pins = [...rail.querySelectorAll('.srail-find, .srail-g:last-child')].filter((e) => getComputedStyle(e).position === 'sticky');
      if (pins.length !== pinnedCount) out.push(`${pins.length} doors are pinned to the sidebar's bottom, expected ${pinnedCount}`);
      // PAINT ORDER (Opus 12/23): a key tile that scrolls under a pinned door must not paint over it. The paint at each door's centre is the door, at rest and with the rail scrolled to its middle.
      const paintsOver = (when) => pins.forEach((p) => { const b = p.getBoundingClientRect(); const top = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); if (!top || !p.contains(top)) out.push(`${when}: the paint at the centre of ${p.className.split(' ')[0]} (${Math.round(b.top)}-${Math.round(b.bottom)}) is ${top ? (top.className || top.tagName) : 'nothing'}, not the door`); });
      paintsOver('at rest'); rail.scrollTop = Math.round((rail.scrollHeight - rail.clientHeight) / 2); paintsOver('mid-scroll'); rail.scrollTop = 0;
      const behind = (r, el) => pins.find((p) => { if (p.contains(el)) return false; const b = p.getBoundingClientRect(); return r.top < b.bottom - 0.5 && r.bottom > b.top + 0.5; });
      const hidden = (r, el) => !!behind(r, el);
      const span = (b) => Math.round(b.top) + '-' + Math.round(b.bottom);
      const stage = rail.parentElement.getBoundingClientRect();
      if (rb.bottom > stage.bottom + 1) out.push(`the sidebar ends at ${Math.round(rb.bottom)}, below the stage's ${Math.round(stage.bottom)}`);
      const inside = (r, box) => r.top >= box.top - 0.5 && r.bottom <= box.bottom + 0.5;
      const scroller = (el) => { for (let p = el.parentElement; p && p !== rail.parentElement; p = p.parentElement) { const o = getComputedStyle(p).overflowY; if ((o === 'auto' || o === 'scroll') && p.scrollHeight > p.clientHeight) return p; if (p === rail) break; } return null; };
      for (const el of rail.querySelectorAll('button, a, [role="button"]')) {
        const r = el.getBoundingClientRect(); if (r.width < 4 || r.height < 4) continue;
        const nm = (el.textContent || el.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 24);
        if (inside(r, rb) && !hidden(r, el)) { const sc = scroller(el); if (!sc || inside(r, sc.getBoundingClientRect())) continue; }
        const sc = scroller(el);
        if (!sc) { out.push(`"${nm}" is cut off by the sidebar's edge and nothing scrolls to it`); continue; }
        el.scrollIntoView({ block: 'nearest' });
        const r2 = el.getBoundingClientRect();
        if (!inside(r2, sc.getBoundingClientRect()) || !inside(r2, rb)) out.push(`"${nm}" still cut off after scrolling the key area`);
        else if (hidden(r2, el)) { const p = behind(r2, el); out.push(`"${nm}" (${span(r2)}) stays behind a pinned door (${p.className.split(' ')[0]} ${span(p.getBoundingClientRect())}) after scrolling the key area`); }
      }
      return out;
    }, pinned);
    expect(bad, 'each sidebar key is inside the sidebar, or the key area scrolls it into view').toEqual([]);
  });

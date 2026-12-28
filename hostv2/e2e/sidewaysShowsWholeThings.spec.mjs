// A PHONE TURNED SIDEWAYS SHOWS WHOLE THINGS (12/26/2026). The question's plate is one screen tall and its key is pinned over the answer's scroll box,
// so what did not fit sat half under the key ("Lean $100", "$1,136 over"), and the parts bar's "What's counted" ran off a 667px screen. Own viewports.
import { test, expect, settled, dateIn, wheelAt } from './fixtures.mjs';

const g = (n) => ({ id: 'g' + n, name: 'Guest Number' + n, rsvp: 'Maybe', email: 'g' + n + '@example.com' });
const Q = { id: 'sw', name: 'Winter Cookout', type: 'Cookout', createdAt: '2026-10-01', date: dateIn(30), startTime: '15:00', startTimeSource: 'host', venue: 'Elm Court Hall', venueAddress: '42 Elm Ct, Springfield, VA 22150',
  venueConfirmed: true, guestMode: 'list', totalBudget: 1200, guestEstimate: 8, guests: [1, 2, 3, 4, 5, 6, 7, 8].map(g), dietaryNoted: true, allergiesNoted: true, rainPlan: 'Move it indoors', must_have_moment: 'The toast', vendors: [], budget: [], timeline: [],
  foodChoices: { grill_master: 'Host grills', cooking_model: 'Host cooks everything', drinks: 'Red drink + soda + water (family-friendly)', music: 'Curated playlist + good speaker', game_day: 'No — cookout only', shade_seating: 'Existing patio/yard shade' } };
// what must be seen whole at rest: the answer's first line of content
const ASKS = {
  budget: { ev: { ...Q, totalBudget: undefined }, need: 'Lean' },
  // asks whose parts bar names its one open part (guests also nests a stepper's row in the answer row)
  guests: { ev: { ...Q, guests: [], guestEstimate: 0 }, open: true },
  food: { ev: { ...Q, dietaryNoted: false, allergiesNoted: false }, open: true },
  over: { ev: { ...Q, totalBudget: 100, budget: [{ id: 'b1', category: 'Food', label: 'Food', estimated: 900, actual: 900, amount: 900, paid: true }] }, need: ' over' },
};
for (const theme of ['dark', 'light']) for (const [w, h] of [[667, 375], [740, 360], [844, 390], [932, 430]]) for (const [name, A] of Object.entries(ASKS)) {
  test(`sideways ${w}x${h} ${theme} ${name}: the answer and the parts bar are whole, the tiles scroll into view`, async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true });
    const page = await ctx.newPage();
    try {
      await page.addInitScript(([e, t]) => {
        sessionStorage.setItem('ngw-neu-calm-seen', '1'); localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
        localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); localStorage.setItem('ngw-theme', t);
      }, [A.ev, theme]);
      await page.goto(new URL(`?elegant=1&neu=1&theme=${theme}`, test.info().project.use.baseURL).href); await settled(page);
      await page.locator('.board[data-shell-view="next"] .escreen.on .ask').waitFor(); await page.waitForTimeout(800);
      const m = await page.evaluate((need) => {
        const es = document.querySelector('.board[data-shell-view="next"] .escreen.on');
        // how much of a run of words is seen: inside every clipping box and the window, and not under something else
        const seen = (el, r) => { let t = Math.max(r.top, 0), b = Math.min(r.bottom, innerHeight), l = Math.max(r.left, 0), rt = Math.min(r.right, innerWidth);
          for (let a = el.parentElement; a && a !== document.documentElement; a = a.parentElement) { const s = getComputedStyle(a); if (s.overflowX === 'visible' && s.overflowY === 'visible') continue; const c = a.getBoundingClientRect(); t = Math.max(t, c.top); b = Math.min(b, c.bottom); l = Math.max(l, c.left); rt = Math.min(rt, c.right); }
          if (b - t < r.height - 1 || rt - l < r.width - 1) return false;
          return [r.top + 3, r.bottom - 3].every((y) => { const hit = document.elementFromPoint(r.left + r.width / 2, y); return hit && (el === hit || el.contains(hit) || hit.contains(el)); }); };
        const runs = (root) => { const out = []; const wk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
          for (let n = wk.nextNode(); n; n = wk.nextNode()) { const el = n.parentElement; const s = getComputedStyle(el); if (!n.textContent.trim() || s.visibility === 'hidden' || s.display === 'none' || el.closest('.why-off, .sr-only, .neu-dn-kicker, [data-dn-open]')) continue;
            const g2 = document.createRange(); g2.selectNodeContents(n); for (const r of g2.getClientRects()) if (r.width > 1 && r.height > 1) out.push({ t: n.textContent.trim().slice(0, 30), whole: seen(el, r) }); }
          return out; };
        const all = runs(es); const i = need ? all.findIndex((x) => x.t.includes(need.trim())) : -1;
        const prog = document.querySelector('.board[data-shell-view="next"] > .neu-dn-prog'); const col = prog.getBoundingClientRect();
        const bar = runs(prog);
        const line = prog.querySelector('button'); const count = line.querySelector('.neu-dn-count').getBoundingClientRect(); const open = line.querySelector('[data-dn-open]');
        const o = open && open.getBoundingClientRect();
        // controls of one answer row standing on another's (a list's own rows share their edges; the pinned key's row lies over the scroll box by design)
        const pinned = (e) => { for (let a = e; a && a !== es; a = a.parentElement) if (getComputedStyle(a).position === 'sticky') return true; return false; };
        const keys = [...es.querySelectorAll('.editor-slot :is(button, input)')].filter((e) => e.getClientRects().length && !e.closest('.why-off') && !pinned(e)).map((e) => ({ t: (e.textContent || e.value || e.tagName).trim().slice(0, 20), row: e.closest('.hc-row'), r: e.getBoundingClientRect() }));
        const touching = []; for (const a of keys) for (const b of keys) if (a.row !== b.row && b.r.top >= a.r.top + a.r.height / 2 && Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left) > 1 && b.r.top - a.r.bottom < 1) touching.push(a.t + ' / ' + b.t);
        return { found: i >= 0, first: i >= 0 ? all.slice(i, i + (need === 'Lean' ? 2 : 1)) : [], barCut: bar.filter((x) => !x.whole).map((x) => x.t), bar: bar.length, touching,
          past: [...line.children].filter((e) => e.getBoundingClientRect().right > col.right + 1).length,
          open: open && { sameLine: Math.abs(o.top - count.top) <= 1, lines: Math.round(o.height / count.height), width: o.width, ellipsis: getComputedStyle(open).textOverflow },
          grown: line.getBoundingClientRect().height - parseFloat(getComputedStyle(line).minHeight) };
      }, A.need || null);
      if (A.need) {
        expect(m.found, 'the premise: the answer is drawn').toBe(true);
        expect.soft(m.first.filter((x) => !x.whole).map((x) => x.t), 'the answer’s first line is whole at rest').toEqual([]);
      }
      if (A.open) {
        expect(m.open, 'the premise: the bar names the open part').toBeTruthy();
        expect.soft([m.open.sameLine, m.open.lines, m.open.ellipsis], 'the open part stays on the count’s line, ending in an ellipsis').toEqual([true, 1, 'ellipsis']);
        expect.soft(m.open.width, 'and is there to read').toBeGreaterThan(0);
      }
      expect.soft(m.touching, 'no two controls of the answer touch').toEqual([]);
      expect(m.bar, 'the premise: the parts bar has words').toBeGreaterThan(0);
      expect.soft(m.barCut, 'the parts bar is whole').toEqual([]);
      expect.soft(m.past, 'the parts bar stays inside its column').toBe(0);
      expect.soft(m.grown, 'the parts bar keeps its height').toBeLessThanOrEqual(1);
      const tiles = page.locator('.board[data-shell-view="next"] > .neu-dn-tiles');
      for (let k = 0; k < 12 && (await tiles.boundingBox()).y + (await tiles.boundingBox()).height > h; k++) { await wheelAt(page, w - 20, 50, 0, 40); await page.waitForTimeout(150); }
      const t = await tiles.boundingBox();
      expect(t.y + t.height, 'the two tiles scroll wholly into view').toBeLessThanOrEqual(h + 1);
      expect(t.y).toBeGreaterThanOrEqual(0);
    } finally { await ctx.close(); }
  });
}

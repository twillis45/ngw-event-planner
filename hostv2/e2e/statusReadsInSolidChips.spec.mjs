// ─── STATUS READS IN SOLID CHIPS, BOTH THEMES (owner, 12/5/2026: option B,
// "status in solid chips, both themes", and the toast circled in all three) ──
//
// Measured, not looked at. Every check reads computed colors in the built app
// and turns them into WCAG ratios in script:
//
//  (1) LIGHT STATUS TEXT AT 7:1: ok, warn, the link steel, danger and progress
//      each read at 7:1 on the page, on a panel, and on their own chip; the
//      chips are solid (a sidebar "Done" sits on an opaque fill), and the link
//      steel is its own color, not the secondary gray's.
//  (2) ONE BAR GREEN: a done progress segment, the budget bar's "bought" part
//      and its legend dot are one color, in both themes.
//  (3) YOU ARE HERE: the segment the Next step is about is steel, not the ink
//      (near-black in light, near-white in dark), and wears a caret under it,
//      on a phone (390), a tall iPad (834x1194) and, in the sidebar, an iPad in
//      landscape (1194x834).
//  (4) THE TOAST: "Drinks checked off — all 3." and its Undo read at 7:1 on the
//      toast in both themes, the Undo's fill stands off the toast (3:1, so it is
//      still a button), no control a host can see sits under the toast, and
//      none is left cut at the edge of the page just above it.
//
// Fake data only (@example.com); every request that is not a GET to the local
// preview is aborted.
import { test, expect, settled } from './fixtures.mjs';

const dateIn = (d) => new Date(Date.now() + d * 864e5).toISOString().slice(0, 10);
const EVENT = {
  id: 'chips-b', name: 'Test Friendsgiving', type: 'Friendsgiving', date: dateIn(24), startTime: '4:00 PM',
  venue: 'Example Hall', venueKind: 'venue', guestMode: 'count', guestEstimate: 15, guestCountSource: 'host',
  budget: [], vendors: [{ id: 'v1', name: 'Sam Example Photo', category: 'Photographer', status: 'Booked', cost: 250, depositPaid: true, depositAmt: 100 }],
  guests: ['Ana', 'Ben', 'Cara', 'Dev', 'Eli', 'Fay'].map((n, i) => ({ id: 'g' + i, name: n + ' Example', email: n.toLowerCase() + '@example.com', rsvp: i < 3 ? 'yes' : 'pending', party: 1 })),
  timeline: [], createdAt: '2026-11-20', dietaryNoted: true, hostName: 'Pat Example', totalBudget: 300,
  foodChoices: { hosting_model: 'Potluck — host makes the main, friends each bring an assigned dish', main_dish: 'Roast turkey', drinks: 'Friends bring a bottle; host covers ice, water, and something alcohol-free' },
};

const boot = async (page, [w, h], theme) => {
  await page.setViewportSize({ width: w, height: h });
  await page.route('**/*', (r) => {
    const q = r.request();
    if (q.method() !== 'GET' || !/^http:\/\/(127\.0\.0\.1|localhost):\d+\//.test(q.url())) return r.abort();
    return r.fallback();
  });
  await page.addInitScript(([e, th]) => {
    if (!sessionStorage.getItem('seeded')) {
      sessionStorage.setItem('seeded', '1');
      localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e]));
      localStorage.setItem('ngw-hostv2-last-event', e.id);
    }
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
    localStorage.setItem('ngw-analytics-notice-seen', '1');
    localStorage.setItem('ngw-theme', th);
  }, [EVENT, theme]);
  await page.goto('?elegant=1');
  await settled(page);
  await page.waitForTimeout(800);
};

// In the page: color parsing, compositing and the WCAG ratio, once.
const LIB = `
  const cv = document.createElement('canvas').getContext('2d');
  const parse = (s) => {
    const m = String(s).match(/^color\\(srgb ([\\d.e-]+) ([\\d.e-]+) ([\\d.e-]+)(?: \\/ ([\\d.]+))?\\)/);
    if (m) return { r: +m[1] * 255, g: +m[2] * 255, b: +m[3] * 255, a: m[4] === undefined ? 1 : +m[4] };
    const n = String(s).match(/^rgba?\\(([^)]+)\\)/);
    if (n) { const p = n[1].split(/[ ,/]+/).filter(Boolean).map(Number); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; }
    cv.fillStyle = '#000'; cv.fillStyle = s; const h = cv.fillStyle;
    if (h.startsWith('#')) return { r: parseInt(h.slice(1, 3), 16), g: parseInt(h.slice(3, 5), 16), b: parseInt(h.slice(5, 7), 16), a: 1 };
    const x = h.match(/[\\d.]+/g).map(Number); return { r: x[0], g: x[1], b: x[2], a: x.length > 3 ? x[3] : 1 };
  };
  const over = (t, b) => ({ r: t.r * t.a + b.r * (1 - t.a), g: t.g * t.a + b.g * (1 - t.a), b: t.b * t.a + b.b * (1 - t.a), a: 1 });
  const lin = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  const lum = (c) => 0.2126 * lin(c.r) + 0.7152 * lin(c.g) + 0.0722 * lin(c.b);
  const ratio = (a, b) => { const l1 = lum(a), l2 = lum(b); return Math.round((Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05) * 100) / 100; };
  const tok = (k) => { const i = document.createElement('i'); i.style.color = 'var(' + k + ')'; document.body.appendChild(i); const c = parse(getComputedStyle(i).color); i.remove(); return c; };
  const hex = (c) => '#' + [c.r, c.g, c.b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
`;
const inPage = (page, body, arg) => page.evaluate(new Function('arg', LIB + body), arg);

test.describe('status reads in solid chips (owner option B, 12/5/2026)', () => {
  test('light: ok, warn, link, danger and progress read at 7:1 on the page, a panel and their own solid chip', async ({ page }) => {
    await boot(page, [1194, 834], 'light');
    const r = await inPage(page, `
      const page = over(tok('--bg'), { r: 255, g: 255, b: 255, a: 1 }), card = over(tok('--card'), page);
      const fails = [];
      for (const [ink, chip] of [['--ok', '--ok-tint'], ['--warn', '--warn-tint'], ['--steel-soft', '--steel-tint'], ['--danger', '--danger-tint'], ['--progress', '--progress-tint']]) {
        const c = tok(ink), t = tok(chip);
        for (const [name, g] of [['page', page], ['panel', card], [chip + ' on the page', over(t, page)], [chip + ' on a panel', over(t, card)]]) {
          const x = ratio(over(c, g), g); if (x < 7) fails.push(ink + ' on ' + name + ': ' + x);
        }
      }
      for (const chip of ['--ok-tint', '--warn-tint', '--steel-tint']) if (tok(chip).a < 1) fails.push(chip + ' is an alpha tint, not a solid chip');
      const linkSplit = hex(tok('--steel-soft')) !== hex(tok('--ink-soft'));
      const done = [...document.querySelectorAll('[data-shell-side] .yp-st.is-done, .srail .yp-st.is-done')].filter((e) => e.getBoundingClientRect().width > 0)[0];
      let chipRow = null;
      if (done) { const cs = getComputedStyle(done); const bg = parse(cs.backgroundColor); chipRow = { solid: bg.a >= 1, ratio: ratio(over(parse(cs.color), over(bg, card)), over(bg, card)) }; }
      return { fails, linkSplit, chipRow };
    `);
    expect(r.fails, 'light status inks under 7:1, or on alpha tints').toEqual([]);
    expect(r.linkSplit, 'the link steel (--steel-soft) is its own color, not --ink-soft').toBe(true);
    expect(r.chipRow, 'the sidebar shows a Done chip').not.toBeNull();
    expect(r.chipRow.solid, 'the sidebar Done chip is a solid fill').toBe(true);
    expect(r.chipRow.ratio, 'the sidebar Done reads at 7:1 on its chip').toBeGreaterThanOrEqual(7);
  });

  for (const theme of ['light', 'dark']) {
    test(`${theme}: one green for every bar, dot and segment`, async ({ page }) => {
      await boot(page, [390, 844], theme);
      const r = await inPage(page, `
        const bg = (sel) => { const e = document.querySelector(sel); return e ? hex(parse(getComputedStyle(e).backgroundColor)) : null; };
        return { seg: bg('.pp-seg.is-done'), bought: bg('.bop-bought'), dot: bg('.bop-dot') };
      `);
      expect(r.seg, 'a done segment shows').not.toBeNull();
      expect(r.bought, 'the budget bar shows').not.toBeNull();
      expect({ bought: r.bought, dot: r.dot }, 'the budget bar and its dot are the segment green ' + r.seg).toEqual({ bought: r.seg, dot: r.seg });
    });

    for (const [vp, where] of [[[390, 844], 'phone'], [[834, 1194], 'tall iPad'], [[1194, 834], 'landscape iPad']]) {
      test(`${theme} at ${vp.join('x')}: the segment the Next step is about is steel with a caret (${where})`, async ({ page }) => {
        await boot(page, vp, theme);
        const r = await inPage(page, `
          const ink = hex(tok('--ink'));
          const vis = (e) => e && e.getBoundingClientRect().width > 0;
          let bar, caret;
          const seg = document.querySelector('.pp-seg.is-now'), tt = document.querySelector('.tt-part.is-now > i');
          const row = [...document.querySelectorAll('.srail .srail-row')].find((e) => vis(e) && e.querySelector('.yp-st.is-now'));
          if (arg === 'phone' && vis(seg)) { bar = getComputedStyle(seg).backgroundColor; caret = getComputedStyle(seg, '::after'); }
          else if (arg === 'tall iPad' && vis(tt)) { bar = getComputedStyle(tt).backgroundColor; caret = getComputedStyle(tt, '::after'); }
          else if (arg === 'landscape iPad' && row) { const l = row.querySelector('.srail-l'); bar = getComputedStyle(l, '::after').backgroundColor; caret = getComputedStyle(l, '::before'); }
          if (!bar) return { found: false };
          const b = parse(bar);
          return { found: true, ink, bar: hex(b), barAlpha: b.a, caret: caret.content !== 'none' && caret.content !== 'normal' && parseFloat(caret.borderBottomWidth) > 0 ? hex(parse(caret.borderBottomColor)) : null };
        `, where);
        expect(r.found, 'the you-are-here segment shows').toBe(true);
        expect(r.barAlpha, 'it is painted').toBeGreaterThan(0.9);
        expect(r.bar, 'it is not the ink color').not.toBe(r.ink);
        expect(r.caret, 'a caret in the same steel sits under it').toBe(r.bar);
      });
    }

    for (const vp of [[390, 844], [1194, 834]]) {
      test(`${theme} at ${vp.join('x')}: the checked-off toast reads at 7:1 and covers no control`, async ({ page }) => {
        await boot(page, vp, theme);
        await page.locator('button, [role=button], a').filter({ hasText: /^Drinks/ }).first().click();
        await page.waitForTimeout(1000);
        const sh = page.locator('.sheet').last();
        await sh.locator('.fg-head', { hasText: 'Drinks' }).click();
        await page.waitForTimeout(600);
        await sh.getByRole('button', { name: /^Check off all/ }).first().click();
        await expect(page.locator('.toast.on')).toContainText('checked off');
        await page.waitForTimeout(700);
        const r = await inPage(page, `
          const t = document.querySelector('.toast.on'), u = t.querySelector('.toast-undo');
          let g = { r: 0, g: 0, b: 0, a: 1 }; const chain = []; for (let p = t; p; p = p.parentElement) chain.push(parse(getComputedStyle(p).backgroundColor));
          for (const c of chain.reverse()) g = over(c, g);
          const fill = g, us = getComputedStyle(u), ufill = over(parse(us.backgroundColor), fill);
          const tr = t.getBoundingClientRect();
          const covered = [];
          for (const e of document.querySelectorAll('button, input, select, textarea, a[href], [role=button]')) {
            if (t.contains(e)) continue;
            const r = e.getBoundingClientRect();
            if (!r.width || !r.height || r.bottom <= tr.top || r.top >= tr.bottom || r.right <= tr.left || r.left >= tr.right) continue;
            let seen = false;
            for (let fy = 0.1; fy < 1 && !seen; fy += 0.2) for (let fx = 0.1; fx < 1 && !seen; fx += 0.2) {
              const x = r.left + r.width * fx, y = r.top + r.height * fy;
              if (x < 0 || y < 0 || x >= innerWidth || y >= innerHeight) continue;
              if (x >= tr.left && x <= tr.right && y >= tr.top && y <= tr.bottom) continue;
              const h = document.elementFromPoint(x, y); if (h && (h === e || e.contains(h))) seen = true;
            }
            if (seen) covered.push((e.innerText || e.value || e.getAttribute('aria-label') || e.tagName).replace(/\\s+/g, ' ').slice(0, 40));
          }
          // The page just above the toast's line: no control left cut at its edge.
          const line = t.parentElement.getBoundingClientRect();
          let sc = document.elementFromPoint(tr.left + tr.width / 2, line.top - 2);
          while (sc && sc !== document.body) { const o = getComputedStyle(sc).overflowY; if ((o === 'auto' || o === 'scroll') && sc.scrollHeight > sc.clientHeight + 1) break; sc = sc.parentElement; }
          const cut = [];
          if (sc && sc !== document.body) {
            const sb = sc.getBoundingClientRect().bottom;
            for (const e of sc.querySelectorAll('button, input, select, textarea, a[href], [role=button]')) {
              const r = e.getBoundingClientRect();
              if (r.height && r.top < sb - 1 && r.bottom > sb + 1) cut.push((e.innerText || e.value || e.getAttribute('aria-label') || e.tagName).replace(/\s+/g, ' ').slice(0, 40));
            }
          }
          return { text: ratio(over(parse(getComputedStyle(t).color), fill), fill), undo: ratio(over(parse(us.color), ufill), ufill), undoFill: ratio(ufill, fill), covered, cut };
        `);
        expect.soft(r.text, 'the toast text on the toast').toBeGreaterThanOrEqual(7);
        expect.soft(r.undo, 'Undo on its own fill').toBeGreaterThanOrEqual(7);
        expect.soft(r.undoFill, 'Undo\'s fill stands off the toast, so it reads as a button').toBeGreaterThanOrEqual(3);
        expect.soft(r.covered, 'controls a host can see, partly under the toast').toEqual([]);
        expect.soft(r.cut, 'controls left cut at the edge of the page above the toast').toEqual([]);
      });
    }
  }
});

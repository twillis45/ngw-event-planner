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
//  (5) PR #504 FEEDBACK (owner, 12/5/2026):
//      - the budget figures ("Expected $518 / Budget $300") and the shopping
//        list's letter badges (F, S) stay neutral: not the link steel;
//      - in light the toast is its own, lighter green, still 7:1 for its text
//        and its Undo;
//      - the toast hides nothing: text that would read where the toast's line
//        now sits (the receipt card, just above the bottom bar) still reads,
//        moved up above it, at 390 and 1194 in both themes.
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
  timeline: [], createdAt: '2026-11-20', dietaryNoted: true, allergiesNoted: true, hostName: 'Pat Example', totalBudget: 300,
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

// The shopping sheet with Drinks open: the state every toast check starts from.
const openDrinks = async (page) => {
  await page.locator('button, [role=button], a').filter({ hasText: /^Drinks/ }).first().click();
  await page.waitForTimeout(1000);
  const sh = page.locator('.sheet').last();
  await sh.locator('.fg-head', { hasText: 'Drinks' }).click();
  await page.waitForTimeout(600);
  return sh;
};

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

    test(`${theme}: the budget figures and the list's letter badges are neutral, not the link steel`, async ({ page }) => {
      await boot(page, [390, 844], theme);
      const figs = await inPage(page, `
        const f = document.querySelector('[data-bop-figures]');
        return f ? { color: hex(parse(getComputedStyle(f).color)), link: hex(tok('--steel-soft')), ink: hex(tok('--ink')) } : null;
      `);
      expect(figs, 'the budget panel shows its figures').not.toBeNull();
      expect(figs.color, 'Expected / Budget is not the link steel').not.toBe(figs.link);
      expect(figs.color, 'Expected / Budget reads in the neutral ink').toBe(figs.ink);
      await openDrinks(page);
      const b = await inPage(page, `
        const e = [...document.querySelectorAll('.sheet .fg-badge:not(.done)')].find((x) => x.getBoundingClientRect().width > 0);
        if (!e) return null;
        let g = { r: 0, g: 0, b: 0, a: 1 }; const chain = []; for (let p = e; p; p = p.parentElement) chain.push(parse(getComputedStyle(p).backgroundColor));
        for (const c of chain.reverse()) g = over(c, g);
        const ink = parse(getComputedStyle(e).color);
        return { letter: e.textContent.trim(), ink: hex(ink), fill: hex(g), link: hex(tok('--steel-soft')), linkChip: hex(over(tok('--steel-tint'), over(tok('--card'), { r: 255, g: 255, b: 255, a: 1 }))), ratio: ratio(over(ink, g), g) };
      `);
      expect(b, 'a letter badge shows on the list').not.toBeNull();
      expect(b.ink, `the ${b.letter} badge's letter is not the link steel`).not.toBe(b.link);
      if (theme === 'light') expect(b.fill, `the ${b.letter} badge is not the link's solid blue chip`).not.toBe(b.linkChip);
      expect(b.ratio, `the ${b.letter} badge's letter reads at 7:1 on its tint`).toBeGreaterThanOrEqual(7);
    });

    for (const vp of [[390, 844], [1194, 834]]) {
      test(`${theme} at ${vp.join('x')}: the checked-off toast reads at 7:1 and covers no control`, async ({ page }) => {
        await boot(page, vp, theme);
        const sh = await openDrinks(page);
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
          return { text: ratio(over(parse(getComputedStyle(t).color), fill), fill), undo: ratio(over(parse(us.color), ufill), ufill), undoFill: ratio(ufill, fill), covered, cut,
            fill: hex(fill), lighter: lum(fill) > lum(tok('--ok')), okText: hex(tok('--ok')) };
        `);
        expect.soft(r.text, 'the toast text on the toast').toBeGreaterThanOrEqual(7);
        expect.soft(r.undo, 'Undo on its own fill').toBeGreaterThanOrEqual(7);
        expect.soft(r.undoFill, 'Undo\'s fill stands off the toast, so it reads as a button').toBeGreaterThanOrEqual(3);
        expect.soft(r.covered, 'controls a host can see, partly under the toast').toEqual([]);
        expect.soft(r.cut, 'controls left cut at the edge of the page above the toast').toEqual([]);
        // #504 feedback: "slightly too dark". Light takes its own lighter green
        // (--toast-bg), not the --ok text green; the 7:1 checks above still hold.
        if (theme === 'light') expect.soft(r.lighter, `the toast ${r.fill} is lighter than the text green ${r.okText}`).toBe(true);
      });

      test(`${theme} at ${vp.join('x')}: the toast hides nothing that read above the bottom bar (the receipt card)`, async ({ page }) => {
        await boot(page, vp, theme);
        await openDrinks(page);
        // Scroll so the receipt card the check-off adds lands just above the
        // bottom bar, where the toast's line goes (the owner's shot, 390
        // light). Checked off, Drinks folds to one line and the card follows
        // the last group, so it lands about a fold line plus that group below
        // Drinks' top; aim its top ~140px above the bottom edge.
        const pre = await page.evaluate(() => {
          const b = [...document.querySelectorAll('.sheet button')].find((x) => /^Check off all/.test(x.innerText));
          let sc = b; while (sc && sc !== document.body) { const o = getComputedStyle(sc).overflowY; if ((o === 'auto' || o === 'scroll') && sc.scrollHeight > sc.clientHeight + 1) break; sc = sc.parentElement; }
          sc.setAttribute('data-test-scroller', '');
          const groups = [...sc.querySelectorAll('.fgroup')];
          const drinks = b.closest('.fgroup'), last = groups[groups.length - 1];
          const sr = sc.getBoundingClientRect();
          const lands = drinks.getBoundingClientRect().top + 56 + 12 + last.getBoundingClientRect().height + 12;
          sc.scrollTop += lands - (sr.bottom - 140);
          const br = b.getBoundingClientRect(), r2 = sc.getBoundingClientRect();
          return { top0: sc.scrollTop, bottom0: r2.bottom, buttonSeen: br.top >= r2.top && br.bottom <= r2.bottom };
        });
        expect(pre.buttonSeen, 'Check off all is on screen when it is tapped').toBe(true);
        await page.evaluate(() => [...document.querySelectorAll('.sheet button')].find((x) => /^Check off all/.test(x.innerText)).click());
        await expect(page.locator('.toast.on')).toContainText('checked off');
        await page.waitForTimeout(900);
        const r = await page.evaluate(({ top0, bottom0 }) => {
          const sc = document.querySelector('[data-test-scroller]'), t = document.querySelector('.toast.on');
          const band = t.parentElement.getBoundingClientRect(), sr = sc.getBoundingClientRect();
          // Where each line would sit had the toast's line not arrived: undo
          // whatever the page scrolled for it (d), keep the bottom edge it had.
          const d = sc.scrollTop - top0;
          const lines = [];
          const tw = document.createTreeWalker(sc, NodeFilter.SHOW_TEXT);
          for (let n; (n = tw.nextNode());) {
            if (!n.textContent.trim()) continue;
            const el = n.parentElement, cs = getComputedStyle(el);
            if (cs.visibility === 'hidden' || +cs.opacity === 0 || cs.position === 'sticky' || cs.position === 'fixed') continue;
            const rg = document.createRange(); rg.selectNodeContents(n);
            for (const q of rg.getClientRects()) if (q.width > 1 && q.height > 1) lines.push({ top: q.top, bottom: q.bottom, text: n.textContent.trim().replace(/\s+/g, ' ').slice(0, 40), card: !!el.closest('[data-receipt-total]') });
          }
          const wouldRead = (l) => l.top + d >= sr.top - 0.5 && l.bottom + d <= bottom0 + 0.5;
          const inBand = lines.filter((l) => wouldRead(l) && l.top + d < band.bottom && l.bottom + d > band.top);
          const reads = (l) => l.top >= sr.top - 0.5 && l.bottom <= sr.bottom + 0.5 && (l.bottom <= band.top + 0.5 || l.top >= band.bottom - 0.5);
          const card = document.querySelector('[data-receipt-total]'), cr = card && card.getBoundingClientRect();
          return { cardInBand: inBand.filter((l) => l.card).length, card: cr && [Math.round(cr.top + d), Math.round(cr.bottom + d)], view: [Math.round(sr.top), Math.round(bottom0)], hidden: inBand.filter((l) => !reads(l)).map((l) => l.text), d: Math.round(d), band: [Math.round(band.top), Math.round(band.bottom)] };
        }, pre);
        expect(r.cardInBand, `the receipt card ${JSON.stringify(r.card)} would read where the toast's line ${JSON.stringify(r.band)} sits, in the view ${JSON.stringify(r.view)} (the owner's state)`).toBeGreaterThan(0);
        expect(r.hidden, `text the toast's line ${JSON.stringify(r.band)} took the place of (page scrolled ${r.d}px for it)`).toEqual([]);
      });
    }
  }
});

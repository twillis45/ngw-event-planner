// ─── THE HEADLINE FIT, AFTER THE INDEPENDENT SCORE (owner 12/15/2026; score 7.4) ───────────────────────────────────────────────
// The score's matrix, kept as a machine check: 54 real labels (the 20 longest, 20 random, the 10 shortest, the edges at 40, 41, 90, 91,
// 160 and 161 characters) are swapped into the real h2.ask of the Next step, in the real page, and measured at the score's worst cells.
// Rules per cell: (1) the first line is on screen at scrollTop 0 and the keys, "N days late" and the Plan parts strip end above the
// bottom bar (the tab bar's measured top at phone widths); the headline is 4 lines or 30 percent of the screen, or, where even the 20px
// floor cannot keep the keys above the bar, it scrolls inside its own box with every word reachable. (2) A label that fits the budget at
// today's size keeps today's size, and the size moves at most 1px for one more character. (3) 200 unbroken characters wrap inside the
// card. (4) The headline is at least 1.3x the right rail's text and no lighter. (5) "Mark done" is 44px tall. Made-up plan only.
import fs from 'node:fs';
import { test, expect, settled, dateIn } from './fixtures.mjs';
import { loadRootLib } from './rootLibKit.mjs';
// heroHeadline (../../src/lib/heroAsk.js, the one producer of a hero headline) is imported inside the test: a top-level import loads a module cycle that Playwright's loader cannot link, and that aborted `playwright test --list` for the WHOLE suite.
import { ASK_MAX_LINES } from '../src/askLimits.js';   // the headline's line cap has one home; the budget below reads it

const LABEL_ = 'Buy the turkey: about a pound and a quarter per guest, in a size that fits your oven. A frozen bird now; a fresh one reserved now and picked up a day or two before. Over about 20 pounds, roast two smaller birds or a bird and a breast instead';
// Every Friendsgiving step ahead of the turkey (T-21d to T-14d), done, and every call answered: the turkey (T-7d) is the Next step, and late.
const DONE = ['t_model', 't_money', 't_invite', 't_assign', 't_assign_main', 't_assign_light', 't_order', 't_order_prepared', 't_kitchen', 't_allergy_route', 't_diet_route'];
const ID = 'e2e-hero-size';
const EVENT = {
  id: ID, name: 'Vida’s Friendsgiving', type: 'Friendsgiving', createdAt: '2026-10-01', date: dateIn(3), startTime: '16:00', startTimeSource: 'host',
  venue: 'Elm Court Hall', venueAddress: '42 Elm Ct, Springfield, VA 22150', guestMode: 'list', guestEstimate: 12, guestCountSource: 'host', totalBudget: 700, dietaryNoted: true, allergiesNoted: true,
  guests: Array.from({ length: 12 }, (_, i) => ({ id: 'g' + i, name: 'Guest Number' + i, rsvp: i < 7 ? 'Yes' : 'Pending', email: 'g' + i + '@example.com' })), vendors: [], budget: [],
  foodChoices: {
    hosting_model: 'Potluck — host makes the main, friends each bring an assigned dish', main_dish: 'Roast turkey',
    drinks: 'Friends bring a bottle; host covers ice, water, and something alcohol-free', serve_time: 'Evening, around 6 or 7',
    service_style: 'Buffet — fill a plate, sit where there is room', dietary_table: 'One or two needs — label dishes and plan a safe plate',
    diets_table: 'One or two friends — make sure each has a real dish', cost_split: 'The potluck is the split — no money changes hands',
  },
  timeline: DONE.map((t) => ({ id: `pbt-${ID}-${t}`, task: t, leadDays: -21, week: '3 weeks out', done: true, owner: '', category: 'planning', phase: 'planning' })),
};

const SEL = JSON.parse(fs.readFileSync(new URL('./heroSizeLabels.json', import.meta.url), 'utf8'));
const CELLS = process.env.HS_CELLS ? process.env.HS_CELLS.split(',').map((c) => { const [l, v] = c.split(':'); const [w, h] = v.split('x').map(Number); return [l, w, h]; }) : [['neu', 360, 740], ['neu', 360, 760], ['neu', 390, 844], ['neu', 820, 1180], ['neu', 1180, 820], ['neu', 1280, 720], ['neu', 1440, 900], ['default', 1280, 720], ['default', 1440, 900]];
const URL_LABEL = 'Buy the turkey: ' + 'https://example.com/' + 'a1b2c3d4e5'.repeat(17); // no hyphen, so the browser has no break point of its own
test.setTimeout(240_000);

for (const [look, w, h] of CELLS) {
  test(`the headline fits at ${look} look ${w}x${h}, over the score's 54 labels`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await page.addInitScript(([e]) => {
      if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
      localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id); localStorage.setItem('ngw-theme', 'dark');
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
    }, [EVENT]);
    await page.goto('?elegant=1' + (look === 'neu' ? '&neu=1' : '') + '&theme=dark');
    await settled(page); await page.waitForTimeout(1200);
    if (await page.locator('[data-neu-calm-go]').count()) await page.locator('[data-neu-calm-go]').click();
    await expect(page.locator('h2.ask').filter({ hasText: /^Buy a fresh turkey/ }).first()).toBeVisible({ timeout: 15_000 });
    await page.waitForTimeout(800);
    const measureOne = (label, atPx = 0) => page.evaluate(async ([text, atPx]) => {
      const el = [...document.querySelectorAll('h2.ask')].find((e) => /^Buy a fresh turkey|__hs__/.test(e.textContent) || e.dataset.hs) || document.querySelector('h2.ask');
      el.dataset.hs = '1'; el.textContent = text;
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      const own = (e) => [...e.childNodes].filter((c) => c.nodeType === 3).map((c) => c.textContent).join('').trim();
      const scrollers = []; for (let n = el; n; n = n.parentElement) { const o = getComputedStyle(n).overflowY; if ((o === 'auto' || o === 'scroll') && n !== el && n.scrollHeight > n.clientHeight + 1) scrollers.push(n); }
      const root = document.scrollingElement; if (root.scrollHeight > root.clientHeight + 1) scrollers.push(root);
      for (const n of scrollers) n.scrollTop = 0;
      const cs = getComputedStyle(el), a = el.getBoundingClientRect(), lh = parseFloat(cs.lineHeight), card = el.closest('.escreen') || el.parentElement;
      const btn = (t) => [...card.querySelectorAll('button')].find((b) => (b.textContent || '').trim() === t);
      const rb = (e) => (e ? e.getBoundingClientRect() : null);
      const open = rb(btn('Open the list')), done = rb(btn('Mark done'));
      const lateEl = [...document.querySelectorAll('body *')].find((e) => /^\d+ days? late$/.test(own(e)) && e.getClientRects().length);
      const kb = Math.max(open ? open.bottom : 0, done ? done.bottom : 0);
      const stripEl = [...document.querySelectorAll('body *')].filter((e) => /^Plan parts/.test(own(e)) && e.getClientRects().length && e.getBoundingClientRect().top > kb - 1).map((e) => (e.closest('button, [class*="prog"], li, div') || e).getBoundingClientRect().bottom);
      let foot = innerHeight; for (const e of document.querySelectorAll('.shell-tabs, body *')) { const c0 = getComputedStyle(e); if (!e.matches('.shell-tabs') && c0.position !== 'fixed') continue; const r = e.getBoundingClientRect(); if (r.width > innerWidth * 0.5 && r.height > 20 && r.top > innerHeight * 0.5 && (e.matches('.shell-tabs') || r.bottom >= innerHeight - 24)) foot = Math.min(foot, r.top); }
      const boxed = el.hasAttribute('data-ask-box');
      // natural: the size the screen gave it with the fit taken off
      const keep = [el.getAttribute('data-ask-fit'), el.getAttribute('data-ask-box'), el.style.getPropertyValue('--ask-fit'), el.style.getPropertyValue('--ask-max-h')];
      el.removeAttribute('data-ask-fit'); el.removeAttribute('data-ask-box');
      const nat = { fs: parseFloat(getComputedStyle(el).fontSize), h: el.getBoundingClientRect().height };
      const natKb = Math.max(...['Open the list', 'Mark done'].map((t) => { const b = btn(t); return b ? b.getBoundingClientRect().bottom : 0; }));
      const natStrip = Math.max(0, ...[...document.querySelectorAll('body *')].filter((e) => /^Plan parts/.test(own(e)) && e.getClientRects().length && e.getBoundingClientRect().top > natKb - 1).map((e) => (e.closest('button, [class*="prog"], li, div') || e).getBoundingClientRect().bottom));
      nat.over = Math.max(natKb, natStrip) - foot; nat.pushes = nat.over > 0.5;
      if (keep[0] !== null) el.setAttribute('data-ask-fit', keep[0]); if (keep[1] !== null) el.setAttribute('data-ask-box', keep[1]);
      let railFs = 0, railW = 0; for (const t of document.querySelectorAll('[data-neu-rail] .neu-rail-b.is-today .neu-rail-t, [data-neu-rail] .neu-rail-b.is-today .neu-rail-sub')) { if (!t.getClientRects().length) continue; const c = getComputedStyle(t); if (parseFloat(c.fontSize) > railFs) { railFs = parseFloat(c.fontSize); railW = parseInt(c.fontWeight, 10); } }
      const plate = (el.closest('.ecenter') || el.parentElement).getBoundingClientRect();
      // atPx: how many lines this label takes held at that size (does the extra character break a new line there?)
      let linesAt = 0;
      if (atPx) { el.setAttribute('data-ask-fit', ''); el.style.setProperty('--ask-fit', atPx + 'px'); linesAt = Math.round(el.getBoundingClientRect().height / parseFloat(getComputedStyle(el).lineHeight)); el.style.setProperty('--ask-fit', keep[2]); if (keep[0] === null) el.removeAttribute('data-ask-fit'); }
      return { linesAt, n: text.trim().length, fs: parseFloat(cs.fontSize), fw: parseInt(cs.fontWeight, 10), lh, h: a.height, lines: Math.round(a.height / lh), askTop: a.top, left: a.left, right: a.right, boxed,
        reach: boxed ? el.scrollHeight - el.clientHeight : 0, wide: el.scrollWidth > el.clientWidth + 1, plateRight: plate.right, plateLeft: plate.left,
        keysBottom: kb || null, lateBottom: lateEl ? lateEl.getBoundingClientRect().bottom : null, stripBottom: stripEl.length ? Math.max(...stripEl) : null, foot, doneH: done ? done.height : null, openH: open ? open.height : null,
        natFs: nat.fs, natH: nat.h, natPushes: nat.pushes, natOver: nat.over, foot0: foot, fit: el.hasAttribute('data-ask-fit'), railFs, railW };
    }, [label, atPx]);
    const { heroHeadline } = await loadRootLib('heroAsk.js', { bundle: true });
    const bad = []; const sizes = []; const boxed = []; const floored = [];
    for (const s of SEL) {
      // what the page draws for this step, not its raw words (a 442-character label never reaches the headline)
      const r = await measureOne(heroHeadline(s.label) || s.label); const why = [];
      if (r.askTop < 0) why.push('first line off the top');
      for (const [k, v] of [['keys', r.keysBottom], ['late', r.lateBottom], ['strip', r.stripBottom]]) if (v != null && v > r.foot + 0.5) why.push(k + ' under the bar (' + Math.round(v) + ' > ' + Math.round(r.foot) + ')');
      if (!(r.lines <= 4 || r.h <= 0.30 * h + 1 || r.boxed || r.fs <= 20.5)) why.push('headline ' + r.lines + ' lines, ' + Math.round(100 * r.h / h) + '%');
      if (r.boxed && r.h > r.foot) why.push('box taller than the screen');
      if (!r.boxed && r.wide) why.push('clipped sideways');
      if (r.right > w + 0.5 || r.left < -0.5) why.push('outside the screen');
      // "fits today's size" now means three lines or fewer (ASK_MAX_LINES, owner 12/16/2026), not four lines or 30 percent: a four-line label is set smaller on purpose
      if (!r.natPushes && r.natH <= ASK_MAX_LINES * r.natFs * 1.1 + 1 && r.fs < r.natFs - 0.01) why.push('fits at today\u2019s ' + r.natFs + 'px (h ' + Math.round(r.natH) + ', ' + Math.round(r.natOver) + ' vs the bar at ' + Math.round(r.foot0) + ') but set at ' + r.fs);
      if (r.n <= 30 && r.fit) why.push('a short label was touched');
      if (look === 'neu' && r.doneH != null && r.doneH < 43.99) why.push('Mark done ' + Math.round(r.doneH) + 'px');
      if (look === 'neu' && w >= 1180 && r.railFs && !(r.fs >= 1.3 * r.railFs - 0.01)) why.push('headline ' + r.fs + 'px under 1.3x the rail ' + r.railFs + 'px');
      if (look === 'neu' && w >= 1180 && r.railFs && r.fw < r.railW) why.push('headline lighter than the rail');
      if (why.length) bad.push(s.pb + ':' + s.id + ' (' + r.n + ') ' + why.join('; '));
      sizes.push([r.n, r.fs]); if (r.boxed) boxed.push(s.id + '(' + r.n + ')'); if (r.fs <= 20.5 && r.lines > 4 && r.h > 0.30 * h + 1) floored.push(s.id + '(' + r.n + ')');
    }
    console.log(`CELLS ${look} ${w}x${h} failing=${bad.length} of ${SEL.length} boxed=${boxed.length} [${boxed.join(' ')}] floorLimited=${floored.length} [${floored.join(' ')}]`);
    if (look === 'neu' && w >= 820 && h >= 600) expect(boxed, 'the headline never scrolls inside a box above the phone widths').toEqual([]);
    { const kinds = {}; for (const b of bad) for (const w2 of b.replace(/^[^)]*\) /, '').split('; ')) { const k = w2.replace(/\(.*\)/, '').replace(/[0-9.]+/g, 'N'); kinds[k] = (kinds[k] || 0) + 1; } console.log('KINDS ' + look + ' ' + w + 'x' + h + ' ' + JSON.stringify(kinds)); }
    expect(bad, `failing labels at ${look} ${w}x${h}`).toEqual([]);
    // (2) one more character moves the size by at most 1px or 5 percent (a line count that flips): a sweep over one long label's prefixes around the edges the steps used to have
    const base = SEL.find((s) => s.tag === 'longest').label;
    const NS = []; for (const start of [36, 88, 158]) for (let i = 0; i < 8; i++) NS.push(start + i);
    // Where the extra character breaks a new line at the size before it, the 1px limit is rounded up to the next whole pixel the fit can set
    // (owner 12/26/2026, ruling 5: 39 to 37px and 31 to 29px at a break). Everywhere else, and wherever 5 percent is already more, the limit is what it was.
    const sweep = []; for (const n of NS) { const m = await measureOne(base.slice(0, n)); sweep.push([n, m.fs, m.lines]); }
    for (let i = 1; i < sweep.length; i++) {
      const [n0, fs0, l0] = sweep[i - 1], [n1, fs1] = sweep[i];
      if (n1 !== n0 + 1) continue;
      const step = 1.01; let limit = Math.max(step, 0.05 * fs0);
      if (Math.abs(fs1 - fs0) > limit && (await measureOne(base.slice(0, n1), fs0)).linesAt > l0) {
        limit = Math.max(limit, Math.ceil(step));
        // Past 60 characters a headline has four lines (a step said whole, owner 1/2/2027), and there the break at a large size can cost 3px (48 to 45).
        // Allowed only when 45 is truly the largest that fits: one pixel more still runs to a fifth line, so it is the wrap and not a stepped size.
        if (n1 > 60 && (await measureOne(base.slice(0, n1), fs1 + 1)).linesAt > 4) limit = Math.max(limit, 3);
      }
      expect(Math.abs(fs1 - fs0), `size ${fs0} to ${fs1} for ${n0} to ${n1} characters`).toBeLessThanOrEqual(limit);
    }
    if (process.env.HERO_SHOTS) for (const tag of ['longest', 'edge41']) { await measureOne(SEL.find((x) => x.tag === tag).label); await page.screenshot({ path: `${process.env.HERO_SHOTS}/fit2-${look}-${w}x${h}-${tag}.png` }); }
    // (3) 200 unbroken characters wrap inside the card
    const u = await measureOne(URL_LABEL);
    expect.soft(u.right, 'an unbroken address stays inside the card').toBeLessThanOrEqual(u.plateRight + 1);
    expect.soft(u.left).toBeGreaterThanOrEqual(u.plateLeft - 1);
    expect.soft(u.wide, 'no sideways overflow on an unbroken address').toBe(false);
  });
}

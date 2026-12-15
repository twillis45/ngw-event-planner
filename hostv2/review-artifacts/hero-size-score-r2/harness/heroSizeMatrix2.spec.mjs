// Independent scorer's matrix: the Next step headline across labels x viewports x look x theme.
// The label is swapped into the real h2.ask in the page (and, for a build that has askSize.js, the tier size is applied the way
// askSizeProps does, from the same token numbers); heroSizeReal.spec.mjs proves that swap equals the real render on a subset.
import { test, expect, settled, dateIn } from './fixtures.mjs';
import { readFileSync, appendFileSync } from 'node:fs';
const SEL = JSON.parse(readFileSync(process.env.HS_SEL, 'utf8'));
const OUT = process.env.HS_OUT;
const BUILD = process.env.HS_BUILD || '?';
const DONE = ['t_model', 't_money', 't_invite', 't_assign', 't_assign_main', 't_assign_light', 't_order', 't_order_prepared', 't_kitchen', 't_allergy_route', 't_diet_route'];
const ID = 'e2e-hero-size';
const EVENT = {
  id: ID, name: 'Vida’s Friendsgiving', type: 'Friendsgiving', createdAt: '2026-10-01', date: dateIn(3), startTime: '16:00', startTimeSource: 'host',
  venue: 'Elm Court Hall', venueAddress: '42 Elm Ct, Springfield, VA 22150', guestMode: 'list', guestEstimate: 12, guestCountSource: 'host', totalBudget: 700, dietaryNoted: true,
  guests: Array.from({ length: 12 }, (_, i) => ({ id: 'g' + i, name: 'Guest Number' + i, rsvp: i < 7 ? 'Yes' : 'Pending', email: 'g' + i + '@example.com' })), vendors: [], budget: [],
  foodChoices: { hosting_model: 'Potluck — host makes the main, friends each bring an assigned dish', main_dish: 'Roast turkey', drinks: 'Friends bring a bottle; host covers ice, water, and something alcohol-free', serve_time: 'Evening, around 6 or 7', service_style: 'Buffet — fill a plate, sit where there is room', dietary_table: 'One or two needs — label dishes and plan a safe plate', diets_table: 'One or two friends — make sure each has a real dish', cost_split: 'The potluck is the split — no money changes hands' },
  timeline: DONE.map((t) => ({ id: `pbt-${ID}-${t}`, task: t, leadDays: -21, week: '3 weeks out', done: true, owner: '', category: 'planning', phase: 'planning' })),
};
const VPS = [[390, 844], [360, 740], [820, 1180], [1180, 820], [1280, 720], [1440, 900], [1920, 1080], [844, 390]];
const TIER_PX = [null, 30, 24, 20]; const MAXES = [40, 90, 160, Infinity];
const LOOKS = [['neu', 'dark'], ['neu', 'light'], ['default', 'dark'], ['default', 'light']];
test.setTimeout(240_000);
for (const [look, theme] of LOOKS) for (const [w, h] of VPS) {
  test(`matrix ${BUILD} ${look} ${theme} ${w}x${h}`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await page.addInitScript(([e, th]) => {
      if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
      localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id); localStorage.setItem('ngw-theme', th);
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
    }, [EVENT, theme]);
    await page.goto('?elegant=1' + (look === 'neu' ? '&neu=1' : '') + '&theme=' + theme);
    await settled(page); await page.waitForTimeout(1200);
    if (await page.locator('[data-neu-calm-go]').count()) await page.locator('[data-neu-calm-go]').click();
    const ask = page.locator('h2.ask').filter({ hasText: /^Buy the turkey/ }).first();
    try { await expect(ask).toBeVisible({ timeout: 15_000 }); } catch (e) { appendFileSync(OUT, JSON.stringify({ build: BUILD, look, theme, w, h, error: 'turkey step not the Next step: ' + (await page.locator('h2.ask').first().textContent().catch(() => 'none')) }) + '\n'); return; }
    await page.waitForTimeout(600);
    const hasTiers = false;
    for (const s of SEL) {
      await page.evaluate(([label]) => { const e = [...document.querySelectorAll('h2.ask')][0]; e.dataset.hs = '1'; e.textContent = label; }, [s.label]);
      await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 60)))));
      const r = await page.evaluate(([label, hasTiers, tierPx, maxes]) => {
        const askEl = [...document.querySelectorAll('h2.ask')].find((e) => /^Buy the turkey|__hs__/.test(e.textContent) || e.dataset.hs) || document.querySelector('h2.ask');
        
        const n = label.trim().length; const tier = maxes.findIndex((m) => n <= m);
        
        const scrollers = []; for (let n2 = askEl; n2; n2 = n2.parentElement) { const o = getComputedStyle(n2).overflowY; if ((o === 'auto' || o === 'scroll') && n2.scrollHeight > n2.clientHeight + 1) scrollers.push(n2); }
        const root = document.scrollingElement; if (root.scrollHeight > root.clientHeight + 1) scrollers.push(root);
        for (const n2 of scrollers) n2.scrollTop = 0;
        const cs = getComputedStyle(askEl), a = askEl.getBoundingClientRect(), lh = parseFloat(cs.lineHeight);
        const card = askEl.closest('.hero') || askEl.closest('.escreen') || askEl.parentElement;
        const own = (e) => [...e.childNodes].filter((c) => c.nodeType === 3).map((c) => c.textContent).join('').trim();
        const btn = (t) => [...card.querySelectorAll('button')].find((b) => (b.textContent || '').trim() === t);
        const kr = (t) => { const b = btn(t); if (!b) return null; const r2 = b.getBoundingClientRect(); return { top: r2.top, bottom: r2.bottom, h: r2.height }; };
        const open = kr('Open the list'), done = kr('Mark done');
        const lateEl = [...document.querySelectorAll('body *')].find((e) => /^\d+ days? late$/.test(own(e)) && e.getClientRects().length);
        const late = lateEl ? lateEl.getBoundingClientRect().bottom : null;
        const hint = [...document.querySelectorAll('body *')].find((e) => /^does it$/i.test(own(e)) && e.getClientRects().length);
        const kb = Math.max(open ? open.bottom : 0, done ? done.bottom : 0);
        const strip = [...document.querySelectorAll('body *')].filter((e) => /^Plan parts/.test(own(e)) && e.getClientRects().length && e.getBoundingClientRect().top > kb - 1).map((e) => (e.closest('button, [class*="prog"], li, div') || e).getBoundingClientRect().bottom);
        let chrome = innerHeight; for (const e of document.querySelectorAll('body *')) { const c2 = getComputedStyle(e); if (c2.position !== 'fixed') continue; const r3 = e.getBoundingClientRect(); if (r3.width > innerWidth * 0.5 && r3.height > 20 && r3.top > innerHeight * 0.5 && r3.bottom >= innerHeight - 1) chrome = Math.min(chrome, r3.top); }
        for (const e of document.querySelectorAll('.shell-tabs')) { const rt = e.getBoundingClientRect(); if (rt.height > 20 && rt.width > innerWidth * 0.5 && rt.top > innerHeight * 0.5) chrome = Math.min(chrome, rt.top); }
        // clipped by an ancestor that clips (not the scroller itself)
        let clipAnc = null; for (let n2 = askEl.parentElement; n2 && n2 !== document.body; n2 = n2.parentElement) { const c3 = getComputedStyle(n2); if ((c3.overflowY === 'hidden' || c3.overflowY === 'clip') ) { const rr = n2.getBoundingClientRect(); if (a.bottom > rr.bottom + 1 || a.top < rr.top - 1) { clipAnc = n2.className + ' ' + Math.round(rr.top) + '-' + Math.round(rr.bottom); break; } } }
        const sc = scrollers.find((x) => x !== root) || scrollers[0];
        const sr = sc && sc !== root ? sc.getBoundingClientRect() : { top: 0 };
        return { fs: parseFloat(cs.fontSize), lh, hh: a.height, lines: Math.round(a.height / lh), askTop: a.top, askBottom: a.bottom, scrollTop: sc ? sc.scrollTop : 0, scrollerTop: sr.top, scrollOver: sc ? sc.scrollHeight - sc.clientHeight : 0, scroller: sc ? (sc === root ? 'window' : sc.className) : null,
          late, keysBottom: kb || null, open, done, hintBottom: hint ? hint.getBoundingClientRect().bottom : null, stripBottom: strip.length ? Math.max(...strip) : null, chrome,
          ovy: cs.overflowY, boxed: askEl.hasAttribute('data-ask-box'), tab: askEl.getAttribute('tabindex'), maxh: askEl.style.getPropertyValue('--ask-max-h'), fitvar: askEl.style.getPropertyValue('--ask-fit'), clipped: askEl.scrollHeight > askEl.clientHeight + 1 || askEl.scrollWidth > askEl.clientWidth + 1, clamp: cs.webkitLineClamp, ellipsis: cs.textOverflow === 'ellipsis', clipAnc, left: a.left, right: a.right, tier };
      }, [s.label, hasTiers, TIER_PX, MAXES]);
      appendFileSync(OUT, JSON.stringify({ build: BUILD, look, theme, w, h, id: s.pb + ':' + s.id, tag: s.tag, n: s.n, ...r }) + '\n');
    }
    if (process.env.HS_SHOTS && (look === 'neu' && theme === 'dark')) { await page.screenshot({ path: `${process.env.HS_SHOTS}/${BUILD}-${look}-${theme}-${w}x${h}-lastlabel.png` }); }
  });
}

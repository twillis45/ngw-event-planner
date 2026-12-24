// ─── THE NEXT-STEP HEADLINE FITS ITS CARD (owner 12/15/2026: "just deal with the size") ───────────────────────────────────────────
// The Next step card's headline is the step's own label, word for word. It was set at one fixed display size however long it
// was: Friendsgiving's "Buy the turkey: ..." (242 characters) ran 8 to 13 lines at 36 to 52px and pushed "N days late", the
// supporting line and "Open the list" / "Mark done" to the bottom of the screen. This spec seeds that step as the Next step and
// measures it in a real browser, in the depth look (?neu=1) in both themes at 390x844, 820x1180, 1180x820 and 1440x900.
//
// THE RULE (what the leading apps do with a primary task title that can be long): Apple's Reminders and Things 3 set a task
// title at 17pt and wrap it whole; iOS Dynamic Type's largest non-display text style is Title 1, 28pt, with Title 3 at 20pt
// for a title that carries a sentence; Material's headline-small is 24sp and its title-large 22sp. Nobody sets a 240-character
// sentence at 40pt+. So: the headline occupies AT MOST 4 LINES OR AT MOST 30 PERCENT OF THE VIEWPORT'S HEIGHT, whichever is
// kinder to the text; the keys and the "N days late" line are in the first screen at 1440x900 and 820x1180; the keys are at
// least 44px; THE WHOLE HERO (card top to the "does it" hint) fits the first screen at every viewport, the headline's first line
// is visible at scrollTop 0 and the headline and the keys are on screen together without scrolling (owner 12/15, desktop Chrome: the
// first lines of the headline were scrolled off the top); and NOTHING IS CLIPPED (the text is unchanged, so the whole label must still be readable: no line clamp).
// Made-up plan only (@example.com). Mobile excluded in playwright.config.mjs (its own viewports).
import { test, expect, settled, dateIn, heroButtons, heroButtonsSelector } from './fixtures.mjs';
import fs from 'node:fs';
// HERO_HEAD_MAX is read from its one home (the lib module imports extensionless paths, which a spec cannot load)
const HERO_HEAD_MAX = +/export const HERO_HEAD_MAX = (\d+)/.exec(fs.readFileSync(new URL('../../src/lib/heroAsk.js', import.meta.url), 'utf8'))[1];
const LABEL = 'Buy the turkey: about a pound and a quarter per guest, in a size that fits your oven. A frozen bird now; a fresh one reserved now and picked up a day or two before. Over about 20 pounds, roast two smaller birds or a bird and a breast instead';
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
const VIEWPORTS = [{ w: 390, h: 844 }, { w: 820, h: 1180 }, { w: 1180, h: 820 }, { w: 1280, h: 720 }, { w: 1440, h: 900 }];
const BUDGET = { lines: 4, share: 0.30 };

const boot = async (page, { w, h }, look, theme) => {
  await page.setViewportSize({ width: w, height: h });
  await page.addInitScript(([e, th]) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id); localStorage.setItem('ngw-theme', th);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, [EVENT, theme]);
  await page.goto('?elegant=1' + (look === 'neu' ? '&neu=1' : '') + '&theme=' + theme);
  await settled(page);
  await page.waitForTimeout(1200);
  if (await page.locator('[data-neu-calm-go]').count()) await page.locator('[data-neu-calm-go]').click();
  const ask = page.locator('h2.ask').filter({ hasText: /^Buy the turkey/ }).first();
  await expect(ask, 'the turkey step is the Next step').toBeVisible({ timeout: 15_000 });
  await page.waitForTimeout(800);
  return ask;
};

const measure = (ask) => ask.evaluate((el) => {
  const cs = getComputedStyle(el), r = el.getBoundingClientRect(), lh = parseFloat(cs.lineHeight);
  return { text: el.textContent, fs: parseFloat(cs.fontSize), lh, h: r.height, lines: Math.round(r.height / lh), left: r.left, right: r.right,
    // clipped means the box hides what overflows it: a visible overflow (a line box a pixel or two taller than the box) hides nothing
    clipped: (el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1) && (cs.overflowY !== 'visible' || cs.overflowX !== 'visible'), dims: [el.scrollHeight, el.clientHeight, el.scrollWidth, el.clientWidth].join('/'), clamp: cs.webkitLineClamp, ellipsis: cs.textOverflow === 'ellipsis', overflow: cs.overflow };
});

for (const look of ['neu', 'default']) for (const theme of ['dark', 'light']) {
  if (look === 'default' && theme === 'light') continue;
  for (const vp of VIEWPORTS) {
    test(`the headline of a 242-character step fits its card: ${look} look, ${theme}, ${vp.w}x${vp.h}`, async ({ page }) => {
      const ask = await boot(page, vp, look, theme);
      const m = await measure(ask);
      if (process.env.HERO_SHOTS) await page.screenshot({ path: process.env.HERO_SHOTS + `/after-${look}-${theme}-${vp.w}x${vp.h}.png` });
      // THE DELIBERATE CUT (owner 12/16/2026, heroHeadline): the headline is the step's first clause that fits HERO_HEAD_MAX, else its words cut at a
      // word; the whole label lives in the card under it. So the headline is a word-prefix of the label, no longer than the cap, with the label's
      // next character a space or a clause mark, and never a cut inside a word. Anything looser (a mid-word cut, other words) fails.
      const head = m.text.replace(/[.…]$/, '');
      expect.soft(LABEL.startsWith(head) && head.length >= 12 && head.length <= HERO_HEAD_MAX && /^[\s:;,]/.test(LABEL.slice(head.length)),
        `the headline is a word-prefix of the label (cap ${HERO_HEAD_MAX}), cut at a space or a clause mark: "${m.text}"`).toBe(true);
      expect.soft(m.lines <= BUDGET.lines || m.h <= BUDGET.share * vp.h,
        `headline is ${m.lines} lines, ${Math.round(m.h)}px of ${vp.h}px (${Math.round(100 * m.h / vp.h)}%) at ${m.fs}px; the budget is ${BUDGET.lines} lines or ${BUDGET.share * 100}%`).toBe(true);
      expect.soft(m.clipped, 'no clipped text (scrollH/clientH/scrollW/clientW ' + m.dims + ')').toBe(false);
      expect.soft(m.clamp === 'none' || m.clamp === undefined || m.clamp === '', 'no line clamp').toBe(true);
      expect.soft(m.ellipsis, 'no ellipsis').toBe(false);
      expect.soft(m.left, 'inside the viewport on the left').toBeGreaterThanOrEqual(0);
      expect.soft(m.right, 'inside the viewport on the right').toBeLessThanOrEqual(vp.w);
      if (look !== 'neu') return;
      // THE WHOLE HERO, at scrollTop 0 on the real scroll container (an inner element or the window): headline top, keys bottom, card top to hint bottom.
      const fit = await page.evaluate((litSel) => {
        const askEl = [...document.querySelectorAll('h2.ask')].find((e) => /^Buy the turkey/.test(e.textContent));
        const scrollers = []; for (let n = askEl; n; n = n.parentElement) { const o = getComputedStyle(n).overflowY; if ((o === 'auto' || o === 'scroll') && n.scrollHeight > n.clientHeight + 1) scrollers.push(n); }
        const root = document.scrollingElement; if (root.scrollHeight > root.clientHeight + 1) scrollers.push(root);
        const info = scrollers.map((n) => (n === root ? 'window' : (n.tagName.toLowerCase() + '.' + String(n.className).trim().split(/\s+/).join('.'))) + ' overflow ' + (n.scrollHeight - n.clientHeight) + 'px');
        for (const n of scrollers) n.scrollTop = 0;
        const card = askEl.closest('.hero') || askEl.closest('.escreen');
        const own = (e) => [...e.childNodes].filter((c) => c.nodeType === 3).map((c) => c.textContent).join('').trim();
        const hint = [...document.querySelectorAll('body *')].find((e) => /^does it$/i.test(own(e)) && e.getClientRects().length);
        // THE LIT KEY IS FOUND BY WHAT IT IS, NOT BY ITS WORDS (owner 12/16/2026: the one lit key names the next work, so its label is the step's own, here "Buy the turkey"): the hero's one .cta that is not soft, wherever the shell draws it (fixtures heroButtonsSelector).
        const lit = document.querySelector(litSel);
        const keys = [lit, ...['Mark done'].map((t) => [...card.querySelectorAll('button')].find((b) => (b.textContent || '').trim() === t))];
        const a = askEl.getBoundingClientRect(), c = card.getBoundingClientRect();
        // fixed chrome that sits over the bottom of the screen (the phone's tab bar): the card must clear it
        let chrome = innerHeight; for (const e of document.querySelectorAll('.shell-tabs, body *')) { const cs = getComputedStyle(e); if (cs.position !== 'fixed' && !e.matches('.shell-tabs')) continue; const r = e.getBoundingClientRect(); if (r.width > innerWidth * 0.5 && r.height > 20 && r.top > innerHeight * 0.5 && (e.matches('.shell-tabs') || r.bottom >= innerHeight - 1)) chrome = Math.min(chrome, r.top); }
        const kb = Math.max(...keys.map((k) => (k ? k.getBoundingClientRect().bottom : 0)));
        const strip = [...document.querySelectorAll('body *')].filter((e) => /^Plan parts/.test(own(e)) && e.getClientRects().length && e.getBoundingClientRect().top > kb - 1).map((e) => (e.closest('button, [class*="prog"], li, div') || e).getBoundingClientRect().bottom);
        const heroBottom = Math.max(kb, hint ? hint.getBoundingClientRect().bottom : 0, ...strip);
        return { scrollers: info, heroBottom, askTop: a.top, askBottom: a.bottom, keysBottom: Math.max(...keys.map((k) => (k ? k.getBoundingClientRect().bottom : 0))), cardTop: c.top, cardBottom: c.bottom, hintBottom: hint ? hint.getBoundingClientRect().bottom : null, cardCls: card.className, what: [...document.querySelectorAll('[data-dn-prog-line], .hero.elegant ~ *')].slice(0, 3).map((e) => e.className + ':' + Math.round(e.getBoundingClientRect().top) + '-' + Math.round(e.getBoundingClientRect().bottom)), chrome };
      }, heroButtonsSelector('.cta:not(.soft)'));
      console.log('HEROFIT ' + look + ' ' + theme + ' ' + vp.w + 'x' + vp.h + ' ' + JSON.stringify(fit));
      expect.soft(fit.askTop, 'the headline starts on screen at scrollTop 0').toBeGreaterThanOrEqual(0);
      expect.soft(fit.keysBottom, 'the keys are on screen with the headline, nothing scrolled (chrome starts at ' + fit.chrome + ')').toBeLessThanOrEqual(fit.chrome);
      expect.soft(fit.heroBottom, 'the whole hero (headline, late line, keys, the Plan parts strip, the "does it" hint where there is one) ends above the chrome at ' + fit.chrome).toBeLessThanOrEqual(fit.chrome);
      // The late line and the keys: on the first screen where the screen is tall enough to hold a card (820x1180, 1440x900), 44px keys everywhere.
      const late = page.locator('.hero.elegant').getByText(/^\d+ days? late$/).first();
      const open = heroButtons(page, '.cta:not(.soft)').first();
      const done = page.getByRole('button', { name: 'Mark done', exact: true }).first();
      await expect(late, '"N days late" is on the card').toBeVisible();
      for (const [name, loc] of [['late line', late], ['the lit key', open], ['Mark done', done]]) {
        await expect(loc, name).toBeVisible();
        const r = await loc.evaluate((el) => { const b = el.getBoundingClientRect(); return { top: b.top, bottom: b.bottom, h: b.height }; });
        if (vp.w === 820 || vp.w === 1440) { expect.soft(r.top, name + ' top is on the first screen').toBeGreaterThanOrEqual(0); expect.soft(r.bottom, name + ' bottom is on the first screen').toBeLessThanOrEqual(vp.h); }
        console.log('KEY ' + vp.w + 'x' + vp.h + ' ' + name + ' ' + Math.round(r.h) + 'px');
        // "Mark done" is a quiet .mini key, 32px tall by its own rule: a separate defect from the size (reported, not part of this fix).
        if (name === 'the lit key') expect(r.h, name + ' is at least 44px tall').toBeGreaterThanOrEqual(44);
      }
    });
  }
}

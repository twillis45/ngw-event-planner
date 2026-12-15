import { test, expect, settled, dateIn } from './fixtures.mjs';
import { readFileSync, appendFileSync, mkdirSync } from 'node:fs';
const SEL = JSON.parse(readFileSync(process.env.HS_SEL, 'utf8'));
const OUT = process.env.HS_OUT, SHOTS = process.env.HS_SHOTS, BUILD = process.env.HS_BUILD;
mkdirSync(SHOTS, { recursive: true });
const DONE = ['t_model', 't_money', 't_invite', 't_assign', 't_assign_main', 't_assign_light', 't_order', 't_order_prepared', 't_kitchen', 't_allergy_route', 't_diet_route'];
const ID = 'e2e-hero-size';
const EVENT = { id: ID, name: 'Vida’s Friendsgiving', type: 'Friendsgiving', createdAt: '2026-10-01', date: dateIn(3), startTime: '16:00', startTimeSource: 'host', venue: 'Elm Court Hall', venueAddress: '42 Elm Ct, Springfield, VA 22150', guestMode: 'list', guestEstimate: 12, guestCountSource: 'host', totalBudget: 700, dietaryNoted: true,
  guests: Array.from({ length: 12 }, (_, i) => ({ id: 'g' + i, name: 'Guest Number' + i, rsvp: i < 7 ? 'Yes' : 'Pending', email: 'g' + i + '@example.com' })), vendors: [], budget: [],
  foodChoices: { hosting_model: 'Potluck — host makes the main, friends each bring an assigned dish', main_dish: 'Roast turkey', drinks: 'Friends bring a bottle; host covers ice, water, and something alcohol-free', serve_time: 'Evening, around 6 or 7', service_style: 'Buffet — fill a plate, sit where there is room', dietary_table: 'One or two needs — label dishes and plan a safe plate', diets_table: 'One or two friends — make sure each has a real dish', cost_split: 'The potluck is the split — no money changes hands' },
  timeline: DONE.map((t) => ({ id: `pbt-${ID}-${t}`, task: t, leadDays: -21, week: '3 weeks out', done: true, owner: '', category: 'planning', phase: 'planning' })) };

const longest = SEL.filter((s) => s.tag === 'longest')[0].label;
const EX = { url: 'Share the planning doc: https://example.com/' + 'plan/with/a/very/long/path/'.repeat(7) + 'index.html?utm=1', longword: 'Send the invite to ' + 'Supercalifragilisticexpialidocious'.repeat(2) + ' and her family', accent: 'Reserve the Cancún villa and confirm the café near the Zócalo before the quinceañera', emoji: 'Pick the playlist 🎶🎉 and the cake 🎂🍰 for the party 🥳 tonight, then confirm the DJ 🎧 and the sitter 👶 by Friday' };
const swap = (page, label) => page.evaluate((label) => new Promise((res) => { const el = document.querySelector('h2.ask'); el.textContent = label; for (let n = el; n; n = n.parentElement) if (n.scrollTop) n.scrollTop = 0; requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(res, 40))); }), label);
const meas = (page) => page.evaluate(() => { const el = document.querySelector('h2.ask'); const cs = getComputedStyle(el), r = el.getBoundingClientRect(); return { fs: parseFloat(cs.fontSize), hh: r.height, lines: Math.round(r.height / parseFloat(cs.lineHeight)), left: r.left, right: r.right, sw: el.scrollWidth, cw: el.clientWidth, boxed: el.hasAttribute('data-ask-box'), tab: el.getAttribute('tabindex'), sh: el.scrollHeight, ch: el.clientHeight, ow: cs.overflowWrap, ovy: cs.overflowY, role: el.getAttribute('role'), label: el.getAttribute('aria-label'), outline: cs.outlineStyle + ' ' + cs.outlineWidth }; });
const boot = async (page, w, h, look, theme) => {
  await page.setViewportSize({ width: w, height: h });
  await page.addInitScript(([e, th]) => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id); localStorage.setItem('ngw-theme', th); localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, [EVENT, theme]);
  await page.goto('?elegant=1' + (look === 'neu' ? '&neu=1' : '') + '&theme=' + theme); await settled(page); await page.waitForTimeout(1200);
  if (await page.locator('[data-neu-calm-go]').count()) await page.locator('[data-neu-calm-go]').click();
  await expect(page.locator('h2.ask').first()).toBeVisible({ timeout: 15000 }); await page.waitForTimeout(800);
};
test.setTimeout(300_000);
for (const [w, h] of [[1440, 900], [1180, 820], [390, 844], [360, 740], [820, 1180]]) test(`sweep ${w}x${h}`, async ({ page }) => {
  await boot(page, w, h, 'neu', 'dark');
  const out = [];
  for (let n = 14; n <= longest.length; n++) { await swap(page, longest.slice(0, n)); const m = await meas(page); out.push([n, m.fs, m.lines, Math.round(m.hh), m.boxed ? 1 : 0]); }
  appendFileSync(process.env.HS_OUT, JSON.stringify({ kind: 'sweep', w, h, rows: out }) + '\n');
});
test('box behavior 360x740 and 390x844 and 844x390', async ({ page }) => {
  for (const [w, h] of [[360, 740], [390, 844], [844, 390]]) {
    await boot(page, w, h, 'neu', 'dark'); await swap(page, longest);
    const m0 = await meas(page);
    const res = { kind: 'box', w, h, ...m0 };
    if (m0.boxed) {
      await page.screenshot({ path: `${SHOTS}/r2-neu-dark-${w}x${h}-boxed-top.png` });
      // reach it by keyboard: Tab from the top until it has focus
      await page.evaluate(() => { document.activeElement && document.activeElement.blur(); window.scrollTo(0, 0); });
      let hit = -1; for (let i = 0; i < 40; i++) { await page.keyboard.press('Tab'); const is = await page.evaluate(() => document.activeElement && document.activeElement.matches('h2.ask')); if (is) { hit = i + 1; break; } }
      res.tabsToReach = hit;
      if (hit > 0) {
        res.focusOutline = await page.evaluate(() => { const c = getComputedStyle(document.activeElement); return c.outlineStyle + ' ' + c.outlineWidth + ' ' + c.outlineColor + ' | shadow ' + c.boxShadow.slice(0, 60); });
        const st0 = await page.evaluate(() => document.querySelector('h2.ask').scrollTop);
        for (let i = 0; i < 12; i++) await page.keyboard.press('PageDown');
        res.scrollTopAfterKeys = await page.evaluate(() => { const e = document.querySelector('h2.ask'); return { top: e.scrollTop, max: e.scrollHeight - e.clientHeight }; }); res.scrollTopBefore = st0;
        await page.screenshot({ path: `${SHOTS}/r2-neu-dark-${w}x${h}-boxed-focus-scrolled.png` });
      }
      res.aria = await page.locator('h2.ask').ariaSnapshot().catch((e) => 'ERR ' + e.message);
      res.textLen = await page.evaluate(() => document.querySelector('h2.ask').textContent.length);
    }
    appendFileSync(process.env.HS_OUT, JSON.stringify(res) + '\n');
  }
});
for (const [name, w, h, look, theme] of [['1440x900', 1440, 900, 'neu', 'dark'], ['1440x900', 1440, 900, 'neu', 'light'], ['390x844', 390, 844, 'neu', 'dark'], ['360x740', 360, 740, 'neu', 'light'], ['1440x900', 1440, 900, 'default', 'dark'], ['390x844', 390, 844, 'default', 'dark'], ['720x450z200', 720, 450, 'neu', 'dark'], ['360x225z400', 360, 225, 'neu', 'dark']]) test(`shots ${name} ${look} ${theme}`, async ({ page }) => {
  await boot(page, w, h, look, theme);
  const sets = [['442', longest], ['edge40', SEL.find((s) => s.tag === 'edge40').label], ['edge41', SEL.find((s) => s.tag === 'edge41').label], ['short', SEL.filter((s) => s.tag === 'shortest')[0].label], ['accent', EX.accent]];
  if (look === 'neu' && theme === 'dark' && w > 1000) sets.push(['url', EX.url], ['longword', EX.longword], ['emoji', EX.emoji]);
  if (look === 'neu' && theme === 'dark' && w < 400) sets.push(['url', EX.url], ['longword', EX.longword]);
  for (const [k, label] of sets) { await swap(page, label); const m = await meas(page); appendFileSync(process.env.HS_OUT, JSON.stringify({ kind: 'shot', name, look, theme, k, n: label.length, ...m }) + '\n'); if (['442', 'edge40', 'edge41', 'short', 'url'].includes(k)) await page.screenshot({ path: `${SHOTS}/r2-${look}-${theme}-${name}-${k}.png` }); }
});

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

test.setTimeout(120_000);
test('keyboard and wheel scroll the boxed headline at 360x740', async ({ page }) => {
  await boot(page, 360, 740, 'neu', 'dark'); await swap(page, longest);
  const out = { kind: 'keys' };
  const st = () => page.evaluate(() => { const e = document.querySelector('h2.ask'); return [Math.round(e.scrollTop), e.scrollHeight - e.clientHeight, document.activeElement === e, Math.round(document.querySelector('.app') ? document.querySelector('.app').scrollTop : -1)]; });
  await page.locator('h2.ask').focus(); out.focused = await st();
  for (const k of ['ArrowDown', 'ArrowDown', 'PageDown', 'Space', 'End']) { await page.keyboard.press(k); await page.waitForTimeout(150); out[k + '_after'] = await st(); }
  await page.evaluate(() => { document.querySelector('h2.ask').scrollTop = 0; }); await page.locator('h2.ask').focus();
  const b = await page.locator('h2.ask').boundingBox(); await page.mouse.move(b.x + 50, b.y + 40); await page.mouse.wheel(0, 120); await page.waitForTimeout(250); out.wheel = await st();
  // is the key listener eating the keys? ask the page
  out.listeners = await page.evaluate(() => { const r = []; const orig = []; return 'n/a'; });
  appendFileSync(process.env.HS_OUT, JSON.stringify(out) + '\n');
  await page.evaluate(() => { const e = document.querySelector('h2.ask'); e.scrollTop = e.scrollHeight; });
  await page.waitForTimeout(150); await page.screenshot({ path: `${SHOTS}/r2-neu-dark-360x740-boxed-scrolled-to-end.png` });
});

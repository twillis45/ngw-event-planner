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
const by = (tag) => SEL.find((s) => s.tag === tag).label;
const EXTRA = {
  accent: 'Reserve the Cancún villa and confirm the café near the Zócalo before the quinceañera',
  longword: 'Send the invite to ' + 'Supercalifragilisticexpialidocious'.repeat(2) + ' and her family',
  url: 'Share the planning doc: https://example.com/' + 'plan/with/a/very/long/path/'.repeat(7) + 'index.html?utm=1',
  emoji: 'Pick the playlist 🎶🎉 and the cake 🎂🍰 for the party 🥳 tonight, then confirm the DJ 🎧 and the sitter 👶 by Friday',
};
const CASES = [['1440x900', 1440, 900, 'neu', 'dark'], ['390x844', 390, 844, 'neu', 'dark'], ['1440x900', 1440, 900, 'neu', 'light'], ['1440x900', 1440, 900, 'default', 'dark'], ['844x390', 844, 390, 'neu', 'dark'], ['720x450z200', 720, 450, 'neu', 'dark'], ['360x225z400', 360, 225, 'neu', 'dark']];
const TIER_PX = [null, 30, 24, 20], MAXES = [40, 90, 160, Infinity];
test.setTimeout(300_000);
for (const [name, w, h, look, theme] of CASES) test(`shots ${BUILD} ${name} ${look} ${theme}`, async ({ page }) => {
  await page.setViewportSize({ width: w, height: h });
  await page.addInitScript(([e, th]) => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id); localStorage.setItem('ngw-theme', th); localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, [EVENT, theme]);
  await page.goto('?elegant=1' + (look === 'neu' ? '&neu=1' : '') + '&theme=' + theme); await settled(page); await page.waitForTimeout(1200);
  if (await page.locator('[data-neu-calm-go]').count()) await page.locator('[data-neu-calm-go]').click();
  await expect(page.locator('h2.ask').first()).toBeVisible({ timeout: 15000 }); await page.waitForTimeout(600);
  const hasTiers = await page.locator('h2.ask').first().evaluate((el) => el.hasAttribute('data-ask-tier'));
  const set = (label) => page.evaluate(([label, hasTiers, tierPx, maxes]) => { const el = document.querySelector('h2.ask'); el.textContent = label; const t = maxes.findIndex((m) => label.trim().length <= m); if (hasTiers && tierPx[t]) el.style.setProperty('font-size', tierPx[t] + 'px', 'important'); else el.style.removeProperty('font-size'); for (let n = el; n; n = n.parentElement) if (n.scrollTop) n.scrollTop = 0; }, [label, hasTiers, TIER_PX, MAXES]);
  const sets = name.startsWith('1440x900') && look === 'neu' && theme === 'dark' ? [['442', by('longest')], ['edge40', by('edge40')], ['edge41', by('edge41')], ['edge90', by('edge90')], ['edge91', by('edge91')], ['short', SEL.filter((s) => s.tag === 'shortest')[0].label], ['accent', EXTRA.accent], ['longword', EXTRA.longword], ['url', EXTRA.url], ['emoji', EXTRA.emoji]] : [['442', by('longest')], ['short', SEL.filter((s) => s.tag === 'shortest')[0].label], ['edge41', by('edge41')]];
  for (const [k, label] of sets) {
    await set(label); await page.waitForTimeout(150);
    const m = await page.evaluate(() => { const el = document.querySelector('h2.ask'); const r = el.getBoundingClientRect(), cs = getComputedStyle(el); const sc = (() => { for (let n = el; n; n = n.parentElement) { const o = getComputedStyle(n).overflowY; if ((o === 'auto' || o === 'scroll') && n.scrollHeight > n.clientHeight) return n; } return document.scrollingElement; })(); return { fs: parseFloat(cs.fontSize), lines: Math.round(r.height / parseFloat(cs.lineHeight)), hh: r.height, left: r.left, right: r.right, sw: el.scrollWidth, cw: el.clientWidth, docSW: document.documentElement.scrollWidth, innerW: innerWidth, hscroll: sc.scrollWidth > sc.clientWidth + 1, ow: cs.overflowWrap, wb: cs.wordBreak, hy: cs.hyphens }; });
    // fit-to-box: the largest size in [20,52] that keeps the headline within 4 lines or 30 percent of the viewport
    const fit = await page.evaluate(([vh]) => { const el = document.querySelector('h2.ask'); const keep = el.style.getPropertyValue('font-size'), pr = el.style.getPropertyPriority('font-size'); let best = 20; for (let s = 52; s >= 20; s--) { el.style.setProperty('font-size', s + 'px', 'important'); const r = el.getBoundingClientRect(), lh = parseFloat(getComputedStyle(el).lineHeight); if (Math.round(r.height / lh) <= 4 || r.height <= 0.3 * vh) { best = s; break; } } if (keep) el.style.setProperty('font-size', keep, pr); else el.style.removeProperty('font-size'); return best; }, [h]);
    appendFileSync(OUT, JSON.stringify({ build: BUILD, name, look, theme, k, n: label.length, ...m, fitBoxPx: fit }) + '\n');
    if (['442', 'short', 'edge40', 'edge41', 'accent', 'url'].includes(k)) await page.screenshot({ path: `${SHOTS}/${BUILD}-${look}-${theme}-${name}-${k}.png` });
  }
});

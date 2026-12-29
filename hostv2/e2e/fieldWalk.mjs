// The walk: every part of the plan ahead, then (depth 1) each button on the part, and (depth 2) each button on whatever sheet that opened,
// calling `at(screenName)` on every state reached. Destructive or outbound buttons are never pressed. A screen that cannot be reached is logged.
const PARTS = ['venue', 'guests', 'food', 'budget', 'vendors', 'space', 'seating', 'decisions', 'tasks', 'calendar', 'risks', 'messages', 'split', 'meaning', 'family', 'cohosts', 'ask', 'help', 'settings', 'pass'];
const DANGER = /delete|remove|send|pay\b|paid|text |call |email|share|copy|sign|reset|clear|log ?out|upgrade|buy|order|cart|instacart|publish|undo|decline|cancel|not coming|erase|close|back|done|save|skip/i;
const SURFACE = '.sheet, [role="dialog"][aria-modal="true"], [data-part-surface], [data-dp-plate]';
const BTN = '.sheet button, [role="dialog"] button, [data-part-surface] button, [data-dp-plate] button';

const labelOf = (el) => (el.getAttribute('aria-label') || el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 40);
const buttonsIn = (page, scope) => page.locator(scope).evaluateAll((els) => els.filter((e) => e.getClientRects().length && !e.disabled && !e.closest('[hidden]')).map((e) => (e.getAttribute('aria-label') || e.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 40)).filter((t) => t && t.length >= 1));

export const walk = async (page, vp, at, log = console.log, { parts = PARTS, maxButtons = 16, maxInner = 8 } = {}) => {
  const wide = vp.w >= 1024;
  const calm = page.locator('[data-neu-calm-go]'); if (await calm.count()) await calm.click().catch(() => {});
  await page.waitForTimeout(600);
  await at('next-step');
  const search = page.getByRole('button', { name: /^Search/ }).first();
  if (await search.count()) { await search.click().catch(() => {}); await page.waitForTimeout(600); await at('search'); await page.keyboard.press('Escape'); await page.waitForTimeout(300); }
  const plan = async () => { await page.keyboard.press('Escape').catch(() => {}); await (wide ? page.locator('[data-shell-place="plan"]') : page.locator('[data-shell-tab="plan"]')).click({ timeout: 3000 }).catch(() => {}); await page.waitForTimeout(450); };
  const openPart = async (k) => {
    await plan();
    const row = page.locator('[data-yp-section="' + k + '"], [data-yp-part="' + k + '"]').first();
    if (!(await row.count())) return false;
    await row.scrollIntoViewIfNeeded().catch(() => {});
    await row.click({ timeout: 4000 }).catch(() => {});
    await page.waitForTimeout(850);
    return (await page.locator(SURFACE).count()) > 0;
  };
  await plan(); await at('your-plan');
  for (const k of parts) {
    if (!(await openPart(k))) { log('UNREACHED part-' + k); continue; }
    await at('part-' + k);
    const names = [...new Set(await buttonsIn(page, BTN))].filter((n) => !DANGER.test(n)).slice(0, maxButtons);
    for (const n of names) {
      if ((await page.locator(SURFACE).count()) === 0 && !(await openPart(k))) break;
      const before = await page.locator('.sheet, [role="dialog"][aria-modal="true"]').count();
      await page.locator(BTN).filter({ hasText: n }).first().click({ timeout: 2000 }).catch(() => {});
      await page.waitForTimeout(550);
      await at('part-' + k + ' > ' + n);
      const after = await page.locator('.sheet, [role="dialog"][aria-modal="true"]').count();
      if (after > before) {
        const inner = [...new Set(await buttonsIn(page, '.sheet:last-of-type button, [role="dialog"]:last-of-type button'))].filter((m) => !DANGER.test(m) && m !== n).slice(0, maxInner);
        for (const m of inner) {
          if ((await page.locator('.sheet, [role="dialog"][aria-modal="true"]').count()) <= before) break;
          await page.locator('.sheet:last-of-type button, [role="dialog"]:last-of-type button').filter({ hasText: m }).first().click({ timeout: 1800 }).catch(() => {});
          await page.waitForTimeout(450);
          await at('part-' + k + ' > ' + n + ' > ' + m);
        }
      }
      await page.keyboard.press('Escape'); await page.waitForTimeout(350);
    }
  }
  await (wide ? page.locator('[data-shell-place="day"]') : page.locator('[data-shell-tab="day"]')).click({ timeout: 3000 }).catch(() => {}); await page.waitForTimeout(800); await at('the-day');
  await (wide ? page.locator('[data-shell-place="after"]') : page.locator('[data-shell-tab="after"]')).click({ timeout: 3000 }).catch(() => {}); await page.waitForTimeout(800); await at('after');
};

// ── Targeted flows the generic walk cannot reach: each is its own boot, and each says so when it cannot be reached. ──
import { settled, openSectionByName, quietDateIn, dateIn } from './fixtures.mjs';

const FOOD_PLAN = () => ({ id: 'food-parity', name: 'Game night', type: 'Watch Party', createdAt: '2026-11-20', date: quietDateIn(30),
  guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', guests: [], budget: [], timeline: [], vendors: [], totalBudget: 300, venueZip: '20707' });
const PAST_PLAN = () => ({ id: 'e2e-field-after', name: 'Rosa’s Harvest Dinner', type: 'Dinner Party', createdAt: '2026-10-01', date: dateIn(-2), startTime: '18:00', startTimeSource: 'host', venue: 'Elm Court Hall', venueAddress: '42 Elm Ct, Springfield, VA 22150', guestMode: 'list', guestEstimate: 6, guestCountSource: 'host',
  guests: [{ id: 'g1', name: 'Jordan Hale', rsvp: 'Yes', email: 'jordan@example.com' }, { id: 'g2', name: 'Dee Park', rsvp: 'Yes', email: 'dee@example.com' }], vendors: [], budget: [], timeline: [] });
export { FOOD_PLAN, PAST_PLAN };

const bootPlan = async (page, vp, theme, plan, query) => {
  await page.setViewportSize({ width: vp.w, height: vp.h });
  await page.addInitScript(([e, th]) => { if (sessionStorage.getItem('seeded-' + e.id)) return; sessionStorage.setItem('seeded-' + e.id, '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id); localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); localStorage.setItem('ngw-theme', th); }, [plan, theme]);
  await page.goto(query + '&neu=1&theme=' + theme); await settled(page);
};

// Food: the shopping list's item sheet ($ paid, $ a price, qty edit), every button on it once, and the prices sheet.
export const walkFood = async (page, vp, theme, at, log = console.log) => {
  await bootPlan(page, vp, theme, FOOD_PLAN(), '?elegant=1&parts=new&shell=new');
  try {
    await openSectionByName(page, /The spread|Food/, { settle: 700 });
    await page.locator('[data-parts-kit="food"] [data-part-rows="groups"] [data-row]').first().click();
    const sheet = page.locator('.sheet[role="dialog"]:not([data-shop-item-sheet])');
    await at('food-list');
    await sheet.getByRole('button', { name: /^Open Chicken wings/ }).first().click();
    const item = page.locator('[data-shop-item-sheet]'); await item.waitFor({ timeout: 8000 }); await page.waitForTimeout(500);
    await at('food-item-sheet');
    const names = [...new Set(await buttonsIn(page, '[data-shop-item-sheet] button'))].filter((n) => !DANGER.test(n)).slice(0, 14);
    for (const n of names) {
      // "See prices at a store near you" (12/29/2026) puts the Prices sheet in the list's place: close it, and the item is back.
      if (await page.locator('[data-shop-prices-sheet]').count()) { await page.keyboard.press('Escape'); await page.waitForTimeout(500); }
      if (!(await item.count())) { await sheet.getByRole('button', { name: /^Open Chicken wings/ }).first().click({ timeout: 4000 }).catch(() => {}); await page.waitForTimeout(500); }
      await item.locator('button').filter({ hasText: n }).first().click({ timeout: 1800 }).catch(() => {});
      await page.waitForTimeout(400);
      await at('food-item-sheet > ' + n);
    }
  } catch (e) { log('UNREACHED food: ' + String(e).slice(0, 120)); }
};

// After: the count, the recap note and the lesson (a plan two days past).
export const walkAfter = async (page, vp, theme, at, log = console.log) => {
  await bootPlan(page, vp, theme, PAST_PLAN(), '?elegant=1');
  try {
    await page.waitForTimeout(800); const c = page.locator('[data-neu-calm-go]'); if (await c.count()) await c.click();
    await page.locator('[data-after-neu][data-after-step="turnout"]').waitFor({ timeout: 12_000 });
    await at('after-count');
    await page.locator('[data-turnout-record]').click(); await page.waitForTimeout(700); await at('after-thanks');
    await page.locator('#v2-recap-note').waitFor({ timeout: 10_000 }).catch(() => {});
    await at('after-recap');
  } catch (e) { log('UNREACHED after: ' + String(e).slice(0, 120)); }
};

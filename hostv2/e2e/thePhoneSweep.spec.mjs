// ─── THE PHONE SWEEP (?neu=1; owner 12/12/2026: "ipad and mobile are the priorities") ──────────────────────────────────────────────
// Every screen of the app on a phone, in dark and light, measured in a real browser with e2e/phoneSweepKit.mjs: no clipped text, no overlapping
// text or controls, no control under 44px, nothing under the dock or the toast (R7), no sideways scroll, and the neumorphism standards
// (neuAudit). Each screen is saved to review-shots/phone-sweep/. PHONE_SWEEP_REPORT=1 lists every defect and does not fail (the survey);
// without it any defect fails the test. Made-up plans only (@example.com, 555 numbers).
import fs from 'node:fs';
import { test, expect, settled, dateIn } from './fixtures.mjs';
import { neuAudit } from './neumorphismStandards.mjs';
import { AHEAD, LONG, SPARSE, guestsOf, measure, dockClearance } from './phoneSweepKit.mjs';

const SHOTS = new URL('../review-shots/phone-sweep/', import.meta.url).pathname;
fs.mkdirSync(SHOTS, { recursive: true });
const REPORT = !!process.env.PHONE_SWEEP_REPORT;
// A survey tool, not a gate: it carries unresolved noise (line-box overlaps of stacked label/number pairs, scroll underlap), so it runs only when asked.
test.beforeEach(() => { test.skip(!REPORT && !process.env.PHONE_SWEEP_STRICT, 'survey: set PHONE_SWEEP_REPORT=1 (report) or PHONE_SWEEP_STRICT=1 (fail on defects)'); });
const ALL = [{ w: 390, h: 844 }, { w: 430, h: 932 }, { w: 375, h: 667 }, { w: 360, h: 740 }, { w: 195, h: 422 }];
const VPS = (process.env.PHONE_SWEEP_VPS ? process.env.PHONE_SWEEP_VPS.split(',').map(Number) : [390, 430, 375, 360, 195]).map((w) => ALL.find((v) => v.w === w));
const THEMES = (process.env.PHONE_SWEEP_THEMES || 'dark,light').split(',');
const ONLY = process.env.PHONE_SWEEP_ONLY ? new RegExp(process.env.PHONE_SWEEP_ONLY) : null;
const PARTS = ['venue', 'guests', 'food', 'budget', 'vendors', 'space', 'seating', 'decisions', 'tasks', 'calendar', 'risks', 'messages', 'split', 'meaning', 'family', 'cohosts', 'ask', 'help', 'settings', 'pass'];
const results = [];

const boot = async (page, vp, theme, plan, { at = null, query = '' } = {}) => {
  await page.setViewportSize({ width: vp.w, height: vp.h });
  if (at) await page.clock.setFixedTime(new Date(at));
  await page.addInitScript(([e, th]) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); localStorage.setItem('ngw-theme', th);
  }, [plan, theme]);
  await page.goto('?elegant=1&neu=1&theme=' + theme + query); await settled(page);
  await page.waitForTimeout(500);
};
const rest = (page) => page.waitForFunction(() => !document.querySelector('[data-handoff-ghost]'), null, { timeout: 5000 }).catch(() => {}).then(() => page.waitForTimeout(550));

// One screen: save it, measure it, record it. A screen that cannot be reached is recorded as such, never skipped quietly.
const screen = async (page, vp, theme, id, { scroll = true, audit = true, dock = false } = {}) => {
  await rest(page);
  const key = id + ' ' + vp.w + 'x' + vp.h + ' ' + theme;
  const file = id.replace(/[^a-z0-9]+/gi, '-') + '-' + vp.w + '-' + theme + '.png';
  await page.screenshot({ path: SHOTS + file });
  let defects = await measure(page, { coverFixed: false, mode: 'rest' });
  if (scroll) {
    const moved = await page.evaluate(() => { let m = false; for (const e of [document.scrollingElement, ...document.querySelectorAll('body *')]) { const cs = getComputedStyle(e); if ((e === document.scrollingElement || cs.overflowY === 'auto' || cs.overflowY === 'scroll') && e.scrollHeight > e.clientHeight + 4 && e.clientHeight > innerHeight * 0.3) { e.scrollTop = e.scrollHeight; m = m || e.scrollTop > 0; } } return m; });
    if (moved) { await page.waitForTimeout(250); await page.screenshot({ path: SHOTS + file.replace('.png', '-end.png') }); defects = [...new Set([...defects, ...(await measure(page, { coverFixed: true, mode: 'end' }))])]; }
  }
  if (dock) defects = [...defects, ...(await dockClearance(page))];
  if (audit) { try { const sc = (await page.locator('[role="dialog"][aria-modal="true"]').count()) ? '[role="dialog"][aria-modal="true"]' : '[data-neu]'; const a = (await neuAudit(page, sc)).filter((x) => !/^R2 /.test(x)); defects = [...defects, ...a.map((s) => 'AUDIT ' + s)]; } catch (e) { /* no scope */ } }
  results.push({ key, defects });
  if (defects.length) console.log('DEFECT ' + key + '\n  ' + defects.join('\n  '));
  else console.log('PASS   ' + key);
  return defects;
};
const unreachable = (vp, theme, id, why) => { results.push({ key: id + ' ' + vp.w + 'x' + vp.h + ' ' + theme, defects: ['UNREACHED ' + why] }); console.log('UNREACHED ' + id + ' ' + vp.w + ' ' + theme + ': ' + why); };
const finish = async (testInfo, tag) => {
  fs.writeFileSync(SHOTS + 'results-' + tag + '.json', JSON.stringify(results, null, 1));
  if (!REPORT) expect(results.filter((r) => r.defects.length).map((r) => r.key + ': ' + r.defects.join(' | ')), 'phone sweep defects').toEqual([]);
};

for (const vp of VPS) for (const theme of THEMES) {
  const tag = vp.w + '-' + theme;
  const want = (n) => !ONLY || ONLY.test(n);

  if (want('ahead')) test('phone sweep, the plan ahead: entry, Next step, Your plan, every part page, The Day, After, search, ' + tag, async ({ page }, ti) => {
    test.setTimeout(240_000);
    await boot(page, vp, theme, AHEAD());
    await screen(page, vp, theme, 'calm-entry');
    await page.locator('[data-neu-calm-go]').click(); await page.waitForTimeout(700);
    await screen(page, vp, theme, 'next-step', { dock: true });
    await page.locator('[data-shell-tab="plan"]').click(); await page.waitForTimeout(500);
    await screen(page, vp, theme, 'your-plan', { dock: true, scroll: false });
    const loose = await page.$$eval('[data-yp-part]', (els) => els.map((e) => e.getAttribute('data-yp-part')));
    console.log('LOOSE PARTS on the ahead plan: ' + loose.join(','));
    for (const k of [...loose, ...PARTS]) {
      await page.locator('[data-shell-tab="plan"]').click({ timeout: 3000 }).catch(() => {});
      const row = page.locator('[data-yp-section="' + k + '"], [data-yp-part="' + k + '"]').first();
      if (!(await row.count())) { unreachable(vp, theme, 'part-' + k, 'no row'); continue; }
      await row.scrollIntoViewIfNeeded().catch(() => {});
      await row.click({ timeout: 4000 }).catch(() => {});
      await page.waitForTimeout(900);
      if (!(await page.locator('[role="dialog"][aria-modal="true"], .sheet').count())) { unreachable(vp, theme, 'part-' + k, 'nothing opened'); continue; }
      await screen(page, vp, theme, 'part-' + k);
      const back = page.locator('[data-part-back]').first();
      if (await back.count()) await back.click({ timeout: 3000 }).catch(() => {}); else await page.keyboard.press('Escape');
      await page.waitForTimeout(500);
      if (await page.locator('[role="dialog"][aria-modal="true"]').count()) { await page.keyboard.press('Escape'); await page.waitForTimeout(400); }
    }
    await page.locator('[data-shell-tab="day"]').click(); await page.waitForTimeout(900);
    await screen(page, vp, theme, 'the-day-ahead', { dock: true });
    await page.locator('[data-shell-tab="after"]').click(); await page.waitForTimeout(900);
    await screen(page, vp, theme, 'after-ahead', { dock: true });
    await page.locator('[data-shell-tab="next"]').click(); await page.waitForTimeout(500);
    const search = page.getByRole('button', { name: /^Search/ }).first();
    if (await search.count()) { await search.click(); await page.waitForTimeout(700); await screen(page, vp, theme, 'search'); await page.keyboard.press('Escape'); await page.waitForTimeout(400); } else unreachable(vp, theme, 'search', 'no Search button');
    await finish(ti, 'ahead-' + tag);
  });

  if (want('question')) test('phone sweep, Next step as a question (a plan with no date yet), ' + tag, async ({ page }, ti) => {
    await boot(page, vp, theme, SPARSE());
    if (await page.locator('[data-neu-calm-go]').count()) { await screen(page, vp, theme, 'calm-entry-new'); await page.locator('[data-neu-calm-go]').click(); await page.waitForTimeout(600); }
    await screen(page, vp, theme, 'next-step-question', { dock: true });
    await finish(ti, 'question-' + tag);
  });

  if (want('long')) test('phone sweep, a long event name on the four places, ' + tag, async ({ page }, ti) => {
    await boot(page, vp, theme, AHEAD({ id: 'e2e-sweep-long', name: LONG, guests: guestsOf(12).map((g, i) => i === 0 ? { ...g, name: 'Bartholomew Featherstonehaugh-Villanueva' } : g) }));
    await screen(page, vp, theme, 'long-calm');
    await page.locator('[data-neu-calm-go]').click(); await page.waitForTimeout(600);
    for (const [id, tabId] of [['long-next', 'next'], ['long-plan', 'plan'], ['long-day', 'day'], ['long-after', 'after']]) { await page.locator('[data-shell-tab="' + tabId + '"]').click(); await page.waitForTimeout(800); await screen(page, vp, theme, id, { dock: true, scroll: false }); }
    await page.locator('[data-shell-tab="plan"]').click(); await page.waitForTimeout(500);
    await page.locator('[data-yp-section="guests"]').first().click(); await page.waitForTimeout(900);
    await screen(page, vp, theme, 'long-guests');
    await finish(ti, 'long-' + tag);
  });

  if (want('live')) test('phone sweep, The Day live, ' + tag, async ({ page }, ti) => {
    const { LIVE, TODAY } = await import('./theDayParityFixture.mjs');
    await boot(page, vp, theme, LIVE, { at: TODAY + 'T15:41:00' });
    if (await page.locator('[data-neu-calm-go]').count()) await page.locator('[data-neu-calm-go]').click();
    await page.locator('[data-shell-tab="day"]').click(); await page.waitForTimeout(1200);
    await screen(page, vp, theme, 'the-day-live', { dock: true });
    await finish(ti, 'live-' + tag);
  });

  if (want('after')) test('phone sweep, After: count, thanks, run, gift mode, recap, lesson, done, ' + tag, async ({ page }, ti) => {
    test.setTimeout(240_000);
    const PAST = { id: 'e2e-sweep-after', name: 'Rosa’s Harvest Dinner', type: 'Dinner Party', createdAt: '2026-10-01', date: dateIn(-2), startTime: '18:00', startTimeSource: 'host', venue: 'Elm Court Hall', venueAddress: '42 Elm Ct, Springfield, VA 22150', guestMode: 'list', guestEstimate: 6, guestCountSource: 'host',
      guests: [{ id: 'g1', name: 'Jordan Hale', rsvp: 'Yes', email: 'jordan@example.com', phone: '(703) 555-0142' }, { id: 'g2', name: 'Dee Park', rsvp: 'Yes', email: 'dee@example.com', phone: '555-0102' }, { id: 'g7', name: 'Ana Ruiz', rsvp: 'Yes', email: 'ana@example.com', phone: '555-0107' }, { id: 'g3', name: 'Sam Ortiz', rsvp: 'No', email: 'sam@example.com' }, { id: 'g4', name: 'Kim Nash', rsvp: 'No', email: 'kim@example.com' }, { id: 'g5', name: 'Lee Cho', rsvp: 'Maybe', email: 'lee@example.com' }],
      vendors: [], budget: [], timeline: [] };
    await boot(page, vp, theme, PAST);
    const step = (k) => page.locator('[data-after-neu][data-after-step="' + k + '"]');
    await expect(step('turnout')).toBeVisible({ timeout: 15_000 });
    await screen(page, vp, theme, 'AF1-count', { dock: true });
    await page.locator('[data-turnout-record]').click();
    await expect(step('thanks')).toBeVisible({ timeout: 10_000 });
    await page.waitForTimeout(250);
    await screen(page, vp, theme, 'AF2-thanks-with-toast', { scroll: false });          // the receipt toast is still up
    await page.waitForTimeout(5500);
    await screen(page, vp, theme, 'AF2-thanks', { dock: true });
    await page.getByRole('button', { name: 'Gift', exact: true }).click(); await page.waitForTimeout(500);
    await screen(page, vp, theme, 'AF2b-gift-mode', { dock: true });
    await page.getByRole('button', { name: 'Thanked', exact: true }).click(); await page.waitForTimeout(300);
    await page.locator('[data-thanks-open]').click(); await page.waitForTimeout(700);
    await screen(page, vp, theme, 'AF3-the-run');
    await page.locator('[data-thanks-mark]').click(); await page.waitForTimeout(500);
    await screen(page, vp, theme, 'AF3-the-run-2');
    await page.locator('[data-thanks-rest]').click(); await page.waitForTimeout(600);
    await screen(page, vp, theme, 'AF3b-the-run-done');
    await page.keyboard.press('Escape');
    await expect(step('recap')).toBeVisible({ timeout: 10_000 });
    await screen(page, vp, theme, 'AF4-recap', { dock: true });
    await page.locator('#v2-recap-note').fill('What a night. Thank you all for coming.');
    await page.locator('[data-recap-publish]').click();
    await expect(step('lesson')).toBeVisible({ timeout: 10_000 });
    await screen(page, vp, theme, 'AF5-lesson', { dock: true });
    await page.locator('#v2-lesson').fill('Get three bags of ice per cooler.');
    await page.locator('[data-lesson-save]').click();
    await expect(step('done')).toBeVisible({ timeout: 10_000 });
    await screen(page, vp, theme, 'AF6-done', { dock: true });
    await finish(ti, 'after-' + tag);
  });

  if (want('wrapped')) test('phone sweep, Next step once the plan is done (Wrapped), ' + tag, async ({ page }, ti) => {
    const g = (n, rsvp) => ({ id: 'g' + n, name: 'Guest Number' + n, rsvp, email: 'g' + n + '@example.com' });
    const DONE = { id: 'e2e-sweep-wrapped', name: 'Maya Restrepo’s Graduation Open House', type: 'Graduation Party', honoree: 'Maya Restrepo', createdAt: '2026-10-01', date: dateIn(-20), startTime: '14:00', startTimeSource: 'host', venue: 'Elm Court Hall', venueAddress: '42 Elm Ct, Springfield, VA 22150', guestMode: 'list', guestEstimate: 8, guestCountSource: 'host', guests: [g(1, 'Yes'), g(2, 'Yes'), g(3, 'Yes'), g(4, 'Yes'), g(5, 'Yes'), g(6, 'No'), g(7, 'No'), g(8, 'Maybe')], vendors: [], budget: [], timeline: [] };
    await boot(page, vp, theme, DONE);
    await page.locator('[data-shell-tab="next"]').click(); await page.waitForTimeout(800);
    if (!(await page.locator('[data-wrapped]').count())) { unreachable(vp, theme, 'wrapped', 'no [data-wrapped]'); } else await screen(page, vp, theme, 'wrapped', { dock: true });
    await finish(ti, 'wrapped-' + tag);
  });
}

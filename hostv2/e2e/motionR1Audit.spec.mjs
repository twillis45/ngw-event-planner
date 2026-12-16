// ─── MOTION R1 AUDIT (a measurement run, not a gate): MOTION_R1=audit writes review-artifacts/motion-r1/<tag>.json; MOTION_R1=sheet writes the contact sheets ───
import { test } from './fixtures.mjs';
import fs from 'node:fs';
import { boot, installRecorder, record, where, sectionDoor, toPlanTab, press, screencast, compositeSheet, VPS } from './motionHarness.mjs';

const MODE = process.env.MOTION_R1 || '';
const TAG = process.env.MOTION_TAG || 'before';
const OUT = new URL('../review-artifacts/motion-r1/', import.meta.url).pathname;
fs.mkdirSync(OUT, { recursive: true });
test.skip(!MODE, 'measurement run: set MOTION_R1=audit or sheet');
test.describe.configure({ mode: 'serial' });

const MATRIX = [
  ['p390', 'dark', 'brunch'], ['p390', 'light', 'couples'], ['t820', 'dark', 'couples'], ['t820', 'light', 'brunch'], ['d1440', 'dark', 'couples'], ['d1440', 'light', 'brunch'],
];
const PART = 'Your checklist';

for (const [vpName, theme, event] of MATRIX) {
  test('audit ' + vpName + ' ' + theme + ' ' + event, async ({ page }) => {
    test.skip(MODE !== 'audit' && MODE !== 'all');
    test.setTimeout(120000);
    const vp = VPS[vpName]; const rep = { vp: vpName, theme, event, scenarios: {} };
    for (const reduce of [false, true]) {
      if (reduce && !(vpName === 'p390' && theme === 'dark') && !(vpName === 'd1440' && theme === 'light')) continue;
      await boot(page, vp, { event, theme, reduce }); await installRecorder(page);
      const key = (s) => (reduce ? 'RM:' : '') + s;
      if (vp.width < 1024) {
        rep.scenarios[key('tabChange')] = await record(page, 'tab Next step -> Your plan', () => page.locator('[data-shell-tabs]').getByRole('button', { name: 'Your plan', exact: true }).click());
        rep.scenarios[key('tabChange')].where = await where(page);
      } else {
        rep.scenarios[key('tabChange')] = await record(page, 'rail place -> plan', () => page.locator('[data-shell-place="plan"]').first().click());
        rep.scenarios[key('tabChange')].where = await where(page);
      }
      await toPlanTab(page, vp);
      const door = sectionDoor(page, vp, PART);
      if (!reduce) rep.press = await press(page, door).catch((e) => ({ error: String(e).slice(0, 120) }));
      rep.scenarios[key('partOpen')] = await record(page, 'section door -> part page', () => door.click());
      rep.scenarios[key('partOpen')].where = await where(page);
      rep.scenarios[key('partBack')] = await record(page, 'Escape (back)', () => page.keyboard.press('Escape'));
      rep.scenarios[key('partBack')].where = await where(page);
      if (!reduce && vpName === 'p390' && theme === 'dark') {
        const cdp = await page.context().newCDPSession(page); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
        rep.scenarios.throttled4x_open = await record(page, '4x CPU: open', () => sectionDoor(page, vp, PART).click(), 1200);
        rep.scenarios.throttled4x_back = await record(page, '4x CPU: back', () => page.keyboard.press('Escape'), 1200);
        await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 }); await cdp.detach();
      }
      rep.vtApi = await page.evaluate(() => ({ startViewTransition: typeof document.startViewTransition, vtRules: [...document.styleSheets].flatMap((s) => { try { return [...s.cssRules]; } catch { return []; } }).filter((r) => /view-transition/.test(r.cssText)).length }));
    }
    fs.writeFileSync(OUT + TAG + '-' + vpName + '-' + theme + '-' + event + '.json', JSON.stringify(rep, null, 1));
  });
}

test('sheet frames', async ({ page }) => {
  test.skip(MODE !== 'sheet' && MODE !== 'all'); test.setTimeout(180000);
  const rows = [];
  for (const [vpName, theme, event] of [['p390', 'dark', 'brunch'], ['d1440', 'dark', 'couples']]) {
    const vp = VPS[vpName]; await boot(page, vp, { event, theme }); await toPlanTab(page, vp);
    const open = await screencast(page, () => sectionDoor(page, vp, PART).click());
    await page.waitForTimeout(500);
    const back = await screencast(page, () => page.keyboard.press('Escape'));
    const w = vpName === 'p390' ? 130 : 220;
    rows.push({ title: TAG + ' ' + vpName + ' ' + theme + ' ' + event + ' OPEN (frames delivered ' + open.delivered + ')', frames: open.frames, w }, { title: TAG + ' ' + vpName + ' BACK (delivered ' + back.delivered + ')', frames: back.frames, w });
  }
  const p2 = await page.context().newPage(); await p2.setViewportSize({ width: 1700, height: 900 });
  await compositeSheet(p2, rows, OUT + 'contact-' + TAG + '.png'); await p2.close();
});

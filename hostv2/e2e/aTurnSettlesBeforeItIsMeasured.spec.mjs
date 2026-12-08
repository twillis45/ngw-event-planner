// ─── A TURN IS MEASURED WHEN IT HAS LANDED, NOT AFTER A GUESS (12/4/2026) ───
//
// The guard for fixtures.mjs's turnTo(): after it returns, nothing on the page
// is still moving. #473's CI failed theRunningTotalCoversNoAction because a
// turn replays a sheet's entrance (panel at 768 wide, bottom sheet at 1024:
// the animation's name changes, so it runs again) and a fixed 500ms sleep read
// a frame of it. Here the entrance is slowed to 2s so the race shows on any
// machine, not only a slow CI runner: a helper that guesses fails, one that
// waits on the page passes. You & settings is the sheet (no Food data).
import { test, expect, settled, sheetSettled, turnTo } from './fixtures.mjs';

const snapshot = () => {
  const sh = [...document.querySelectorAll('.sheet')].pop();
  const r = sh ? sh.getBoundingClientRect() : null;
  const running = document.getAnimations()
    .filter((a) => a.playState === 'running' && Number.isFinite(a.effect?.getComputedTiming().endTime))
    .map((a) => a.animationName || a.transitionProperty || 'animation');
  return { box: r && [r.left, r.top, r.width, r.height].map((v) => Math.round(v)), running };
};

test('after turnTo, the open sheet holds still: no motion left, the same box a beat later', async ({ page }) => {
  const vp = page.viewportSize();
  await page.addInitScript(() => {
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  });
  await page.goto('?elegant=1&open=settings');
  await settled(page);
  await sheetSettled(page);
  // The app's CSP refuses an injected <style>; the sheet's own style object is
  // allowed. A turn keeps the same sheet element, so the slow rise holds.
  await page.evaluate(() => {
    const sh = [...document.querySelectorAll('.sheet')].pop();
    sh.style.setProperty('--sheet-ms', '2000ms', 'important');
    sh.style.setProperty('--ms-sheet', '2000ms', 'important');
  });
  for (const [size, where] of [[{ width: vp.height, height: vp.width }, 'turned'], [vp, 'turned back']]) {
    await turnTo(page, size);
    const a = await page.evaluate(snapshot);
    expect(a.box, `${where}: premise, a sheet is open`).not.toBeNull();
    await page.waitForTimeout(300);   // the observation window: a beat later, it must not have moved
    const b = await page.evaluate(snapshot);
    expect(a.running, `${where}: motion still running when turnTo returned`).toEqual([]);
    expect(b.box, `${where}: the sheet moved after turnTo returned`).toEqual(a.box);
  }
});

// ─── AND sheetSettled() WAITS FOR THE SHEET TO LAND (12/4/2026) ─────────────
// sheetSettled() used to call a sheet open once its opacity reached 0.99. The
// rise fades in faster than it travels, so the box was still moving then: a
// spec measuring right after it raced the same way the turn did. It now also
// waits for the sheet's own animations to finish. Slowed to 2s (a constructed
// stylesheet: the CSP refuses an injected <style>) so a fade-only check fails
// on any machine.
test('sheetSettled returns only once the sheet itself has stopped moving', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
    const slow = new CSSStyleSheet();
    slow.replaceSync('.sheet{ --sheet-ms:2000ms !important; --ms-sheet:2000ms !important; }');
    document.adoptedStyleSheets = [...document.adoptedStyleSheets, slow];
  });
  await page.goto('?elegant=1&open=settings');
  await settled(page);
  await sheetSettled(page);
  const left = await page.evaluate(() => [...document.querySelectorAll('.sheet')].pop().getAnimations()
    .filter((a) => a.playState === 'running').map((a) => `${a.animationName} at ${Math.round(a.currentTime)}ms`));
  expect(left, 'the sheet was still animating when sheetSettled returned').toEqual([]);
});

import { test, expect } from '@playwright/test';
import { neuAudit } from './neumorphismStandards.mjs';

// R7 ("nothing is covered"): a control scrolled past the edge of the box that scrolls it is not
// covered. One under another surface, or cut off by a box that cannot scroll, still is.
const PAGE = `<body style="margin:0"><div id="root">
  <div style="height:60px">Title</div>
  <div id="sc" style="height:200px;overflow-y:auto">
    <button style="display:block;height:44px">Scrolled away</button><div style="height:600px"></div>
  </div></div></body>`;
const covered = async (page) => (await neuAudit(page, '#root')).filter((l) => l.startsWith('R7'));

test('R7 excuses a control scrolled past its own scroller, and nothing else', async ({ page }) => {
  await page.setContent(PAGE);
  await page.locator('#sc').evaluate((el) => { el.scrollTop = 50; });
  expect(await covered(page), 'scrolled away is not covered').toEqual([]);
  await page.locator('#sc').evaluate((el) => { el.style.overflowY = 'hidden'; el.scrollTop = 50; });
  expect((await covered(page)).length, 'clipped by a box that cannot scroll').toBe(1);
  await page.locator('#sc').evaluate((el) => {
    el.style.overflowY = 'auto'; el.scrollTop = 0;
    el.insertAdjacentHTML('afterend', '<div style="position:absolute;top:60px;left:0;width:100%;height:50px;background:#000"></div>');
  });
  expect((await covered(page)).length, 'under another surface inside the scroller').toBe(1);
  // the way back and the page's keys stand above the column's plate: absolute children of the scroller, which do not scroll with it
  await page.setContent(`<body style="margin:0"><div id="root"><div id="sc" style="margin-top:80px;height:200px;overflow-y:auto">
    <div style="position:absolute;top:10px;left:0"><button style="height:44px">Back</button></div><div style="height:600px"></div></div>
    <div style="position:absolute;top:0;left:0;width:100%;height:70px;background:#000"></div></div></body>`);
  expect((await covered(page)).length, 'a pinned key above its scroller, under another surface').toBe(1);
});

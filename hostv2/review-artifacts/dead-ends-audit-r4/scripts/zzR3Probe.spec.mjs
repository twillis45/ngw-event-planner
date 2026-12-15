import fs from 'node:fs';
import { test } from './fixtures.mjs';
import { SEEDS, TODAY, addDays } from './zzR3Seeds.mjs';
import { VP, boot } from './zzR3Kit.mjs';
const OUT = '/private/tmp/claude-501/s/510490168880/scratchpad/r3shots/';
test('calm vs late: what is late', async ({ browser }) => {
  test.setTimeout(90_000);
  const ev = SEEDS['conflict'].ev(); ev.date = addDays(TODAY, 10);
  const { ctx, page } = await boot(browser, { vp: VP.D, ev, today: TODAY });
  await page.screenshot({ path: OUT + 'calm-late-D.png' });
  const info = await page.evaluate(() => { const lates = [...document.querySelectorAll('*')].filter((e) => e.children.length === 0 && /\blate\b/i.test(e.textContent || '') && e.getBoundingClientRect().width > 0).map((e) => ({ t: e.textContent.trim().slice(0, 60), ctx: (e.closest('li,div,section') || e).innerText.replace(/\s+/g, ' ').slice(0, 160) })).slice(0, 8); return { lates, hero: (document.querySelector('.hero') || {}).innerText && document.querySelector('.hero').innerText.replace(/\s+/g, ' ').slice(0, 200) }; });
  fs.writeFileSync(OUT + 'calm-late-probe.json', JSON.stringify(info, null, 1));
  await ctx.close();
});

import fs from 'node:fs';
import { test } from './fixtures.mjs';
import { SEEDS, TODAY, addDays } from './zzR4Seeds.mjs';
import { VP, boot, readHero } from './zzR4Kit.mjs';
const OUT = '/private/tmp/claude-501/s/510490168880/scratchpad/r4data/'; fs.mkdirSync(OUT, { recursive: true });
const CASES = [['seat-unseated', 60], ['seat-one', 60], ['rsvp-chase', 20], ['unconfirmed', 3], ['seated-all', 20]];
for (const [name, lead] of CASES) for (const v of ['D', 'P']) {
  test(`probe ${name} ${v}`, async ({ browser }) => {
    test.setTimeout(90_000);
    const ev = SEEDS[name].ev(); ev.date = addDays(TODAY, lead);
    const { ctx, page } = await boot(browser, { vp: VP[v], ev, today: TODAY });
    try {
      const store = () => page.evaluate(() => { const e = JSON.parse(localStorage.getItem('ngw-hostv2-custom-events') || '[]')[0] || {}; return { guestEstimate: e.guestEstimate, guestCount: e.guestCount, n: (e.guests || []).length, mode: e.guestMode }; });
      const out = { name, v, lead, hero: await readHero(page), store0: await store() };
      const more = page.getByRole('button', { name: 'More guests' }).first();
      if (await more.count()) {
        const bb = await more.boundingBox(); out.moreBox = bb;
        await more.click(); await page.waitForTimeout(500);
        out.store1 = await store(); out.hero1 = (await readHero(page)).heroText.slice(0, 300);
        await page.getByRole('button', { name: 'Fewer guests' }).first().click().catch(() => {}); await page.waitForTimeout(400);
        out.store2 = await store();
      }
      const chips = await page.locator('.hero .hc-row .chip').evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); return { t: e.innerText, w: Math.round(r.width), h: Math.round(r.height) }; })).catch(() => []);
      out.chips = chips;
      if (chips.length) { await page.locator('.hero .hc-row .chip').first().click().catch(() => {}); await page.waitForTimeout(400); out.storeChip = await store(); }
      fs.writeFileSync(OUT + `probe-${name}-${v}.json`, JSON.stringify(out, null, 1));
    } finally { await ctx.close(); }
  });
}

// Round-3 seed matrix: boots every seed at a few lead times, records the hero ask, its controls and the rest of Next step. Writes JSON; asserts nothing.
import fs from 'node:fs';
import { test } from './fixtures.mjs';
import { SEEDS, TODAY, addDays } from './zzR3Seeds.mjs';
import { VP, boot, readHero } from './zzR3Kit.mjs';
const OUT = process.env.R3_OUT || '/private/tmp/claude-501/s/510490168880/scratchpad/r3data';
fs.mkdirSync(OUT, { recursive: true });
const NAMES = (process.env.R3_SEEDS || Object.keys(SEEDS).join(',')).split(',');
const LEADS = (process.env.R3_LEADS || '3,10,20,60').split(',').map(Number);
const VPS = (process.env.R3_VPS || 'D').split(',');
for (const name of NAMES) for (const lead of LEADS) for (const v of VPS) {
  test(`${name} +${lead}d ${v}`, async ({ browser }) => {
    test.setTimeout(90_000);
    const ev = SEEDS[name].ev(); if (ev.date) ev.date = addDays(TODAY, lead);
    if (ev.endDate) ev.endDate = addDays(TODAY, lead + 4);
    const { ctx, page } = await boot(browser, { vp: VP[v], ev, today: TODAY });
    try {
      const r = await readHero(page);
      if (process.env.R3_SHOT) await page.screenshot({ path: `${process.env.R3_SHOT}/${name}~${lead}~${v}.png` });
      fs.writeFileSync(`${OUT}/${name}~${lead}~${v}.json`, JSON.stringify({ name, lead, v, ...r }, null, 1));
    } finally { await ctx.close(); }
  });
}

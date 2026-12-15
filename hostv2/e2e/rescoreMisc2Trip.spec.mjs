// Independent re-score, trip workflows (rescore-misc2, 12/15/2026). A text and link walk of Couples Trip and Group Trip at 1440 and 390; not a gate.
// Uses the builder's walker for reach (every door), but its OWN word list and link census. Writes review-artifacts/rescore-misc2/data/trip-*.json and shots.
import fs from 'node:fs';
import path from 'node:path';
import { test } from '@playwright/test';
import { TRIP_SEEDS } from './tripWorkflowsSeeds.mjs';
import { VPS, boot, walkTrip } from './tripWalkKit.mjs';

const OUT = path.resolve('review-artifacts/rescore-misc2');
// Words that belong to a party / a hosted event. Any hit is listed with its screen and 40 characters of context; a human classifies them.
const WORDS = /\b(guests?|RSVPs?|party|parties|invit\w*|caterers?|catering|DJ|vendors?|seating|seats?|hired?|hiring|wedding|birthday|reception|attendees?|banquet|floor plan|headcount|cookout|celebrat\w*)\b/gi;

for (const type of ['Couples Trip', 'Group Trip']) for (const vp of VPS) {
  test(`walk ${type} ${vp.width}`, async ({ browser }, ti) => {
    test.skip(ti.project.name !== 'desktop');
    test.setTimeout(300_000);
    const { ctx, page } = await boot(browser, TRIP_SEEDS[type], vp, 'dark');
    const tag = `${type.split(' ')[0].toLowerCase()}-${vp.width}`;
    const rows = []; const leaks = [];
    const idx = await walkTrip(page, { dir: path.join(OUT, 'shots', 'trip-' + tag), onScreen: async (name, text) => {
      const links = await page.evaluate(() => [...document.querySelectorAll('a[href]')].filter((a) => a.getClientRects().length).map((a) => ({ href: a.getAttribute('href'), t: (a.innerText || a.getAttribute('aria-label') || '').trim().slice(0, 40), h: Math.round(a.getBoundingClientRect().height) })));
      const hits = []; let m; WORDS.lastIndex = 0;
      while ((m = WORDS.exec(text))) hits.push(m[0] + ' | ' + text.slice(Math.max(0, m.index - 35), m.index + m[0].length + 30).replace(/\s+/g, ' '));
      rows.push({ name, links, hits, len: text.length });
    } });
    fs.writeFileSync(path.join(OUT, 'data', `trip-${tag}.json`), JSON.stringify({ idx, rows }, null, 1));
    await ctx.close();
  });
}

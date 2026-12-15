// ─── EVERY TRIP SCREEN, WALKED (owner 12/15/2026: "make sure ALL screens in workflows for trips are built out and not reskins") ───
// TRIP_CRAWL=1: keeps each screen's text and a screenshot in review-artifacts/trip-workflows/<type>/<width>/ (the audit's evidence, not a gate).
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { TRIP_SEEDS, TRIP_TYPES } from './tripWorkflowsSeeds.mjs';
import { OUT, VPS, slug, boot, walkTrip } from './tripWalkKit.mjs';

for (const type of TRIP_TYPES) for (const vp of VPS) {
  test(`crawl ${type} ${vp.width}`, async ({ browser }, ti) => {
    test.skip(ti.project.name !== 'desktop' || !process.env.TRIP_CRAWL);
    test.setTimeout(300_000);
    const dir = path.join(OUT, slug(type), String(vp.width));
    const { ctx, page } = await boot(browser, TRIP_SEEDS[type], vp, 'dark');
    const index = await walkTrip(page, { dir });
    index.type = type; index.vp = vp.width;
    fs.writeFileSync(path.join(dir, 'index.json'), JSON.stringify(index, null, 1));
    await ctx.close();
    expect(index.doors.length).toBeGreaterThan(5);
  });
}

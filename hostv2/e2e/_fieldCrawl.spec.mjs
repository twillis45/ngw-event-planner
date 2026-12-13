// Survey tool (not the gate): walks the screens, writes every field's measured style to FIELD_CRAWL_OUT. Skips unless FIELD_CRAWL_OUT is set.
import fs from 'node:fs';
import { test, settled } from './fixtures.mjs';
import { collect, boot, AHEAD } from './fieldKit.mjs';
import { walk, walkFood, walkAfter } from './fieldWalk.mjs';
test.skip(!process.env.FIELD_CRAWL_OUT, 'survey: set FIELD_CRAWL_OUT=path.json');
for (const vp of [{ w: 390, h: 844 }, { w: 1440, h: 900 }]) for (const theme of ['dark', 'light']) {
  test('crawl ' + vp.w + ' ' + theme, async ({ page }, ti) => {
    test.skip(ti.project.name !== 'desktop', 'self-pinned: runs in the desktop project only');
    test.setTimeout(600_000);
    const all = [];
    if (!process.env.FIELD_TARGETS_ONLY) { await boot(page, vp, theme, AHEAD());
    await walk(page, vp, async (screen) => { const f = await collect(page, vp.w + ' ' + theme + ' ' + screen); all.push(...f); }); }
    await walkFood(page, vp, theme, async (screen) => { all.push(...await collect(page, vp.w + ' ' + theme + ' ' + screen)); });
    await walkAfter(page, vp, theme, async (screen) => { all.push(...await collect(page, vp.w + ' ' + theme + ' ' + screen)); });
    fs.writeFileSync(process.env.FIELD_CRAWL_OUT.replace('.json', (process.env.FIELD_TARGETS_ONLY ? '-t' : '') + '-' + vp.w + '-' + theme + '.json'), JSON.stringify(all, null, 1));
    console.log('FIELDS ' + vp.w + ' ' + theme + ': ' + all.length);
  });
}

// ─── EVERY STATUS MARK IS A CARVED WELL, FROM ONE RECIPE (?neu=1; owner 12/29/2026, mockup B; replaces the 12/15 dome spec) ─────────────
// done = green check, on now = blue ring and dot, needs you = plain amber, late = amber "!", to do = empty well with a faint hairline.
// MEASURED in a real browser at 1440 and 390, light and dark:
//   1. every mark wears its state's face and carve (--neu-dot-<state>-face / -shadow), never a highlight gradient;
//   2. every filled state has one carve structure (colors stripped); no mark casts a glow;
//   3. from pixels: the floor is darker up and left than down and right (carved, not domed), by at least dot.minDelta;
//   4. the color is its token's hue and reads against its tile (WCAG 1.4.11);
//   5. every status mark is dot.mark.size across; nothing on a mark is an inline color.
import { test, expect, openSectionByName } from './fixtures.mjs';
import fs from 'node:fs';
import { VPS, SHOTS, open, toPlan, collect, pixelsFn, rgbaFn, ratio, labTab, readDotPixels, carveFn, DOT_EDGE_MIN, DOT_BODY_MIN } from './dotDomeFixture.mjs';

// Strip every color so only the recipe's structure is left: gradient geometry, shadow offsets, blurs, spreads, layer count.
const STRIP = (s) => s.replace(/color\([^)]*\)|rgba?\([^)]*\)|oklab\([^)]*\)|oklch\([^)]*\)|hsla?\([^)]*\)|#[0-9a-fA-F]{3,8}\b/g, 'C').replace(/\s+/g, ' ').trim();

const hueOf = (c) => { const [r, g, b] = c.map((v) => v / 255); const mx = Math.max(r, g, b), mn = Math.min(r, g, b); if (mx === mn) return 0; const dd = mx - mn; const h = mx === r ? ((g - b) / dd) % 6 : mx === g ? (b - r) / dd + 2 : (r - g) / dd + 4; return (h * 60 + 360) % 360; };

const measure = async (page, scene) => {
  const lab = await labTab(page);
  const { dots, tok, ref, size, minDelta } = await page.evaluate(collect);
  const toks = {}; for (const [k, v] of Object.entries(tok)) toks[k] = await lab.evaluate(rgbaFn, v);
  for (const d of dots) {
    d.scene = scene; d.hash = STRIP(d.bgImage) + ' | ' + STRIP(d.shadow);
    d.tileRgb = await lab.evaluate(rgbaFn, d.tile);
    const vp = page.viewportSize(); const seenKey = d.kind + ':' + d.state; measure.seen = measure.seen || new Set();
    // pixels for one dot of each kind and state per scene, where it is inside the viewport (a screenshot clip cannot leave it)
    if (d.box && d.box.w >= 4 && d.box.h >= 4 && d.box.x >= 0 && d.box.y >= 0 && d.box.x + d.box.w <= vp.width && d.box.y + d.box.h <= vp.height && !measure.seen.has(scene + seenKey)) {
      measure.seen.add(scene + seenKey);
      d.px = await readDotPixels(page, d.box);
      const png = await page.screenshot({ clip: { x: d.box.x, y: d.box.y, width: d.box.w, height: d.box.h } });
      d.carve = await lab.evaluate(carveFn, [png.toString('base64'), d.box.w, d.box.h]);
    }
  }
  return { dots, toks, ref, size, minDelta };
};

const SEEN = {};
for (const theme of ['light', 'dark']) {
  for (const vp of VPS) {
    test(`every status mark is carved from one recipe, ${theme} ${vp.name} ${vp.width}x${vp.height}`, async ({ page }) => {
      await open(page, vp, theme);
      const all = []; let toks, ref, size, minDelta;
      const take = async (scene) => { const m = await measure(page, scene); all.push(...m.dots); toks = m.toks; ref = m.ref; size = m.size; minDelta = m.minDelta; };

      // Next step: the sidebar's tiles and legend (1440), the lit "Open" key's bead
      await take('next-step');
      await page.screenshot({ path: SHOTS + `${process.env.DOT_STAGE || 'now'}-${theme}-${vp.width}-next.png` });
      // Your plan: the tiles on their page (the phone's only tiles)
      await toPlan(page, vp); await take('your-plan');
      await page.screenshot({ path: SHOTS + `${process.env.DOT_STAGE || 'now'}-${theme}-${vp.width}-plan.png` });
      // a section's plate: its step marks
      if (vp.width >= 1024) { await page.locator('[data-shell-place="next"]').click(); await page.waitForTimeout(600); }
      // a section's plate: its step marks. NO seeded section draws a `.mark` in this build (measured 12/15: Your checklist, Venue, Guests, Food and
      // Calls to make show none), so this scene collects them where there are some and the premise below does not require them (a recorded gap).
      if (vp.width >= 1024) { await page.locator('[data-shell-place="next"]').click(); await page.waitForTimeout(500); }
      await openSectionByName(page, 'Your checklist').catch(() => {}); await page.waitForTimeout(700);
      await take('plate');
      // the Calendar's key and month marks
      if (vp.width >= 1024) await page.getByRole('button', { name: 'Calendar', exact: true }).first().click();
      else { await page.keyboard.press('Escape'); await page.waitForTimeout(300); await openSectionByName(page, 'Calendar'); }
      await expect(page.locator('[data-calendar]')).toBeVisible({ timeout: 15_000 });
      if (vp.width < 1024) await page.locator('[data-cal-grid]').click();
      await page.waitForTimeout(500); await take('calendar');

      // zoomed shots of one dot of each status (opened and read by the builder; kept as review artifacts)
      for (const st of ['done', 'needs', 'open']) { const d = all.find((x) => x.state === st && x.box && x.kind.endsWith('tile')); if (d) SEEN[`${theme}-${vp.width}-${st}`] = d.px; }
      fs.writeFileSync(SHOTS + `${process.env.DOT_STAGE || 'now'}-${theme}-${vp.width}.json`, JSON.stringify({ toks, minDelta, dots: all.map(({ tile, tileRgb, bgImage, shadow, ...r }) => ({ ...r, bgImage: bgImage.slice(0, 80), shadowN: shadow.split('),').length })) }, null, 1));
      const kinds = [...new Set(all.map((d) => d.kind + ':' + d.state))].sort();
      console.log('DOTS', theme, vp.name, JSON.stringify(kinds), 'minDelta', minDelta);
      for (const d of all) if (d.px) console.log('PX', theme, vp.name, d.scene, d.kind, d.state, 'delta', d.px.delta.toFixed(3), 'mean', d.px.mean.map(Math.round), 'edge', d.px.edge.map(Math.round), 'tile', d.tileRgb, 'edge:tile', ratio(d.px.edge, d.tileRgb).toFixed(2), 'mean:tile', ratio(d.px.mean, d.tileRgb).toFixed(2));

      // the premise: the states this section shows are all here, so nothing below is vacuous
      const have = (k, s) => all.some((d) => d.kind === k && d.state === s);
      for (const s of ['done', 'needs', 'open']) expect(all.some((d) => d.kind.endsWith('tile') && d.state === s), `a ${s} tile dot is on the board`).toBe(true);
      if (vp.width >= 1024) expect(have('light', 'now'), 'the lit key shows its blue light').toBe(true);
      if (vp.width >= 1024) expect(all.some((d) => d.kind === 'legend'), 'the sidebar legend shows its swatches').toBe(true);

      // the Calendar's amber mark is a ring on purpose (late reads by shape too, theCalendarHasALegend): it still takes the one amber token
      const ring = await page.evaluate(() => { const e = document.querySelector('[data-cal-month] .cal-mlate .cal-mlate-core'); if (!e) return null; const p = document.createElement('i'); p.style.cssText = 'position:fixed;color:var(--neu-status-needs)'; document.body.appendChild(p); const want = getComputedStyle(p).color; p.remove(); return { stroke: getComputedStyle(e).stroke, want }; });
      expect(ring, 'the month shows a late ring').not.toBeNull();
      expect(await page.evaluate(rgbaFn, ring.stroke), 'the late ring is the needs-you amber token').toEqual(await page.evaluate(rgbaFn, ring.want));
      // 0. the recipe is tokens
      expect(minDelta, 'dot.minDelta reaches the page as --neu-dot-min-delta').toBeGreaterThan(0);
      // 1. every mark wears its state's face and carve. A lit key's LED is not a status mark: the plain floor, no glyph.
      const isKey = (d) => d.keyLed;
      expect.soft(all.filter((d) => isKey(d) && d.bgImage !== 'none').map((d) => d.scene), 'a key light carries no glyph').toEqual([]);
      expect.soft(all.filter((d) => !isKey(d) && (d.bgImage !== ref[d.state].face || d.shadow !== ref[d.state].shadow)).map((d) => `${d.scene}/${d.kind}/${d.state}`), 'marks off their state\'s face or carve').toEqual([]);
      expect.soft(ref.done.face !== 'none' && ref.late.face !== 'none' && ref.now.face !== 'none', 'done, late and on now carry a glyph').toBe(true);
      expect.soft([ref.needs.face, ref.open.face], 'needs you and to do are plain').toEqual(['none', 'none']);
      expect.soft(new Set([ref.done.face, ref.late.face, ref.now.face]).size, 'three different glyphs').toBe(3);
      // 2. one carve for every filled state, and no glow: the only outer shadows are the plate's 1px lip
      expect.soft(new Set(['done', 'needs', 'late', 'now'].map((k) => STRIP(ref[k].shadow))).size, 'one carve for every filled state').toBe(1);
      const outer = (s) => s.split(/,(?![^()]*\))/).filter((x) => !/inset/.test(x)).map((x) => STRIP(x).replace(/^\s*C\s*/, '').split(/\s+/).map(parseFloat));
      expect.soft(all.filter((d) => outer(d.shadow).some(([x, y, blur = 0, spread = 0]) => Math.abs(x) > 1 || Math.abs(y) > 1 || blur > 2 || spread > 0)).map((d) => d.scene + '/' + d.kind), 'marks with a glow or a cast shadow').toEqual([]);
      // 3. from pixels: carved, shaded up and left
      expect.soft(all.filter((d) => d.px && !isKey(d) && d.state !== 'open' && d.carve < minDelta).map((d) => `${d.scene}/${d.kind}/${d.state} ${d.carve.toFixed(3)}`), `marks not shaded up and left by ${minDelta}`).toEqual([]);
      // 4. still the same green, and the dots read against their tile (WCAG 1.4.11, 3:1)
      for (const d of all.filter((x) => x.px && x.kind.endsWith('tile'))) {
        if (d.state === 'open') continue;
        expect.soft(ratio(d.px.edge, d.tileRgb), `${d.kind} ${d.state} edge vs its tile`).toBeGreaterThanOrEqual(DOT_EDGE_MIN);
        expect.soft(ratio(d.px.mean, d.tileRgb), `${d.kind} ${d.state} body vs its tile`).toBeGreaterThanOrEqual(d.state === 'needs' || d.state === 'late' ? DOT_BODY_MIN.needs : DOT_BODY_MIN.other);
        const dh = Math.abs(((hueOf(d.px.mean) - hueOf(toks[d.state])) + 540) % 360 - 180);
        expect.soft(dh, `${d.kind} ${d.state} stays its own token's hue`).toBeLessThan(14);
        expect.soft(d.box.w, `${d.kind} ${d.state} is the one mark size`).toBeCloseTo(size, 0);
      }
      // 5. no inline color, no raw hex on any dot
      expect(all.filter((d) => /#[0-9a-f]{3,8}|rgb|hsl|background|box-shadow/i.test(d.style)).map((d) => d.scene + '/' + d.kind), 'dots carrying an inline color').toEqual([]);
    });
  }
}

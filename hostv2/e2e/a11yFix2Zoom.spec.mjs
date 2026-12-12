// ─── THE DEPTH LOOK REFLOWS AT 200% ZOOM (?neu=1; reviewer 12/12/2026, fix 2, defect 2) ────────────────────────────────────────────
// At 320x568, 195x422 and 188x333 (200% zoom of a 390 and a 375 phone): Your plan's section keys do not overlap and no label is cut or
// broken inside a word ("Mo ney", "Message s"), the dock's labels are whole (they wrap, they are not cut with an ellipsis), and the
// After count field keeps a width from a token (it fell to 11px, then 4px). Made-up plan only (@example.com).
import fs from 'node:fs';
import { test, expect, dateIn } from './fixtures.mjs';
import { boot, planOf, SHOTS2 } from './a11yKit.mjs';

const TOK = JSON.parse(fs.readFileSync(new URL('../src/neuTokens.json', import.meta.url), 'utf8'));
const VPS = [{ width: 320, height: 568 }, { width: 195, height: 422 }, { width: 188, height: 333 }];
const AHEAD = () => planOf({ id: 'e2e-zoom', date: dateIn(20) });

// the longest word of an element's text, drawn in its own font, against the width it has
const wordFit = `(el) => {
  const cs = getComputedStyle(el), c = document.createElement('canvas').getContext('2d');
  c.font = cs.fontStyle + ' ' + cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily;
  const words = el.textContent.trim().split(/[\\s-]+/);
  return Math.max(...words.map((w) => c.measureText(w).width)) - (el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight));
}`;

for (const vp of VPS) {
  test('Your plan: the section keys do not overlap, and no label is cut or broken inside a word, at ' + vp.width + 'x' + vp.height, async ({ page }) => {
    await boot(page, { vp, plan: AHEAD() });
    await page.locator('[data-neu-calm-go]').click();
    await page.locator('[data-shell-tab="plan"]').click();
    await page.waitForTimeout(900);
    const m = await page.evaluate((fitSrc) => {
      const fit = eval(fitSrc);
      const keys = [...document.querySelectorAll('[data-yp-section]')].filter((k) => k.getClientRects().length);
      const rects = keys.map((k) => k.getBoundingClientRect());
      const overlaps = [];
      for (let i = 0; i < rects.length; i++) for (let j = i + 1; j < rects.length; j++) {
        const a = rects[i], b = rects[j];
        const w = Math.min(a.right, b.right) - Math.max(a.left, b.left), h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
        if (w > 1 && h > 1) overlaps.push(keys[i].getAttribute('data-yp-section') + '/' + keys[j].getAttribute('data-yp-section'));
      }
      const labels = keys.map((k) => k.querySelector('.neu-yp-key')).filter(Boolean);
      const cut = labels.filter((l) => l.scrollWidth > l.clientWidth + 1 || l.getBoundingClientRect().bottom > l.closest('[data-yp-section]').getBoundingClientRect().bottom + 1).map((l) => l.textContent);
      const broken = labels.filter((l) => fit(l) > 0.5).map((l) => l.textContent + ' +' + Math.round(fit(l)));
      const spill = keys.filter((k) => k.scrollHeight > k.clientHeight + 1 || k.getBoundingClientRect().right > innerWidth + 0.5).map((k) => k.getAttribute('data-yp-section'));
      return { n: keys.length, overlaps, cut, broken, spill, minW: Math.round(Math.min(...rects.map((r) => r.width))), sideways: document.documentElement.scrollWidth - innerWidth };
    }, wordFit);
    console.log('PLAN KEYS ' + vp.width + ': ' + m.n + ' keys, narrowest ' + m.minW + 'px, overlaps ' + JSON.stringify(m.overlaps) + ', cut ' + JSON.stringify(m.cut) + ', broken ' + JSON.stringify(m.broken) + ', spill ' + JSON.stringify(m.spill) + ', sideways ' + m.sideways);
    await page.screenshot({ path: SHOTS2 + 'zoom-plan-' + vp.width + '.png' });
    expect(m.n, 'the keys are there').toBeGreaterThan(8);
    expect(m.overlaps, 'keys that overlap').toEqual([]);
    expect(m.cut, 'labels cut').toEqual([]);
    expect(m.broken, 'labels with a word wider than the key').toEqual([]);
    expect(m.spill, 'keys whose content spills out').toEqual([]);
    expect(m.minW, 'the narrowest key is no narrower than the token').toBeGreaterThanOrEqual(TOK.size.keyMin);
    expect(m.sideways, 'the page scrolls sideways').toBeLessThanOrEqual(0);
  });

  test('the dock labels are whole at ' + vp.width + 'x' + vp.height, async ({ page }) => {
    await boot(page, { vp, plan: AHEAD() });
    await page.locator('[data-neu-calm-go]').click();
    await expect(page.locator('[data-shell-tabs]')).toBeVisible();
    await page.waitForTimeout(600);
    const m = await page.evaluate((fitSrc) => {
      const fit = eval(fitSrc);
      const dock = document.querySelector('[data-shell-tabs]').getBoundingClientRect();
      return [...document.querySelectorAll('[data-shell-tab]')].map((t) => {
        const s = t.querySelector('span') || t, cs = getComputedStyle(s), r = s.getBoundingClientRect();
        return { t: s.textContent, ellipsis: cs.textOverflow === 'ellipsis' && s.scrollWidth > s.clientWidth + 1, cutW: s.scrollWidth > s.clientWidth + 1, cutH: s.scrollHeight > s.clientHeight + 1,
          word: Math.round(fit(s)), outside: r.bottom > dock.bottom + 0.5 || r.top < dock.top - 0.5 || r.right > innerWidth + 0.5 || r.left < -0.5, box: [r.left, r.top, r.right, r.bottom, dock.top, dock.bottom].map(Math.round).join(',') };
      });
    }, wordFit);
    console.log('DOCK LABELS ' + vp.width + ': ' + JSON.stringify(m));
    await page.screenshot({ path: SHOTS2 + 'zoom-dock-' + vp.width + '.png' });
    for (const x of m) {
      expect(x.ellipsis, x.t + ' is cut with an ellipsis').toBe(false);
      expect(x.cutW || x.cutH, x.t + ' is clipped').toBe(false);
      expect(x.word, x.t + ' has a word wider than its box').toBeLessThanOrEqual(0);
      expect(x.outside, x.t + ' sits outside the dock or the screen: ' + x.box).toBe(false);
    }
  });

  test('After: the count field keeps its width and the stepper stays on screen at ' + vp.width + 'x' + vp.height, async ({ page }) => {
    await boot(page, { vp });
    await expect(page.locator('.neu-af-count')).toBeVisible();
    await page.waitForTimeout(500);
    const m = await page.evaluate(() => {
      const f = document.querySelector('.neu-af-count').getBoundingClientRect(), more = document.querySelector('[aria-label="One more"]').getBoundingClientRect(), fewer = document.querySelector('[aria-label="One fewer"]').getBoundingClientRect();
      return { field: Math.round(f.width), right: Math.round(Math.max(f.right, more.right)), left: Math.round(Math.min(f.left, fewer.left)), vw: innerWidth, sideways: document.documentElement.scrollWidth - innerWidth };
    });
    console.log('COUNT FIELD ' + vp.width + ': field ' + m.field + 'px, stepper ' + m.left + '-' + m.right + ' of ' + m.vw + ', sideways ' + m.sideways);
    await page.screenshot({ path: SHOTS2 + 'zoom-count-' + vp.width + '.png' });
    expect(m.field, 'the count field is at least the token wide').toBeGreaterThanOrEqual(TOK.size.countMin);
    expect(m.right, 'the stepper ends on screen').toBeLessThanOrEqual(m.vw);
    expect(m.left, 'the stepper starts on screen').toBeGreaterThanOrEqual(0);
    expect(m.sideways, 'the page scrolls sideways').toBeLessThanOrEqual(0);
  });
}

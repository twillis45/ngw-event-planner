import { test } from '@playwright/test';
import fs from 'fs'; import path from 'path';
import { boot, KEPT4, withOptions, DESKTOP, IPAD_L } from './flightsBuildKit.mjs';
test.beforeEach(({}, ti) => { test.skip(ti.project.name !== 'desktop'); });
test.use({ timezoneId: 'America/New_York', locale: 'en-US' });
for (const theme of ['dark', 'light']) test(`chip ${theme}`, async ({ page }) => {
  await boot(page, { ...DESKTOP, trip: withOptions(KEPT4), theme }); await page.waitForTimeout(400);
  const o = await page.evaluate(() => {
    const parse = (c) => { const m = /rgba?\(([^)]+)\)/.exec(c); const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; };
    const lum = ({ r, g, b }) => { const f = (x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
    const ratio = (a, b) => Math.round(((Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05)) * 100) / 100;
    const chip = document.querySelector('[data-chip="lowest"]'); const dot = chip.querySelector('[data-chip-dot]'); const cs = getComputedStyle(chip);
    const over = (el, base) => { let b = base; const ch = []; for (let e = el; e; e = e.parentElement) ch.push(e); for (const e of ch.reverse()) { const c = parse(getComputedStyle(e).backgroundColor); if (c.a > 0) b = { r: c.r * c.a + b.r * (1 - c.a), g: c.g * c.a + b.g * (1 - c.a), b: c.b * c.a + b.b * (1 - c.a), a: 1 }; } return b; };
    const page0 = document.documentElement.dataset.theme === 'dark' ? { r: 30, g: 32, b: 36, a: 1 } : { r: 230, g: 233, b: 237, a: 1 };
    const g = over(chip, page0); const dd = parse(getComputedStyle(dot).backgroundColor);
    return { text: chip.textContent.trim(), fs: cs.fontSize, textRatio: ratio(parse(cs.color), g), dotRatio: ratio(dd, g), dotColor: getComputedStyle(dot).backgroundColor, chipBg: cs.backgroundColor, dotW: dot.getBoundingClientRect().width, ariaHiddenDot: dot.getAttribute('aria-hidden') };
  });
  fs.writeFileSync(path.join(process.env.OUT, `chip-${theme}.json`), JSON.stringify(o, null, 1));
});

// ─── THE LIGHT RING KEEPS THE BLUE AND GETS A 1px #1762B7 EDGE JUST OUTSIDE IT (owner 12/28/2026) ───
// The CSS outline is the edge, the blue a shadow inside it; a field's inset ring gets the edge round the box. Dark is unchanged. @example.com plans only.
import { test, expect } from './fixtures.mjs';
import { boot } from './a11yKit.mjs';

const EDGE = 'rgb(23, 98, 183)', BLUE = 'rgb(77, 163, 255)';
const look = (loc) => loc.evaluate((el) => { const c = getComputedStyle(el); return { color: c.outlineColor, width: c.outlineWidth, offset: parseFloat(c.outlineOffset), shadow: c.boxShadow, inline: el.getAttribute('style') || '' }; });

for (const theme of ['light', 'dark']) {
  test('a focused row’s ring and a focused field’s ring, ' + theme, async ({ page }) => {
    await boot(page, { vp: { width: 1440, height: 900 }, theme });
    const row = page.locator('[data-step-row="turnout"]');
    await expect(row).toBeVisible({ timeout: 15_000 });
    const rest = await look(row);
    await page.keyboard.press('Shift'); await row.focus(); await page.waitForTimeout(400);
    const on = await look(row);
    if (theme === 'light') {
      expect({ color: on.color, width: on.width }).toEqual({ color: EDGE, width: '1px' });
      expect(on.shadow, 'the blue is a shadow inside the edge').toContain(BLUE);
      if (rest.shadow !== 'none') expect(on.shadow, 'the control keeps its own shadows').toContain(rest.shadow);
    } else {
      expect(on.color).toBe(BLUE);
      expect(on.shadow).not.toContain(EDGE);
    }
    await row.evaluate((el) => el.blur()); await page.waitForTimeout(100);
    expect((await look(row)).inline, 'the edge leaves with the focus').toBe(rest.inline);

    // a ring drawn inside the box: the outline stays the blue, the edge goes round it
    await page.evaluate(() => { const i = document.createElement('input'); i.id = 'ring-probe'; i.className = 'field'; (document.querySelector('[data-neu]') || document.body).appendChild(i); });
    const field = page.locator('#ring-probe');
    await page.keyboard.press('Shift'); await field.focus(); await page.waitForTimeout(400);
    const f = await look(field);
    expect(f.color).toBe(BLUE);
    expect(f.offset).toBeLessThan(0);
    if (theme === 'light') expect(f.shadow).toContain(EDGE + ' 0px 0px 0px 1px'); else expect(f.shadow).not.toContain(EDGE);

    // a ring drawn as a shadow (a select): the edge goes just outside it
    await page.evaluate(() => { const s = document.createElement('select'); s.id = 'ring-select'; (document.querySelector('[data-neu]') || document.body).appendChild(s); });
    const sel = page.locator('#ring-select');
    await page.keyboard.press('Shift'); await sel.focus(); await page.waitForTimeout(400);
    const q = await look(sel);
    expect(q.shadow).toContain(BLUE + ' 0px 0px 0px 2px');
    if (theme === 'light') expect(q.shadow).toContain(EDGE + ' 0px 0px 0px 3px'); else expect(q.shadow).not.toContain(EDGE);
  });
}

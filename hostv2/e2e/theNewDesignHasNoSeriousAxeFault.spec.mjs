// ─── THE NEW DESIGN HAS NO SERIOUS AXE FAULT (owner 12/30/2026) ─────────────
// A condition of making it the default: its main screens, phone and iPad, light
// and dark, carry no serious or critical axe finding (axe-core, the repo's own).
// Two findings are answered by a measurement or a ruling, never by id:
//   - the selected place's ink in light is owner-accepted at SELECTED_INK_FLOOR
//     (12/15/2026); only that one ink token, at or above that floor, passes;
//   - target-size on a row cut by its scroll edge passes only if, scrolled into
//     view, it hit-tests at least 24 by 24.
import { test, expect, settled, goToStage, openSectionByName } from './fixtures.mjs';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { SELECTED_INK_FLOOR } from './selectedInkFloor.mjs';

const AXE = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
const TOKENS = JSON.parse(readFileSync(new URL('../src/neuTokens.json', import.meta.url), 'utf8'));
test.use({ bypassCSP: true });

const VPS = { phone: [390, 844], 'iPad upright': [820, 1180], 'iPad sideways': [1180, 820] };
const SCREENS = [['entry'], ['Next step', 'stage'], ['Your plan', 'stage'], ['The Day', 'stage'], ['After', 'stage'],
  ['Guests & invite', 'section'], ['Food', 'section'], ['Venue', 'section'], ['Your money', 'section'], ['Calls to make', 'section'], ['You & settings', 'section']];

const open = async (page, theme, name, how) => {
  await page.goto(`./?theme=${theme}&neu=1`); await settled(page);
  const sample = page.getByRole('button', { name: /explore a sample/i }).first();
  if (await sample.count()) { await sample.click(); await settled(page); }
  await page.waitForTimeout(800);
  if (how) {
    const go = page.locator('[data-neu-calm-go]');
    if (await go.count()) { await go.first().click(); await page.waitForTimeout(600); }
    if (how === 'stage') await goToStage(page, name); else await openSectionByName(page, name);
  }
  await page.waitForTimeout(1500);
  await expect(page.locator('[data-neu]').first()).toBeAttached();
};

const scan = async (page) => {
  await page.evaluate(AXE);
  return page.evaluate(async () => {
    const r = await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] } });
    return r.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')
      .flatMap((v) => v.nodes.map((n) => ({ id: v.id, sel: n.target.join(' '), data: (n.any[0] || {}).data || null })));
  });
};

const reachesWhenScrolled = (page, sel) => page.locator(sel).first().evaluate((el) => {
  el.scrollIntoView({ block: 'center' });
  const r = el.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  return [[-11, -11], [11, -11], [-11, 11], [11, 11]].every(([x, y]) => { const t = document.elementFromPoint(cx + x, cy + y); return t === el || el.contains(t); });
});

// Named so a failure says what overflows the scrolling shell.
const pastTheShell = (page) => page.evaluate(() => {
  const app = document.getElementById('app'); const edge = app.getBoundingClientRect().top + app.clientHeight;
  return [...app.querySelectorAll('*')].filter((e) => { const r = e.getBoundingClientRect(); return r.height && r.bottom > edge + 1; })
    .slice(0, 8).map((e) => `${e.tagName}.${e.className} ${Math.round(e.getBoundingClientRect().bottom - edge)}px`);
});

for (const theme of ['light', 'dark']) for (const [vp, [w, h]] of Object.entries(VPS)) {
  test(`${vp}, ${theme}: no serious or critical axe finding on any main screen`, async ({ page }) => {
    test.setTimeout(240_000);
    await page.setViewportSize({ width: w, height: h });
    await page.emulateMedia({ colorScheme: theme });
    const found = [];
    for (const [name, how] of SCREENS) {
      await open(page, theme, name, how);
      for (const f of await scan(page)) {
        if (f.id === 'color-contrast' && f.data && theme === 'light'
          && f.data.fgColor === TOKENS.color.light.selectedInk.toLowerCase() && f.data.contrastRatio >= SELECTED_INK_FLOOR.light) continue;
        if (f.id === 'target-size' && await reachesWhenScrolled(page, f.sel)) continue;
        const extra = f.id === 'scrollable-region-focusable' ? ' past: ' + (await pastTheShell(page)).join(' | ')
          : f.id === 'color-contrast' && f.data ? ` ${f.data.contrastRatio} ${f.data.fgColor} on ${f.data.bgColor}` : '';
        found.push(`${name}: ${f.id} ${f.sel}${extra}`);
      }
    }
    expect(found).toEqual([]);
  });
}

// The calm entry says it is modal (aria-modal), so the keyboard stays in it.
for (const [vp, [w, h]] of Object.entries(VPS)) {
  test(`${vp}: Tab does not walk behind the calm entry, and the plan is back after it`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await open(page, 'light', 'entry');
    await expect(page.locator('[data-neu-calm]')).toBeVisible();
    const out = [];
    for (let i = 0; i < 14; i++) {
      await page.keyboard.press('Tab');
      const at = await page.evaluate(() => { const a = document.activeElement; return !a || a === document.body || a.closest('[data-neu-calm]') ? null : a.outerHTML.slice(0, 80); });
      if (at) out.push(at);
    }
    expect(out, 'focus landed behind the modal').toEqual([]);
    await page.locator('[data-neu-calm-go]').click();
    await expect(page.locator('[data-neu-calm]')).toHaveCount(0);
    expect(await page.locator('#app').evaluate((e) => !!e.closest('[inert]')), 'the plan is usable again').toBe(false);
  });
}

// ─── THE REVEAL'S STATUS CHIP IS INK, THE COLOR IS THE DOT (owner 12/24/2026 7:26 PM, 12/16 02:41) ───
// "Can't read green well and I thought the in progress was in amber." Each stage declares its state; the chip prints that state's
// legend word in the ordinary ink (--neu-c-ink2) at the tag size (--t-tag); only the dot is colored. Measured in both themes on the
// built bundle at 390x844: the chip's words are the legend's, one ink for every state, >= 4.5:1 on the chip's own face, at the tag
// size; the three states draw three different dots. Red-proof: put the green or amber word color back, or the 10px size, or the
// regex that guessed the state, and this fails (the census test/noStatusLookFromTextOrInlineColor.test.mjs guards the regex).
import { test, expect } from './fixtures.mjs';
import { STATUS } from '../src/statusLegend.js';

const SEED = "New Year's Eve party for 40 people on December 31 2027 in Nashville";

for (const theme of ['dark', 'light']) {
  test(`every reveal status chip is legend-word ink at the tag size, and only its dot is colored (${theme})`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.addInitScript(() => { try { localStorage.clear(); } catch { /* private */ } });
    await page.goto(`./?neu=1&elegant=1&theme=${theme}`);
    await page.getByRole('button', { name: 'Start my event' }).first().click();
    await page.getByPlaceholder(/crab feast/i).first().fill(SEED);
    await page.getByRole('button', { name: /^Put my plan together$/ }).click();
    await expect(page.locator('.rv-spinewrap.resolved')).toBeVisible({ timeout: 30000 });
    await page.waitForTimeout(1500);

    const rows = await page.locator('.rv-snode').evaluateAll((nodes) => {
      const lum = ([r, g, b]) => {
        const c = [r, g, b].map((v) => v / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
        return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
      };
      const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
      const rgb = (s) => (s.match(/[\d.]+/g) || []).map(Number);
      const root = getComputedStyle(document.documentElement);
      const stage = document.querySelector('.reveal-stage');
      const probe = (prop) => { const d = document.createElement('i'); d.style.color = `var(${prop})`; stage.appendChild(d); const c = getComputedStyle(d).color; d.remove(); return c; };
      const tagPx = (() => { const d = document.createElement('i'); d.style.fontSize = 'var(--t-tag)'; stage.appendChild(d); const v = getComputedStyle(d).fontSize; d.remove(); return parseFloat(v); })();
      const ink2 = probe('--neu-c-ink2');
      const bg = (prop) => { const d = document.createElement('i'); d.style.backgroundColor = `var(${prop})`; stage.appendChild(d); const c = getComputedStyle(d).backgroundColor; d.remove(); return c; };
      return nodes.map((n) => {
        const chip = n.querySelector('.rv-sstate');
        const cs = chip ? getComputedStyle(chip) : null;
        const [r, g, b, a = 1] = cs ? rgb(cs.color) : [0, 0, 0];
        let op = 1; for (let e = chip; e && e !== stage; e = e.parentElement) op *= Number(getComputedStyle(e).opacity);
        const face = cs ? rgb(cs.backgroundColor).slice(0, 3) : null;
        const ink = [r, g, b].map((v, i) => (face ? v * a * op + face[i] * (1 - a * op) : v));
        const dot = getComputedStyle(n.querySelector('.rv-sdot'), '::after');
        return {
          state: n.getAttribute('data-state'), word: chip ? chip.textContent : null,
          px: cs ? parseFloat(cs.fontSize) : null, tagPx, color: cs ? cs.color : null, ink2,
          ratio: face ? ratio(ink, face) : null, dot: dot.backgroundColor, dotToken: bg(`--neu-dot-${n.getAttribute('data-state')}`),
        };
      });
    });

    expect(rows.length, 'premise: the reveal shows stages').toBeGreaterThan(4);
    expect(new Set(rows.map((r) => r.state)), 'premise: all three states are on this reveal').toEqual(new Set(['done', 'needs', 'open']));
    for (const r of rows) {
      expect(STATUS[r.state], `the stage's state is a STATUS key (${r.state})`).toBeTruthy();
      expect(r.word, `the chip prints the legend's word for ${r.state}`).toBe(STATUS[r.state].word);
      expect(r.px, `${r.word} is the tag size`).toBe(r.tagPx);
      expect(r.px, `${r.word} is at least 12px`).toBeGreaterThanOrEqual(12);
      expect(r.color, `${r.word} is the ordinary ink, never a status color`).toBe(r.ink2);
      expect(r.ratio, `${r.word} ink on its chip face (${theme})`).toBeGreaterThanOrEqual(4.5);
    }
    // the color is only the dot, and the dot is the state's own token (painted, not left bare)
    for (const r of rows) expect(r.dot, `the ${r.state} dot is painted with --neu-dot-${r.state}`).toBe(r.dotToken);
    // one dot color per state, three different ones
    const dots = {};
    for (const r of rows) { dots[r.state] = dots[r.state] || new Set(); dots[r.state].add(r.dot); }
    for (const s of Object.keys(dots)) expect(dots[s].size, `${s} draws one dot color`).toBe(1);
    expect(new Set(Object.values(dots).map((v) => [...v][0])).size, 'done, needs and open draw three different dots').toBe(3);
  });
}

// ─── THE REVEAL'S STATUS CHIP WEARS ITS STATE (owner 12/25/2026; replaces 12/24 7:26 PM "the word is ink") ───
// DARK: the word is the state's color (green done, amber needs you, neutral open) on the carved face. LIGHT: a solid flat fill:
// DONE and OPEN in white words; NEEDS YOU on the dot's own amber with DARK words. Each stage declares its state; the chip prints that
// state's legend word at the tag size (--t-tag). Measured in both themes on the built bundle at 390x844: the chip's words are the
// legend's, >= 4.5:1 on the chip's own painted face, at the tag size; the three states draw three different dots. Red-proof: put the
// one-ink chip back, a 10px size, or the regex that guessed the state, and this fails (the census
// test/noStatusLookFromTextOrInlineColor.test.mjs guards the regex).
import { test, expect } from './fixtures.mjs';
import { STATUS } from '../src/statusLegend.js';

const SEED = "New Year's Eve party for 40 people on December 31 2027 in Nashville";

for (const theme of ['dark', 'light']) {
  test(`every reveal status chip wears its state's color at the tag size and reads on its own face (${theme})`, async ({ page }) => {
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
      const stage = document.querySelector('.reveal-stage');
      const probe = (prop) => { const d = document.createElement('i'); d.style.color = `var(${prop})`; stage.appendChild(d); const c = getComputedStyle(d).color; d.remove(); return c; };
      const tagPx = (() => { const d = document.createElement('i'); d.style.fontSize = 'var(--t-tag)'; stage.appendChild(d); const v = getComputedStyle(d).fontSize; d.remove(); return parseFloat(v); })();
      // what each state's chip must wear (owner 12/25/2026), read from the app's own tokens
      const WHITE = 'rgb(255, 255, 255)';
      const want = (state, light) => (light
        ? { done: { word: WHITE, face: bg('--neu-status-done') }, needs: { word: probe('--neu-c-ink'), face: bg('--neu-status-needs') }, open: { word: WHITE, face: bg('--neu-status-open-ink') } }
        : Object.fromEntries(['done', 'needs', 'open'].map((s) => [s, { word: probe(`--neu-status-${s}-ink`), face: bg('--neu-c-page') }])))[state];
      const bg = (prop) => { const d = document.createElement('i'); d.style.backgroundColor = `var(${prop})`; stage.appendChild(d); const c = getComputedStyle(d).backgroundColor; d.remove(); return c; };
      const light = document.documentElement.getAttribute('data-theme') === 'light';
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
          px: cs ? parseFloat(cs.fontSize) : null, tagPx, color: cs ? cs.color : null, fill: cs ? cs.backgroundColor : null,
          want: want(n.getAttribute('data-state'), light), shadow: cs ? cs.boxShadow : null, image: cs ? cs.backgroundImage : null,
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
      expect(r.color, `${r.word} word color (${theme})`).toBe(r.want.word);
      expect(r.fill, `${r.word} chip face, opaque (${theme})`).toBe(r.want.face);
      expect(r.image, `${r.word} chip face is flat`).toBe('none');
      if (theme === 'light') expect(r.shadow, `${r.word} light fill is flat, not carved`).toBe('none');
      else expect(r.shadow, `${r.word} dark chip stays carved`).toContain('inset');
      expect(r.ratio, `${r.word} ink on its chip face (${theme})`).toBeGreaterThanOrEqual(4.5);
    }
    // the three states never look alike: three words colors in dark, three faces in light
    const looks = new Set(rows.map((r) => (theme === 'light' ? r.fill : r.color)));
    expect(looks.size, 'done, needs and open draw three different chips').toBe(3);
    // the dot is the state's own token (painted, not left bare)
    for (const r of rows) expect(r.dot, `the ${r.state} dot is painted with --neu-dot-${r.state}`).toBe(r.dotToken);
    // one dot color per state, three different ones
    const dots = {};
    for (const r of rows) { dots[r.state] = dots[r.state] || new Set(); dots[r.state].add(r.dot); }
    for (const s of Object.keys(dots)) expect(dots[s].size, `${s} draws one dot color`).toBe(1);
    expect(new Set(Object.values(dots).map((v) => [...v][0])).size, 'done, needs and open draw three different dots').toBe(3);
  });
}

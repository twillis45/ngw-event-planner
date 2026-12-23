// The selected tile's icon and label read as the bar's blue (owner 12/15/2026 19:24). Token-level guard; the painted numbers are
// e2e/theSelectedTileIsOneBlue.spec.mjs. In light the bar is #4DA3FF (2.0:1 on the pressed face): no 4:1 ink is within dE 19 of it,
// so the shipped ink is the 4.2:1 candidate, an OWNER-ACCEPTED sub-4.5 exception (docs/audits/2026-12-15_ACCENT_INK.md).
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { SELECTED_INK_FLOOR } from '../e2e/selectedInkFloor.mjs';
import { hex2rgb, contrast, deltaE2000 } from '../review-artifacts/accent-ink/colorMath.mjs';

const tk = JSON.parse(fs.readFileSync(new URL('../src/neuTokens.json', import.meta.url), 'utf8'));
const css = (f) => fs.readFileSync(new URL('../src/' + f, import.meta.url), 'utf8');
const L = tk.color.light, D = tk.color.dark;
const ink = { light: L.selectedInk || L.accentInk, dark: D.selectedInk || D.accentInk };
const FLOOR = SELECTED_INK_FLOOR.light, MAX_DE = 21.5, MAX_DE_DARK = 1.5;

describe('the selected tile ink', () => {
  it('light: >= 4.2:1 on the pressed face (well) and on the page, and as near the bar as that allows', () => {
    expect(contrast(hex2rgb(ink.light), hex2rgb(L.well))).toBeGreaterThanOrEqual(FLOOR);
    expect(contrast(hex2rgb(ink.light), hex2rgb(L.page))).toBeGreaterThanOrEqual(FLOOR);
    expect(deltaE2000(hex2rgb(ink.light), hex2rgb(L[tk.bar.color]))).toBeLessThanOrEqual(MAX_DE);
  });
  it('dark: the ink is the bar color (dE <= 1.5), left unchanged', () => {
    expect(deltaE2000(hex2rgb(ink.dark), hex2rgb(D[tk.bar.color]))).toBeLessThanOrEqual(MAX_DE_DARK);
    expect(D.accentInk).toBe('#4DA3FF');
  });
  it('the bar is unchanged: the accent, #4DA3FF in both themes', () => {
    expect(tk.bar.color).toBe('accent');
    expect(L.accent).toBe('#4DA3FF'); expect(D.accent).toBe('#4DA3FF');
  });
  it('every other consumer keeps the accent ink (links, legend, off-lead, steel): it is still the 4.6:1 text blue', () => {
    expect(L.accentInk).toBe('#1762B7');
    expect(theme().includes("set('--neu-c-accent-ink', NEU.accentInk)")).toBe(true);
  });
  it('theme.js publishes the one token, falling back to accentInk where a theme sets none', () => {
    expect(theme()).toMatch(/set\('--neu-c-selected-ink', NEU\.selectedInk \|\| NEU\.accentInk\)/);
  });
  it('the selected-tile rules read --neu-c-selected-ink, and nothing else selected reads accent-ink', () => {
    const shell = css('neu-vp-shell.css'), dp = css('neu-dp.css');
    const sel = [[shell, /\.srail-place\.on\{[^}]*\}/], [shell, /\.srail-g:has\(\.srail-prog\) > \.srail-row\.on\{ color:[^}]*\}/], [shell, /\.srail-row\.on \.neu-yp-key\{[^}]*\}/], [dp, /\.yp-row\[data-yp-sel\]\{[^}]*\}/], [dp, /\.yp-row\[data-yp-sel\] \.neu-yp-key\{[^}]*\}/]];
    for (const [src, re] of sel) { const m = src.match(re); expect(m, String(re)).not.toBeNull(); expect(m[0]).toContain('var(--neu-c-selected-ink)'); expect(m[0]).not.toContain('--neu-c-accent-ink'); }
  });
});
const theme = () => fs.readFileSync(new URL('../src/theme.js', import.meta.url), 'utf8');

// ─── THE DEPTH LOOK'S COPY READS IN BOTH THEMES (owner, 12/9/2026 9:21 AM) ──
// "Make sure copy contrast is good for both light and dark." Every TEXT token
// in neuTokens.json clears 4.6:1 (AA, with margin) on the two grounds copy sits
// on, the plate (page) and a carved well, in dark and in light; and on the
// screen-off ground (night). accent and warnLight are LIGHTS (LEDs, the lit lip,
// the glow), never text; text in the accent's hue is accentInk.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const TOK = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'src', 'neuTokens.json'), 'utf8')).color;
const NEU = fs.readFileSync(path.join(__dirname, '..', 'src', 'neu.css'), 'utf8');
const lum = (hex) => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const TEXT = ['ink', 'ink2', 'muted', 'faint', 'dim', 'hint', 'accentInk', 'ok', 'warn', 'danger'];

describe('the depth look’s copy reads in both themes', () => {
  for (const theme of ['dark', 'light']) {
    for (const k of TEXT) {
      it(`${theme} ${k} clears 4.6:1 on the plate, a well and the screen-off ground`, () => {
        for (const g of ['page', 'well', 'night']) expect(ratio(TOK[theme][k], TOK[theme][g])).toBeGreaterThanOrEqual(4.6);
      });
    }
  }
  it('no light token is brown: no warm hue at low lightness (owner 12/9 9:44 AM)', () => {
    const hsl = (hex) => {
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
      const mx = Math.max(r, g, b); const mn = Math.min(r, g, b); const l = (mx + mn) / 2; const d = mx - mn;
      const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
      let h = 0; if (d) h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
      return [((h * 60) + 360) % 360, s, l];
    };
    for (const [k, v] of Object.entries(TOK.light)) {
      if (typeof v !== 'string' || !v.startsWith('#')) continue;
      const [h, s, l] = hsl(v);
      const brown = h >= 15 && h <= 50 && s > 0.08 && l < 0.32; // #8A4F06 (h33 l.28) was brown; #AD3F00 (h22 l.34) is orange
      expect(brown, `${k} ${v} reads brown`).toBe(false);
    }
  });
  it('links and steel text take the accent’s text token, never the light', () => {
    expect(NEU).toContain('--steel: var(--neu-c-accent-ink);');
    expect(NEU).toContain('--steel-soft: var(--neu-c-accent-ink);');
    expect(NEU).toContain('--faint: var(--neu-c-faint);');
  });
});

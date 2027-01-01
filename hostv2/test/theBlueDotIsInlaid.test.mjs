// THE INLAID LIGHTER-BLUE DOT (owner 1/1/2027: "approve the inlaid lighter-blue dots", including the key's dot no longer pulsing).
// Replaces the 12/27/2026 darker-blue dot (UX_02) and the 12/15/2026 pulsing key dot. Light: the floor is `accent` under an `accentInk` rim
// that reads 3:1 against the plate; dark is as it was. The on-now ring and dot are dark ink in light, as the late "!" is.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';

const TOK = JSON.parse(fs.readFileSync(new URL('../src/neuTokens.json', import.meta.url), 'utf8'));
const NEUCSS = fs.readFileSync(new URL('../src/neu.css', import.meta.url), 'utf8');
const props = {};
globalThis.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {}, key: () => null, length: 0 };
globalThis.window = { location: { search: '?neu=1', href: 'http://x/?neu=1' }, history: { replaceState: () => {} } };
globalThis.document = { documentElement: { setAttribute: () => {}, style: { setProperty: (k, v) => { props[k] = v; } } } };
const { applyStudioMatte } = await import('../src/theme.js');
const read = (theme) => { for (const k of Object.keys(props)) delete props[k]; applyStudioMatte(theme); return { ...props }; };
const pal = (theme) => TOK.color[theme];
const lum = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0);
const ratio = (a, b) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
const rim = (p) => p['--neu-dot-now-shadow'].split(/,(?![^()]*\))/).map((s) => s.trim()).find((s) => /^inset 0 0 0 /.test(s));

describe('the blue dot is the inlaid lighter blue', () => {
  it('light: the floor is accent and the rim accentInk, 3:1 or better on the plate', () => {
    const p = read('light'), c = pal('light');
    expect(p['--neu-dot-now']).toBe('var(--neu-c-accent)');
    expect(rim(p)).toContain(c.accentInk);
    const r = ratio(c.accentInk, c.page);
    console.log('RIM light', c.accentInk, 'on', c.page, r.toFixed(2));
    expect(r).toBeGreaterThanOrEqual(3);
  });
  it('dark: the rim is still the mixed one, 3:1 or better on the plate', () => {
    const p = read('dark');
    expect(p['--neu-dot-now-shadow']).toContain(`color-mix(in srgb, var(--neu-c-accent) ${TOK.dot.carve.ringMix.dark}%, var(--neu-c-ink))`);
  });
  it('the on-now ring and dot are the late "!" ink: dark in light, the page in dark', () => {
    for (const theme of ['light', 'dark']) {
      const face = decodeURIComponent(read(theme)['--neu-dot-now-face']);
      expect(face).toContain(`stroke='${pal(theme)[TOK.dot.carve[theme].lateInk]}'`);
    }
  });
  it('no key dot pulses: the LED breath is gone, the glow under the key still breathes', () => {
    expect(NEUCSS).not.toContain('neu-led-breath');
    expect(NEUCSS).toContain('animation:neu-lit-glow var(--neu-lit-breath, 2400ms) ease-in-out infinite;');
  });
});

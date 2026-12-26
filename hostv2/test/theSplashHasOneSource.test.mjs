// The splash has one source (owner 12/26/2026, "Build No shadow"): src/splash.js draws the first paint and the app's splash, and every
// number is neuTokens.json. These are the rules that would drift quietly if a second copy appeared.
import { describe, test, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import TOK from '../src/neuTokens.json';
import { THEME_KEY } from '../src/theme.js';
import { splashCss } from '../src/splash.js';
import { splashBoot } from '../src/splashBoot.js';

const read = (p) => readFileSync(fileURLToPath(new URL(p, import.meta.url)), 'utf8');

// Runs the first paint's script at an address, with what that browser saved.
const boot = (search, saved) => {
  const attrs = {};
  const meta = { setAttribute: (k, v) => { attrs.themeColor = v; } };
  splashBoot({
    location: { search },
    localStorage: { getItem: (k) => (k === THEME_KEY ? saved : null) }, sessionStorage: { getItem: () => null },
    document: { documentElement: { setAttribute: (k, v) => { attrs[k] = v; } }, querySelector: () => meta },
  });
  return attrs;
};

describe('the splash has one source', () => {
  test('the cover lift is the named 640ms token, and the splash reads it', () => {
    expect(TOK.motion.dur.coverLift).toBe(640);
    expect(read('../src/splashLift.js')).toContain('dur.coverLift');
  });
  test('index.html carries the slot, not a second copy of the markup or its colors', () => {
    const html = read('../index.html');
    expect(html).toContain('<!--ngw-splash-->');
    expect(html).not.toContain('splash-name');
  });
  test('no time, color or layer of the splash is typed outside neuTokens.json', () => {
    for (const f of ['../src/splash.js', '../src/splashLift.js', '../src/splashBoot.js', '../src/splashDue.js']) {
      const code = read(f).replace(/\/\/.*$/gm, '');
      expect(code, f + ': a color').not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(/);
      expect(code, f + ': a time').not.toMatch(/\b\d+m?s\b/);
      expect(code, f + ': a layer').not.toMatch(/z-index:\s*\d/);
    }
    expect(splashCss()).toContain(`z-index:${TOK.layer.splash};`);
  });
  test('it covers the calm entry and stays under the palette', () => {
    expect(TOK.layer.splash).toBeGreaterThan(Number(/\.neu-calm\{[^}]*z-index:(\d+)/.exec(read('../src/neu.css'))[1]));
  });
  test('the first paint takes the saved theme, and the address wins over it', () => {
    expect(boot('', 'light')).toMatchObject({ 'data-spl': '', 'data-spl-theme': 'light', themeColor: TOK.color.light.page });
    expect(boot('', null)).toMatchObject({ 'data-spl-theme': 'dark', themeColor: TOK.color.dark.page });
    expect(boot('?theme=dark', 'light')['data-spl-theme']).toBe('dark');
  });
  test('a guest page, a helper page and the stay cockpit never wear it', () => {
    // every address main.jsx routes away from the host shell
    const routed = [...read('../src/main.jsx').matchAll(/get\('(vendor|helper|family|rsvp|invite-preview)'\)/g)].map((m) => m[1]);
    expect(new Set(routed).size).toBe(5);
    for (const k of routed) expect(boot('?' + k + '=abc', 'light'), k).toEqual({});
    expect(boot('?demo=lodging', 'light')).toEqual({});
    expect(boot('?demo=1', 'light')['data-spl']).toBe('');
  });
});

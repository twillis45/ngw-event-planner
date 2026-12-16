// ─── HAPTIC ROLES: ONE LADDER, EVERY PULSE FELT (owner 12/15/2026: "I don't feel any feedback on samsung for haptic") ───
// Canvas M1 "light tap on press; success on hold complete", FL1 tick [8,40,8]. An 8 ms pulse is below what an Android
// motor renders, so the roles keep the canvas SHAPE at HAPTIC_FLOOR_MS or more. This pins: every pulse (even slot of a
// vibrate/pause/vibrate pattern) clears the floor; no caller restates a duration; every role name a caller uses exists.
// Verified here by reading source and values; NOT felt on a Samsung. HAPTIC_ROOT points the same checks at another checkout.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';

const ROOT = process.env.HAPTIC_ROOT || path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const fb = await import(pathToFileURL(path.join(ROOT, 'src/lib/feedback.js')).href);
const files = [];
(function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    if (e.name === 'node_modules' || e.name === '__tests__' || e.name.startsWith('.') || e.name === 'dist') continue;
    const f = path.join(d, e.name);
    if (e.isDirectory()) walk(f); else if (/\.(jsx?|mjs)$/.test(e.name)) files.push(f);
  }
})(path.join(ROOT, 'src')); (function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const f = path.join(d, e.name);
    if (e.isDirectory()) walk(f); else if (/\.(jsx?|mjs)$/.test(e.name)) files.push(f);
  }
})(path.join(ROOT, 'hostv2/src'));
const rel = (f) => path.relative(ROOT, f);
const src = (f) => fs.readFileSync(f, 'utf8');
const code = (s) => s.split('\n').filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).join('\n');

describe('haptic roles', () => {
  it('(premise) the ladder and the floor exist', () => {
    expect(fb.HAPTIC_FLOOR_MS, 'HAPTIC_FLOOR_MS exported').toBeGreaterThanOrEqual(15);
    expect(Object.keys(fb.VIBE_BANDS).length).toBeGreaterThanOrEqual(8);
  });
  it('every pulse of every role clears the floor', () => {
    for (const [role, v] of Object.entries(fb.VIBE_BANDS)) {
      const pat = Array.isArray(v) ? v : [v];
      pat.forEach((ms, i) => { if (i % 2 === 0) expect(`${role}[${i}]=${ms}`).toBe(`${role}[${i}]=${ms >= fb.HAPTIC_FLOOR_MS ? ms : 'BELOW FLOOR'}`); });
    }
  });
  it('a pattern starts with a pulse, not a pause (a leading 0 made "doubles" single buzzes)', () => {
    for (const [role, v] of Object.entries(fb.VIBE_BANDS)) if (Array.isArray(v)) expect(`${role}:${v[0]}`).not.toBe(`${role}:0`);
  });
  it('every role is defined once', () => {
    const s = src(path.join(ROOT, 'src/lib/feedback.js'));
    const body = s.slice(s.indexOf('export const VIBE_BANDS'), s.indexOf('};', s.indexOf('export const VIBE_BANDS')));
    const names = [...body.matchAll(/^\s{2}(\w+):/gm)].map((m) => m[1]);
    expect(new Set(names).size).toBe(names.length);
  });
  it('only the engine and the press shim call navigator.vibrate', () => {
    const bad = files.filter((f) => /navigator\.vibrate\s*\(/.test(code(src(f))) && !/src\/lib\/feedback\.js$|hostv2\/src\/neuPress\.js$/.test(f)).map(rel);
    expect(bad).toEqual([]);
  });
  it('no caller passes a literal duration to buzz or haptic', () => {
    const bad = [];
    for (const f of files) code(src(f)).split('\n').forEach((l, i) => { if (/\b(buzz|haptic)\(\s*(\d|\[)/.test(l)) bad.push(`${rel(f)}:${i + 1}`); });
    expect(bad).toEqual([]);
  });
  it('every role name a caller uses exists', () => {
    const bad = [];
    for (const f of files) for (const m of code(src(f)).matchAll(/\bhaptic\(\s*'(\w+)'\s*\)/g)) if (!(m[1] in fb.VIBE_BANDS)) bad.push(`${rel(f)}: ${m[1]}`);
    for (const [, band] of Object.entries(fb.FEEDBACK_BAND)) expect(band in fb.VIBE_BANDS, band).toBe(true);
    expect(bad).toEqual([]);
  });
  it('press haptics ride click only: never hover or scroll', () => {
    const p = code(src(path.join(ROOT, 'hostv2/src/neuPress.js')));
    expect(p).not.toMatch(/mouseenter|mouseover|pointerover|['"]scroll['"]/);
  });
});

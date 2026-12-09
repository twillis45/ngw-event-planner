// ─── THE SURFACE SYSTEM (owner 12/8/2026, depth-look step 1) ─────────────────
// Key, well, tray, and one light. Height is status; at most one lit thing;
// a well fills only from a real total; and every rule lives behind the flag.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { neuKeyClass, wellFill, oneLit } from '../src/neuMode.js';

describe('neuKeyClass: raised, pressed, lit', () => {
  it('names the state, and only the state asked for', () => {
    expect(neuKeyClass()).toBe('neu-key');
    expect(neuKeyClass({ pressed: true })).toBe('neu-key is-pressed');
    expect(neuKeyClass({ lit: true, size: 'big' })).toBe('neu-key is-lit is-big');
  });
});

describe('wellFill: a well fills from a real total, never a guess', () => {
  it('clamps to 0–1 and is empty without a total', () => {
    expect(wellFill(3, 4)).toBe(0.75);
    expect(wellFill(9, 4)).toBe(1);
    expect(wellFill(-1, 4)).toBe(0);
    expect(wellFill(2, 0)).toBe(0);
    expect(wellFill(undefined, undefined)).toBe(0);
  });
});

describe('oneLit: two lit keys on one surface is a bug, so only the first stays lit', () => {
  it('keeps the first true, drops the rest', () => {
    expect(oneLit([false, true, true])).toEqual([false, true, false]);
    expect(oneLit([false, false])).toEqual([false, false]);
    expect(oneLit(null)).toEqual([]);
  });
});

describe('the depth look never leaks: every neu.css rule is scoped', () => {
  it('each selector starts with a neu-* class, [data-neu], or sits in an @-rule of those', () => {
    // neu.css and every neu-*.css beside it (phases 3 and 4 have files of their own).
    const dir = path.resolve(__dirname, '../src');
    const css = fs.readdirSync(dir).filter((f) => /^neu(-[a-z]+)?\.css$/.test(f))
      .map((f) => fs.readFileSync(path.join(dir, f), 'utf8')).join('\n')
      .replace(/@import[^;]+;/g, '').replace(/\/\*[\s\S]*?\*\//g, '');
    const bad = [];
    const re = /([^{}]+)\{/g; let m;
    while ((m = re.exec(css))) {
      const sel = m[1].trim();
      if (!sel || sel.startsWith('@') || /^(\d+%|from|to)(,\s*\d+%)*$/.test(sel)) continue;
      for (const one of sel.split(',').map((s) => s.trim())) {
        if (!/^(\.neu-|\[data-neu\])/.test(one)) bad.push(one);
      }
    }
    expect(bad).toEqual([]);
  });
});

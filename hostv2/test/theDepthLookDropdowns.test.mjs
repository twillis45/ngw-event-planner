// ─── EVERY DROPDOWN WEARS THE DEPTH LOOK (owner 12/12/2026 01:30: "make sure dropdown everywhere where possible") ──
// The app has 14 native <select>s. The canvas had no dropdown spec, so under ?neu=1 they were the browser's default
// grey box. One rule set (neu-select.css) gives every one the canvas's recipe: a carved well, one caret drawn from
// tokens, a lit lip on focus. The phone's own picker stays (it is the best picker on a phone), so each select keeps
// its accessible name and its value. This test also fails when a NEW select is added without a name.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const SRC = path.join(__dirname, '..', 'src');
const CSS = fs.readFileSync(path.join(SRC, 'neu-select.css'), 'utf8');
const NEU = fs.readFileSync(path.join(SRC, 'neu.css'), 'utf8');

describe('dropdowns in the depth look', () => {
  it('neu.css imports the dropdown rules', () => {
    expect(NEU).toContain("@import './neu-select.css';");
  });
  it('every rule is behind the flag; no literal colour', () => {
    const body = CSS.replace(/\/\*[\s\S]*?\*\//g, '');
    const sel = body.split('}').map((r) => r.split('{')[0].trim()).filter(Boolean);
    expect(sel.length).toBeGreaterThan(3);
    for (const s of sel) for (const part of s.split(',')) expect(part.trim()).toMatch(/^\[data-neu\]/);
    expect(body).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(/);
  });
  it('a select is a carved well with a caret from tokens and a lit lip on focus', () => {
    expect(CSS).toMatch(/select[^{]*\{[^}]*appearance:\s*none/);
    expect(CSS).toMatch(/select[^{]*\{[^}]*box-shadow:\s*var\(--neu-carve\)/);
    expect(CSS).toMatch(/select[^{]*\{[^}]*min-height:\s*var\(--neu-sz-tap\)/);
    expect(CSS).toMatch(/linear-gradient\([^)]*var\(--neu-c-muted\)/);
    expect(CSS).toMatch(/select:focus[^{]*\{[^}]*var\(--neu-now\)/);
    expect(CSS).toMatch(/select option[^{]*\{[^}]*var\(--neu-c-ink\)/);
  });
  it('one source: no raw size in the rules (only the 1px and 2px of an edge); every size is a token the JSON defines', () => {
    const body = CSS.replace(/\/\*[\s\S]*?\*\//g, '');
    const raw = [...body.matchAll(/(?<![\w.-])(\d+(?:\.\d+)?)px/g)].map((m) => m[1]).filter((n) => !['1', '2'].includes(n));
    expect(raw).toEqual([]);
    const TOK = JSON.parse(fs.readFileSync(path.join(SRC, 'neuTokens.json'), 'utf8'));
    const group = { r: 'radius', ty: 'type', sp: 'space', sz: 'size' };
    for (const [, g, k] of body.matchAll(/--neu-(r|ty|sp|sz)-([A-Za-z]+)/g)) expect(TOK[group[g]], g + '-' + k).toHaveProperty(k);
  });
  it('every <select> in the app has an accessible name', () => {
    const bad = [];
    for (const f of fs.readdirSync(SRC).filter((n) => n.endsWith('.jsx'))) {
      const s = fs.readFileSync(path.join(SRC, f), 'utf8');
      for (const m of s.matchAll(/<select\b/g)) {
        const tag = s.slice(m.index, m.index + 700);
        const before = s.slice(Math.max(0, m.index - 400), m.index);
        const named = /aria-label(ledby)?=/.test(tag.split(/>\s*\n?\s*(<option|\{)/)[0]) || /<label[^>]*>[^<]*(<[^/][^>]*>[^<]*)*$/.test(before) || /htmlFor="metro-market-pick"/.test(s.slice(m.index - 1500, m.index));
        if (!named) bad.push(f + ':' + (s.slice(0, m.index).split('\n').length));
      }
    }
    expect(bad).toEqual([]);
  });
});

// ─── STATUS COLORS ARE TOKENS, ONE VALUE PER ROLE (owner, 12/5/2026) ─────────
//
// Option B ("status in solid chips, both themes") moved the status inks, the
// chips, the bar green, the you-are-here steel, the bar track and the toast to
// tokens. The owner's rule with it: every color is a token, every use reads
// var(--token), and no rule this change touched carries a color literal.
//
//   (1) every rule below, in styles.css and the Guests kit's kit.css, holds no
//       hex, rgb[a] or hsl[a] literal: only var(--token) and keywords;
//   (2) each role's token is set by theme.js in BOTH themes, to a color;
//   (3) one bar green: every bar, dot, segment and check that means "done"
//       or "yes" reads --seg-done, and none of them reads --ok (the text
//       green, which stays for words and for filled surfaces that carry
//       words: the all-set tile, the green toast, the next bar).
//
// Reads source and runs applyStudioMatte against a stub document; no browser.
// Red-proofed 12/5/2026: a raw #0C994C in .bop-bought failed (1); --ok in
// .bop-dot failed (3); the #504 head (toast on --ok, figures and badges on
// the steel) failed (4).
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const read = (p) => fs.readFileSync(path.resolve(HERE, p), 'utf8');

// Every rule (selector + declarations), comments dropped; @media bodies are
// walked into, so a rule inside a query counts the same.
const rules = (css) => {
  const src = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const out = [];
  const walk = (s) => {
    let i = 0;
    while (i < s.length) {
      const open = s.indexOf('{', i);
      if (open < 0) break;
      const sel = s.slice(i, open).trim();
      let depth = 1, j = open + 1;
      while (j < s.length && depth) { if (s[j] === '{') depth++; else if (s[j] === '}') depth--; j++; }
      const body = s.slice(open + 1, j - 1);
      if (sel.startsWith('@')) walk(body); else out.push({ sel, body });
      i = j;
    }
  };
  walk(src);
  return out;
};

const LITERAL = /#[0-9a-f]{3,8}\b|\brgba?\(|\bhsla?\(/i;

// The rules this change wrote or touched.
const TOUCHED = {
  '../src/styles.css': [
    '.pp-seg.is-now', '.pp-seg.is-done', '.tt-part > i', '.tt-part.is-open > i', '.tt-part.is-now > i', '.tt-part.is-now > i::after',
    '.srail-row:has(> .yp-st.is-now) .srail-l::after', '.srail-row:has(> .yp-st.is-now) .srail-l::before',
    '.bop-bought', '.bop-still', '.bop-dot', '.yp-st.is-done', '.yp-st.is-now',
    '.done-fold .done-ck', '.toast', '.toast.ok', '.toast.ok .toast-undo', '.toast-undo',
    // PR #504 feedback: the toast's own pair, the neutral figures and badges.
    '.toast.ok .toast-undo:hover', '.bop-figs', '.fg-badge',
  ],
  '../../src/guestsKit/kit.css': ['.gk .partbar .spent', '.gk .row.check.got .tickbtn .box'],
};
const touched = (file) => {
  const want = TOUCHED[file];
  return rules(read(file)).filter((r) => r.sel.split(',').map((x) => x.trim()).some((x) => want.some((w) => x === w || x.endsWith(' ' + w))));
};

describe('status colors are tokens', () => {
  for (const file of Object.keys(TOUCHED)) {
    it(`${path.basename(file)}: every touched rule holds no color literal`, () => {
      const found = touched(file);
      expect(found.length, 'the touched rules are found').toBeGreaterThanOrEqual(TOUCHED[file].length);
      const raw = found.filter((r) => LITERAL.test(r.body)).map((r) => `${r.sel} { ${r.body.trim().slice(0, 80)} }`);
      expect(raw).toEqual([]);
    });
  }

  it('each role is a token theme.js sets in both themes', async () => {
    const props = {};
    globalThis.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {}, key: () => null, length: 0 };
    globalThis.window = { location: { search: '', href: 'http://x/' }, history: { replaceState: () => {} } };
    globalThis.document = { documentElement: { setAttribute: () => {}, style: { setProperty: (k, v) => { props[k] = v; } } } };
    const { applyStudioMatte } = await import('../src/theme.js');
    const ROLES = ['--ok', '--ok-tint', '--on-ok', '--warn', '--warn-tint', '--steel-soft', '--steel-tint', '--danger', '--danger-tint',
      '--progress', '--progress-tint', '--seg-done', '--seg-open', '--seg-now', '--bar-track',
      '--toast-bg', '--toast-ink', '--badge-ink', '--badge-tint'];
    const missing = [];
    for (const theme of ['light', 'dark']) {
      for (const k of Object.keys(props)) delete props[k];
      applyStudioMatte(theme);
      for (const k of ROLES) if (!/^(#[0-9a-f]{6}|rgba?\()/i.test(String(props[k] || ''))) missing.push(`${theme} ${k}: ${props[k]}`);
    }
    expect(missing).toEqual([]);
  });

  it('the toast reads its own pair, and the figures and letter badges are not the link steel (PR #504)', () => {
    const all = rules(read('../src/styles.css'));
    const body = (sel) => all.filter((r) => r.sel.split(',').map((x) => x.trim()).includes(sel)).map((r) => r.body).join(';');
    const bad = [];
    for (const sel of ['.toast.ok', '.toast.ok .toast-undo', '.toast.ok .toast-undo:hover']) {
      const b = body(sel);
      if (!/var\(--toast-bg\)/.test(b)) bad.push(`${sel}: does not read --toast-bg`);
      if (/var\(--(ok|on-ok)\)/.test(b)) bad.push(`${sel}: still reads --ok or --on-ok`);
    }
    for (const sel of ['.bop-figs', '.fg-badge']) if (/var\(--steel-(soft|tint)\)/.test(body(sel))) bad.push(`${sel}: reads the link steel`);
    expect(bad).toEqual([]);
  });

  it('one bar green: every done bar, dot, segment and check reads --seg-done, never --ok', () => {
    const MARKS = {
      '../src/styles.css': ['.pp-seg.is-done', '.tt-part > i', '.eprog-seg.is-done', '.bop-bought', '.bop-dot', '.done-fold .done-ck',
        '.fg-track.done i', '.frow.got .fcheck', '.fopen.got .fcheck', '.receipt .rdot', '.hero.elegant .rb-dot',
        '.hero.elegant .ac-bar', '.then-spine-link', '.then-spine::before', '.memory-note::before', '.ivd-live i'],
      '../../src/guestsKit/kit.css': ['.gk .partbar .spent', '.gk .row.check.got .tickbtn .box', '.gk .hbar .yes', '.gk .gk-dot.yes'],
    };
    const bad = [];
    for (const [file, sels] of Object.entries(MARKS)) {
      const all = rules(read(file));
      for (const s of sels) {
        const hit = all.filter((r) => r.sel.split(',').map((x) => x.trim()).includes(s));
        const bg = hit.map((r) => (r.body.match(/background(?:-color)?\s*:\s*([^;]+)/) || [])[1]).filter(Boolean);
        if (!bg.length) bad.push(`${s}: no background`);
        for (const v of bg) if (v.trim() !== 'var(--seg-done)') bad.push(`${s}: ${v.trim()}`);
      }
    }
    expect(bad).toEqual([]);
  });

  // NOT in the list above on purpose: the calendar's done check (.cal-check.is-on::before) was a CSS circle in
  // --seg-done. Glyphs W1 draws it as the ring-with-a-tick glyph in the `ok` tone (--ok), which is darker than
  // the bar green and the one that holds 3:1 on a picked day (--seg-done measures 2.88 there; the glyph tone
  // test enforces it). The calendar's done check is therefore --ok by design, not a stray.
});

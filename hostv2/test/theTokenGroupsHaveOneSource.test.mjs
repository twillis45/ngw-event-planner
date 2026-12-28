// ─── RADIUS, TYPE, SPACE AND SIZE TOKENS HAVE ONE SOURCE (owner 12/12/2026: "always systematic, one source, tokenize") ──
// neuTokens.json holds them; theme.js sets --neu-r-*, --neu-t-*, --neu-sp-* and --neu-sz-* from it in one loop. A stylesheet
// that defines one by hand puts a second value on the same name, and the hand-set one wins on every element under [data-neu]
// (neu-states.css held --neu-r-key 18, --neu-r-card 24, --neu-r-row 16 against the file's 16, 26 and 14). USING a token is
// fine everywhere; DEFINING one is theme.js's alone.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const SRC = path.join(__dirname, '..', 'src');
const TOK = JSON.parse(fs.readFileSync(path.join(SRC, 'neuTokens.json'), 'utf8'));

describe('radius, type, space and size tokens', () => {
  it('no stylesheet defines one by hand', () => {
    const hand = [];
    for (const f of fs.readdirSync(SRC).filter((n) => n.endsWith('.css'))) {
      const css = fs.readFileSync(path.join(SRC, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
      for (const m of css.matchAll(/(--neu-(?:r|ty|sp|sz)-[A-Za-z]+)\s*:/g)) hand.push(f + ' ' + m[1]);
    }
    expect(hand).toEqual([]);
  });
  it('every one the stylesheets use is in the file, so theme.js sets it', () => {
    const group = { r: 'radius', ty: 'type', sp: 'space', sz: 'size' };
    const missing = [];
    for (const f of fs.readdirSync(SRC).filter((n) => n.endsWith('.css'))) {
      const css = fs.readFileSync(path.join(SRC, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
      for (const [, g, k] of css.matchAll(/var\(--neu-(r|ty|sp|sz)-([A-Za-z]+)/g)) if (!(k in (TOK[group[g]] || {}))) missing.push(f + ' --neu-' + g + '-' + k);
    }
    expect([...new Set(missing)]).toEqual([]);
  });
});

// ─── THE UPRIGHT PANE SHELL'S STACKING AND ROOM ARE TOKENS (rule 4; batch review 12/28/2026) ──
// neuLiteralRatchet reads neu-*.css only, so a bare layer or length in styles.css's pane rules went unseen.
describe('the pane shell takes its layers and its way-back room from neuTokens.json', () => {
  const css = fs.readFileSync(path.join(SRC, 'styles.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter(([, sel]) => sel.includes('[data-shell="pane"]'));
  const BEFORE = ['20'];   // the pane bar's own base layer, older than this rule: the list only shrinks
  it('no bare z-index and no length of its own', () => {
    expect(rules.length, 'the premise: the pane rules are read').toBeGreaterThan(5);
    const z = rules.flatMap(([, , body]) => [...body.matchAll(/z-index\s*:\s*([^;]+)/g)].map((m) => m[1].trim()));
    expect(z.filter((v) => !/^var\(--neu-z-[A-Za-z]+\)$/.test(v))).toEqual(BEFORE);
    expect(rules.flatMap(([, , body]) => body.match(/--[\w-]+\s*:\s*[\d.]+(px|rem|em)/g) || [])).toEqual([]);
    for (const v of z) { const k = /--neu-z-([A-Za-z]+)/.exec(v)?.[1]; if (k) expect(typeof TOK.layer[k], v + ' is in neuTokens.layer').toBe('number'); }
  });
  it('the drawer stands over its scrim, and the scrim over the bar', () => {
    expect(TOK.layer.paneDrawer).toBeGreaterThan(TOK.layer.paneScrim);
    expect(TOK.layer.paneScrim).toBeGreaterThan(TOK.layer.paneBar);
  });
});

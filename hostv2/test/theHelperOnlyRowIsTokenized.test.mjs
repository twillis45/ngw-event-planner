// THE HELPER-ONLY ROW HAS NO BARE LITERAL (owner 12/20/2026: "tokenize, be systematic"). Its rules in neu-guests.css, its component and its
// whatsNew entry take every size, gap, ring width and color from neuTokens.json (--neu-sz-*, --neu-sp-*, --neu-c-*); a bare px/rem/em/ms or hex fails here.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
const read = (f) => fs.readFileSync(new URL(f, import.meta.url), 'utf8');
const LITERAL = /(?<![\w-])#[0-9a-fA-F]{3,8}\b|(?<![\w.-])\d*\.?\d+(px|rem|em|ms)\b/g;
const bare = (text) => [...text.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(LITERAL)].map((m) => m[0]);
export const helperOnlyRules = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '').split('}').filter((r) => /\.(neu-g-ho|ho-tok|row\.guest\.ho)\b/.test(r.split('{')[0]));
describe('helper-only row', () => {
  it('has rules to check', () => { expect(helperOnlyRules(read('../src/neu-guests.css')).length).toBeGreaterThanOrEqual(4); });
  it('its CSS rules carry no bare px/rem/em/ms or hex', () => {
    expect(helperOnlyRules(read('../src/neu-guests.css')).flatMap(bare)).toEqual([]);
  });
  it('the dashed ring reads the same size and gap tokens as the guest avatar', () => {
    const neu = read('../src/neu.css'); const g = read('../src/neu-guests.css');
    const tok = neu.split('\n').find((l) => /\.row\.guest \.tok\{/.test(l));
    expect(tok).toMatch(/width:var\(--neu-sz-rowToken\); height:var\(--neu-sz-rowToken\); margin-right:var\(--neu-sp-gap\)/);
    expect(g).toMatch(/\.ho-tok\{[^}]*width:var\(--neu-sz-rowToken\); height:var\(--neu-sz-rowToken\); margin-right:var\(--neu-sp-gap\)[^}]*dashed/);
  });
  it('the component and the whatsNew entry carry no inline style or literal', () => {
    const jsx = read('../src/HelperOnlyRows.jsx').split('\n').filter((l) => !/^\s*\/\//.test(l)).join('\n');
    expect(jsx).not.toMatch(/style=\{/);
    expect(bare(jsx.replace(/\bsize=\{\d+\}/g, ''))).toEqual([]);
    const top = JSON.parse(read('../src/whatsNew.json')).find((e) => /aren.t guests/.test(e.headline));
    expect(bare(JSON.stringify(top))).toEqual([]);
  });
});

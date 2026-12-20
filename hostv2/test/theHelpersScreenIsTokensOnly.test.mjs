// ─── THE HELPERS SCREEN IS TOKENS ONLY, AND ONE STYLESHEET (owner 12/19/2026: "tokenize and be systematic") ───
// The Helpers screen draws with the classes every two-plate screen already uses (neu-bx-plate / -row / -chosen / -face, neu-af-cta / -key / -label / -fine,
// neu-light, the helping mark) and owns no stylesheet of its own. What it adds to CSS sits between `helpers:begin` and `helpers:end` in neu-vp-bxb.css,
// and none of it may carry a bare size, time, colour or z-index: every value is var(--neu-*). The JSX carries no inline style and no literal colour or px.
// This is a measurement, not a review: it fails the build when a literal appears. Red-proofed by test/ (the "a literal is caught" case runs the same scan on a bad line).
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const src = (f) => fs.readFileSync(path.join(__dirname, '..', 'src', f), 'utf8');
const LITERAL = /(?<![\w-])-?\d*\.?\d+(px|rem|em|ms|vh|vw)\b|#[0-9a-fA-F]{3,8}\b|\brgba?\(|\bhsla?\(|z-index\s*:|(?<![\w.-])\d+(\.\d+)?s\b/;
// a number is allowed only inside var(...), and in grid track counts like repeat(2, ...)
const bare = (css) => css.split('\n').map((l) => l.replace(/var\([^)]*\)/g, 'VAR').replace(/repeat\(\d+,/g, 'repeat(N,')).filter((l) => LITERAL.test(l));
const block = (css) => { const a = css.indexOf('/* helpers:begin */'); const b = css.indexOf('/* helpers:end */'); return a < 0 || b < a ? null : css.slice(a, b); };

describe('the Helpers screen is tokens only', () => {
  const css = src('neu-vp-bxb.css');
  it('its CSS block exists and holds no bare literal', () => {
    const b = block(css);
    expect(b, 'the helpers:begin / helpers:end markers').not.toBeNull();
    expect(bare(b)).toEqual([]);
  });
  it('the scan catches a literal (red-proof: the same scan on a faulted line)', () => {
    for (const bad of ['a{ width:44px; }', 'a{ color:#fff; }', 'a{ transition:all 120ms; }', 'a{ z-index:3; }', 'a{ border:1.5px dashed red; }']) expect(bare(bad), bad).toHaveLength(1);
    expect(bare('a{ border:var(--neu-sz-ringDash) dashed var(--neu-c-ink2); }')).toEqual([]);
  });
  it('there is no stylesheet of its own, and the shell takes no import of one', () => {
    expect(fs.existsSync(path.join(__dirname, '..', 'src', 'neu-helpers.css'))).toBe(false);
    expect(src('neu.css')).not.toMatch(/neu-helpers/);
    expect(src('HelpersPartPage.jsx')).not.toMatch(/\.css['"]/);
  });
  it('the JSX has no inline style, no literal colour, no px, and draws with the shared classes', () => {
    const j = src('HelpersPartPage.jsx');
    expect(j).not.toMatch(/style=\{/);
    expect(j).not.toMatch(/#[0-9a-fA-F]{3,8}\b|\b\d+px\b|rgba?\(/);
    for (const c of ['neu-bx-plate', 'neu-bx-row', 'neu-bx-chosen', 'neu-bx-face', 'neu-af-key', 'neu-af-label', 'neu-af-fine']) expect(j, c).toContain(c);
    expect(j).toContain('HelpingMark');
    expect(j).toContain('BxLit');
  });
  it('the one new size is a token: size.ringDash, read by theme.js with the others', () => {
    const t = JSON.parse(src('neuTokens.json'));
    expect(t.size.ringDash).toBeGreaterThan(0);
    expect(block(css)).toContain('var(--neu-sz-ringDash)');
  });
  it('the rail stage takes the Helpers pair into the one middle-plate width, not a width of its own', () => {
    const top = src('neu-panel-top.css');
    expect(top).toMatch(/\.gk-part \.neu-hp \.neu-bx\{ grid-template-columns:minmax\(0, var\(--neu-mid-plate-max\)\)/);
    expect(top).toMatch(/\.gk-part \.neu-hp \.neu-bx > \.neu-bxp:first-child/);
  });
});

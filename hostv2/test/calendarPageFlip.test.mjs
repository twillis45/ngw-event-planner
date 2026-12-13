// ─── THE CALENDAR PAGE FLIP (canvas FL2 pageFlip 320 / dateMoved; owner's list 12/9/2026, item 5) ──
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const RAIL = fs.readFileSync(path.join(__dirname, '..', 'src', 'NeuCalendarRail.jsx'), 'utf8');
const CSS = fs.readFileSync(path.join(__dirname, '..', 'src', 'neu.css'), 'utf8');
const block = CSS.slice(CSS.indexOf('THE PAGE FLIP'), CSS.indexOf('[data-neu] .neu-rail-zoom{')).replace(/^[^]*?\*\/\n/, '');

describe('the calendar rail turns like a page between Days and Months', () => {
  it('the key and the pinch both go through one switch that toggles the flip class', () => {
    expect(RAIL).toContain("const go = (v) => { setMonths(v); setFlips((n) => n + 1); };");
    expect(RAIL).toContain('onClick={() => go(!months)}');
    expect(RAIL).toContain('go(true); pinch');
    expect(RAIL).toContain('go(false); pinch');
    expect((RAIL.match(/className=\{wrapCls\}/g) || []).length).toBe(2);
  });
  it('is a 320ms rotateX around the top edge, transform only (no height change), scoped, no gradients, plain swap on reduced motion', () => {
    expect(block).toContain('rotateX(-70deg)');
    expect(block).toContain('transform-origin:50% 0');
    expect(block).toContain('320ms');
    expect(block).not.toMatch(/height|padding|margin|gradient\(|#[0-9a-fA-F]{3,8}\b|rgb/);
    expect(block).toContain('prefers-reduced-motion:reduce');
    expect(block).toMatch(/is-flip-b\{ animation:none; \}/);
    for (const line of block.split('\n').filter((l) => /^[[.]|^\[/.test(l))) for (const part of line.split('{')[0].split(',')) expect(part.trim().startsWith('[data-neu]')).toBe(true);
  });
});

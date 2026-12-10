// ─── THE BUDGET QUESTION AND THE BUDGET DIAL (?neu=1, canvases MN1 and "Set your budget") ───
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const read = (f) => fs.readFileSync(path.join(__dirname, '..', 'src', f), 'utf8');
const JSX = read('NeuBudgetDial.jsx');
const SHELL = read('HostShellV2.jsx');
const CSS = read('neu-money.css');
const block = CSS.slice(CSS.indexOf('.neu-bd{'));

describe('changing a budget is a dial', () => {
  it('is a slider with min, max, now and the dollar amount as its text', () => {
    for (const t of ['role="slider"', 'aria-valuemin={0}', 'aria-valuemax={max}', 'aria-valuenow=', 'aria-valuetext={fmt(amount)}'])
      expect(JSX).toContain(t);
  });
  it('turns by pointer and by arrow keys, in $50 steps under $2,000 and $100 above', () => {
    expect(JSX).toContain('onPointerDown={onDown}');
    expect(JSX).toContain('n < 2000 ? 50 : 100');
    expect(JSX).toContain("'ArrowRight'");
    expect(JSX).toContain("'ArrowLeft'");
  });
  it('what it should cost is the money page\'s expected total, typical only when that is 0', () => {
    expect(SHELL).toContain('const e = moneyFigures(money).expected; return e > 0 ? e : typical;');
    expect(JSX).toContain('Set your budget');
  });
  it('runs from 0 to about twice what it should cost, or twice the current budget if larger', () => {
    expect(JSX).toContain('2 * Math.max(Number(typical) || 0, Number(current) || 0)');
  });
  it('reads Under / On target / Over from the amount, within 10% being on target, and hides them without a typical', () => {
    expect(JSX).toContain('typical * 0.9');
    expect(JSX).toContain('typical * 1.1');
    expect(JSX).toMatch(/\{t > 0 && \(\s*<div className="neu-bd-seg"/);
    expect(JSX).toContain('What it should cost');
    expect(JSX).toContain("' left'");
    expect(JSX).toContain("' short'");
  });
  it('saves through the editor\'s own setB, and only under the flag', () => {
    expect(JSX).toContain('onSave(amount)');
    expect(SHELL).toContain('{neuMode && <NeuBudgetDial');
    expect(SHELL).toContain('onSave={setB}');
    expect(SHELL).toContain("{!neuMode && opts.length > 0 && (");
  });
  it('is carved and raised from tokens, the arc is the now light, no colour literals, no gradients', () => {
    expect(block).toContain('stroke:var(--neu-now)');
    expect(block).toContain('box-shadow:var(--neu-carve)');
    expect(block).toContain('box-shadow:var(--neu-raise)');
    expect(block).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(|gradient\(/);
    expect(JSX).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(/);
  });
});

describe('the first-time question is four raised keys (MN1)', () => {
  it('keeps the existing options and adds a line only when the "covers your plan" choice exists', () => {
    expect(SHELL).toContain("choices.some((c) => c.key === 'covers') && Number(_bc.expected) > 0");
    expect(SHELL).toContain('Your plan’s lines come to about');
  });
  it('raises each key, lifts the recommended one with the blue lip, and lights Plan with', () => {
    expect(CSS).toContain('.optlist[aria-label="Budget"] .optrow{');
    expect(CSS).toContain('box-shadow:var(--neu-lift), var(--neu-lip-now)');
    expect(CSS).toContain('border-radius:var(--neu-r-key)');
    expect(CSS).toContain('border-radius:var(--neu-r-card)');
    expect(SHELL).toContain("className={neuMode ? 'cta big' : 'cta'} data-budget-plan");
  });
  it('every selector is scoped to the flag', () => {
    const sel = block.replace(/\/\*[\s\S]*?\*\//g, '').split('}').map((r) => r.split('{')[0].trim()).filter(Boolean);
    for (const s of sel.join(',').split(',').map((x) => x.trim()).filter(Boolean)) expect(s).toMatch(/^(\[data-neu\]|\.neu-)/);
  });
});

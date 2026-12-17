// The Budget figure on the Money card opens the budget editor (NYE-25 #77, #103).
// The only way to change the budget was a fold at the bottom of the sheet, or re-picking it on the
// Next step screen; the "Budget" cell on the card itself read like a button and did nothing.
// Renders the real card to static markup; no browser.
import { describe, it, expect } from 'vitest';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { moneyFigures } from '@app/lib/moneyFigures';
import NeuMoneyHead from '../src/NeuMoneyHead.jsx';

const mf = moneyFigures({ planned: 1200, expected: 1121, committed: 300, spent: 100 });
const render = (props) => renderToStaticMarkup(h(NeuMoneyHead, { mf, lean: 'ok', say: null, estimated: false, ...props }));

describe('the Budget cell on the Money card', () => {
  it('is a button that opens the budget when the card is given a way to', () => {
    const html = render({ onBudget: () => {} });
    expect(html).toMatch(/<button[^>]*data-mh-budget[^>]*>/);
    expect(html).toContain('Change the budget');
  });
  it('stays a plain figure when nothing can be changed from here', () => {
    expect(render({})).not.toContain('data-mh-budget');
  });
  it('keeps the expected and left cells as figures either way', () => {
    const html = render({ onBudget: () => {} });
    expect(html).not.toMatch(/<button[^>]*>\s*<small>Expected/);
  });
});

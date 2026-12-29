// An empty pane says so once (PLAN-finish item 29, "Remove repeats: ... 'None open'"; owner 12/28/2026): the heading figure
// "None open" sat over the words that already say nothing is flagged. A count is still shown when there is one.
import { describe, it, expect } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { NeuBxRisks, NeuBxVenue } from '../src/NeuBxB.jsx';

const a = new Proxy({}, { get: () => () => {} });
const RISK = { key: 'r1', focusKey: 'r1', id: 'r1', sev: 'high', title: 'Rain at the place', tierLabel: 'Worth planning now', mitigation: 'Tent', place: true };
const html = (C, props) => renderToStaticMarkup(React.createElement(C, props));

describe('no "None open" heading', () => {
  it('the risks pane with nothing flagged', () => {
    const out = html(NeuBxRisks, { rows: [], a });
    expect(out).not.toContain('None open');
    expect(out).not.toMatch(/role="heading"[^>]*><\/p>/);
    expect(out).toContain('All quiet');
  });
  it('the venue pane with nothing flagged', () => {
    const out = html(NeuBxVenue, { page: null, rows: [], a });
    expect(out).not.toContain('None open');
    expect(out).not.toMatch(/role="heading"[^>]*><\/p>/);
    expect(out).toContain('Nothing about the place is flagged');
  });
  it('a count is still said', () => {
    expect(html(NeuBxRisks, { rows: [RISK], a })).toContain('1 open');
  });
});

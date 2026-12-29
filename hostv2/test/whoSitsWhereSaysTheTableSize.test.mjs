// THE TABLE SIZE LINE, BACK ON WHO SITS WHERE (12/28/2026). The Space sheet's "N guests · tables of 8 · N tables" /
// "about N a table" line went with that sheet; the words and the rule are the old ones, on the page that owns the count, and the
// line says whose the count is ("your number" / "our estimate"), as Gear's row does.
import { describe, test, expect } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import SeatingPartPage from '../src/SeatingPartPage.jsx';
import { NeuBxSeats } from '../src/NeuBxB.jsx';
import { buildSeatingPlan } from '@app/lib/seatingPlan';

const EV = { id: 'e1', type: 'Cookout', name: 'Cookout', date: '2027-06-12', guestMode: 'count', guestEstimate: 15, guestCount: 15, guestCountSource: 'host', guests: [] };
const line = (event) => {
  const html = renderToStaticMarkup(createElement(SeatingPartPage, {
    event, engine: {}, save: null, common: { nav: () => null, status: null },
    a: { guestCount: 15, seatingPlan: buildSeatingPlan(event), hasTables: true },
  }));
  const m = /data-seat-result[^>]*>([^<]*)</.exec(html);
  return m ? m[1] : null;
};

describe('Who sits where says the table size beside the count', () => {
  test('no count of her own, no run of show’s: tables of 8, or about N a table', () => {
    expect(line({ ...EV, type: 'Other' })).toBe('15 guests · tables of 8 · 2 tables · our estimate');
  });
  test('her own count: about N a table', () => {
    expect(line({ ...EV, tables: 3 })).toBe('15 guests · about 5 a table · 3 tables · your number');
  });
  test('one table reads in the singular', () => {
    expect(line({ ...EV, tables: 1 })).toBe('15 guests · about 15 a table · 1 table · your number');
  });
  test('a buffet has no table line', () => {
    expect(line({ ...EV, type: 'Dinner Party', foodChoices: { format: 'Buffet' } })).toBe(null);
  });
});

// The two-pane page (1100 and wider) with nobody named yet drew no size line at all (browser check 12/29/2026).
describe('Who sits where on a wide screen, before anyone is named', () => {
  test('the size line is there with the empty words', () => {
    const event = { ...EV, type: 'Other' };
    const html = renderToStaticMarkup(createElement(NeuBxSeats, {
      event, sp: buildSeatingPlan(event), s: { confirmed: 0, seated: 0, unseated: 0 }, n: 2, a: {}, countWhy: '',
      result: '15 guests · tables of 8 · 2 tables · our estimate', basis: 'default', save: () => {},
      empty: { label: 'Seats', figure: 'No one to seat yet', sub: 'Add names.' },
    }));
    expect(html).toContain('No one to seat yet');
    expect((/data-seat-result[^>]*>([^<]*)</.exec(html) || [])[1]).toBe('15 guests · tables of 8 · 2 tables · our estimate');
  });
});

// Opus review, 12/28/2026: with nobody confirmed the two-pane page drew no table count and no −/+, so the host could not set
// the number of tables until a guest had answered. The count is the host's to set before anyone is named.
describe('Who sits where on a wide screen: the table count does not wait for a guest', () => {
  test('nobody confirmed: the count and both keys are there, and the empty words stay', () => {
    const event = { ...EV, type: 'Other' };
    const html = renderToStaticMarkup(createElement(NeuBxSeats, {
      event, sp: buildSeatingPlan(event), s: { confirmed: 0, seated: 0, unseated: 0 }, n: 2, a: {}, countWhy: '',
      result: '15 guests · tables of 8 · 2 tables · our estimate', basis: 'default', save: () => {},
      empty: { label: 'Seats', figure: 'No one to seat yet', sub: 'Add names.' },
    }));
    expect((/data-table-count[^>]*>([^<]*)</.exec(html) || [])[1]).toBe('2');
    expect(html).toContain('aria-label="One table fewer"');
    expect(html).toContain('aria-label="One table more"');
    expect(html).toContain('Add names.');
    expect(html.match(/data-seat-result/g)).toHaveLength(1);
  });
});

// SETTLED IS GREEN, AND AN ESTIMATE DOES NOT READ AS FACT (owner 11/24/2026; Gear review 12/28/2026).
// Gear's row values carry settled / open, and the table count says whose number it is.
import { describe, test, expect } from 'vitest';
import fs from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import SpacePartPage from '../src/SpacePartPage.jsx';
import { playbookCapacity } from '@app/lib/playbooks';
import { bringRows } from '@app/lib/bringRows';

const EV = { id: 'e1', type: 'Cookout', name: 'Cookout', date: '2027-06-12', guestCount: 60, guestCountSource: 'host' };
const render = (event, tableCount = 8) => {
  const capacity = playbookCapacity(event);
  return renderToStaticMarkup(createElement(SpacePartPage, {
    event, capacity, engine: {}, save: () => {}, common: { nav: () => null, status: null },
    a: { guestCount: 60, hasTables: true, seatingPlan: { tableCount }, seatingPage: () => {}, serviceStyle: null },
  }));
};
const vals = (html, group) => {
  const at = html.indexOf('data-gear-list="' + group + '"');
  if (at < 0) return [];
  const end = html.indexOf('</div>', at);   // a group holds rows only
  return [...html.slice(at, end).matchAll(/<span class="val"( data-status="(\w+)")?>([^<]*)</g)].map((m) => ({ status: m[2] || null, text: m[3] }));
};

describe('Gear rows', () => {
  const key = bringRows(EV, playbookCapacity(EV))[0].key;
  const html = render({ ...EV, capacityHave: { [key]: 999 }, capacityOwned: { [key]: true }, capacityQty: { [key]: 0 } });
  test('every covered row says Covered or Confirmed, and reads as settled', () => {
    const covered = vals(html, 'covered');
    expect(covered.length).toBeGreaterThan(0);
    for (const v of covered) expect(v).toEqual({ status: 'settled', text: expect.stringMatching(/^(Covered|Confirmed)$/) });
  });
  test('a row still to get reads as open', () => {
    const toget = vals(html, 'toget');
    expect(toget.length).toBeGreaterThan(0);
    for (const v of toget) expect(v.status).toBe('open');
  });
  test('a loan that is back reads as settled, one still out as open', () => {
    const out = render({ ...EV, borrowed: [{ id: 'b1', what: 'Coffee urn', from: 'Dee', returned: true }, { id: 'b2', what: 'Chairs', from: 'Ben' }] });
    expect(vals(out, 'borrowed')).toEqual([{ status: 'open', text: 'Not back' }, { status: 'settled', text: 'Back' }]);
  });
  test('the settled value is painted --ok', () => {
    const css = fs.readFileSync(new URL('../src/helpers.css', import.meta.url), 'utf8');
    expect(css).toMatch(/\.val\[data-status="settled"\]\s*\{\s*color:\s*var\(--ok\)/);
  });
});

describe('Gear’s Tables and seats row', () => {
  test('a count we worked out says our estimate', () => {
    expect(render(EV)).toContain('8 tables · our estimate');
  });
  test('a count the host kept says your number', () => {
    expect(render({ ...EV, tables: 8 })).toContain('8 tables · your number');
  });
});

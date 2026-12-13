// The flights card offers a paste-a-link box (owner 12/13/2026). Server-render check: it is there, labeled, and says
// which sites it reads. The reading itself is pinned in src/lib/__tests__/flightLink.test.js.
import { test, expect } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { createElement } from 'react';
import TripFlights from '../src/TripFlights.jsx';

test('the flights card has a labeled paste box and a Read this link key', () => {
  const html = renderToStaticMarkup(createElement(TripFlights, { event: { type: 'Group Trip', date: '2026-12-20' }, patch: () => {} }));
  expect(html).toContain('data-flight-paste');
  expect(html).toContain('aria-label="Paste a flight link"');
  expect(html).toContain('Read this link');
  expect(html).toMatch(/Google Flights, Kayak or Skyscanner/);
});

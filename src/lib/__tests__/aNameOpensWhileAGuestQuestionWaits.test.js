// ─── A NAME OPENS WHILE A GUEST QUESTION WAITS (M5, 12/30/2026) ─────────────
// On a wide screen the Guests pane drew no guest while a setup question was up,
// so tapping a name did nothing. The question still leads: nobody is opened for
// her until she taps. Made-up plan; nothing is sent.
import React from 'react';
import { render, fireEvent, cleanup } from '@testing-library/react';
import GuestsPage from '../../guestsKit/GuestsPage.jsx';

const ev = {
  id: 'name-q', name: 'Sunday Brunch', type: 'Brunch', date: '2099-12-31', guestMode: 'list', guestEstimate: 8, guestCountSource: 'host',
  plusOnePolicy: 'no_plus_ones', kidsPolicy: 'adults_only', vendors: [], budget: [], timeline: [],
  guests: [{ id: 'g1', name: 'Ada Pine', rsvp: 'Yes', email: 'ada@example.com' }, { id: 'g2', name: 'Bo Reed', rsvp: '', email: 'bo@example.com' }],
};

afterEach(cleanup);

// split: the pane beside the list. compact: the page pushed over it.
test.each(['split', 'compact'])('%s: tapping a name opens that guest while the reply-by question waits', (layout) => {
  const { container } = render(<GuestsPage ev={ev} save={() => true} layout={layout} />);
  expect(container.querySelector('[data-question]')).not.toBeNull();          // the premise
  expect(container.querySelector('[data-detail] [data-sib-heading]')).toBeNull();
  const open = container.querySelector('[data-guest="g2"]') || (fireEvent.click(container.querySelector('[data-group="pending"]')), container.querySelector('[data-guest="g2"]'));
  fireEvent.click(open);
  expect(container.querySelector('[data-detail] [data-sib-heading]')?.textContent).toBe('Bo Reed');
});

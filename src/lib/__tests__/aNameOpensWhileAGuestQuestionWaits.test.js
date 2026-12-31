// ─── A NAME OPENS WHILE A GUEST QUESTION WAITS (M5, 12/30/2026) ─────────────
// On a wide screen the Guests pane drew no guest while a setup question was up,
// so tapping a name did nothing. The question still leads: nobody is opened for
// her until she taps. Made-up plan; nothing is sent.
import React from 'react';
import { createRoot } from 'react-dom/client';
import { act } from 'react-dom/test-utils';
import GuestsPage from '../../guestsKit/GuestsPage.jsx';

// The page's hostv2 parts resolve their own copy of React; one copy renders.
jest.mock('../../../hostv2/node_modules/react', () => jest.requireActual('react'));

const ev = {
  id: 'name-q', name: 'Sunday Brunch', type: 'Brunch', date: '2099-12-31', guestMode: 'list', guestEstimate: 8, guestCountSource: 'host',
  plusOnePolicy: 'no_plus_ones', kidsPolicy: 'adults_only', vendors: [], budget: [], timeline: [],
  guests: [{ id: 'g1', name: 'Ada Pine', rsvp: 'Yes', email: 'ada@example.com' }, { id: 'g2', name: 'Bo Reed', rsvp: '', email: 'bo@example.com' }],
};

let root;
let box;
beforeAll(() => { global.IS_REACT_ACT_ENVIRONMENT = true; });
afterEach(() => { act(() => root.unmount()); box.remove(); });
const click = (el) => act(() => { el.dispatchEvent(new MouseEvent('click', { bubbles: true })); });

// split: the pane beside the list. compact: the page pushed over it.
test.each(['split', 'compact'])('%s: tapping a name opens that guest while the reply-by question waits', (layout) => {
  box = document.body.appendChild(document.createElement('div'));
  root = createRoot(box);
  act(() => { root.render(<GuestsPage ev={ev} save={() => true} layout={layout} />); });
  expect(box.querySelector('[data-question]')).not.toBeNull();                  // the premise
  expect(box.querySelector('[data-detail] [data-sib-heading]')).toBeNull();     // the question leads; nobody is opened for her
  if (!box.querySelector('[data-guest="g2"]')) click(box.querySelector('[data-group="pending"]'));
  click(box.querySelector('[data-guest="g2"]'));
  expect(box.querySelector('[data-detail] [data-sib-heading]')?.textContent).toBe('Bo Reed');
});

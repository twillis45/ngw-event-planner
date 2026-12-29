// @vitest-environment jsdom
// Engine review of batch 2 (12/29/2026): an unnamed +1 had no token and no meal row, and a yes with nobody coming read
// "Coming · name not given". Both guest looks and the room read plusOneCount.
import { describe, it, expect } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { GuestDetail } from '../../src/guestsKit/GuestsPage.jsx';
import { GuestRoom } from '../src/NeuGuests.jsx';

const coming = { id: 'g1', name: 'Ana', rsvp: 'Yes', plusOne: '', plusOneMeal: 'Standard' };
const alone = { id: 'g2', name: 'Bo', rsvp: 'Yes', plusOne: '', plusOneMeal: '—' };
const draw = (g, neu) => {
  const el = document.createElement('div');
  el.innerHTML = renderToStaticMarkup(createElement(GuestDetail, { ev: { id: 'e', plusOnePolicy: 'plus_one_ok', guests: [g] }, g, i: 0, save: () => true, neu }));
  return el;
};

describe('a +1 with no name', () => {
  it('the depth look says they are coming, and only then', () => {
    expect(draw(coming, true).querySelector('[data-neu-row="plus"]').textContent).toContain('Coming · name not given');
    expect(draw(alone, true).querySelector('[data-neu-row="plus"]').textContent).toContain('None yet');
  });
  it('the other look offers their meal', () => {
    expect(draw(coming, false).innerHTML).toContain('their +1');
    expect(draw(alone, false).innerHTML).not.toContain('their +1');
  });
  it('the room draws their token', () => {
    const html = renderToStaticMarkup(createElement(GuestRoom, { guests: [coming, alone], planned: 4, showReplies: true, openGuest: () => {} }));
    expect((html.match(/is-plus/g) || []).length).toBe(1);
  });
});

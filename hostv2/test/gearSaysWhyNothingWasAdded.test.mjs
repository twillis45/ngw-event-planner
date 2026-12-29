// @vitest-environment jsdom
// A KEY THAT ADDS NOTHING SAYS WHY (helpers review finding 5, 12/28/2026). The old Space sheet answered an empty "Add it" and a
// game already on the list with a line; Gear had both doing nothing. This mounts the real Gear page and taps them.
import { describe, it, expect, afterEach } from 'vitest';
import { createElement, act } from 'react';
import { createRoot } from 'react-dom/client';
import SpacePartPage from '../src/SpacePartPage.jsx';
import { whoFrom } from '../src/WhoPicker.jsx';
import { playbookCapacity } from '@app/lib/playbooks';
import { isGameLibrary } from '@app/lib/gameLineup';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
window.matchMedia = window.matchMedia || (() => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} }));

let host; let root;
const WHO = whoFrom({ guests: [] }, [], []);   // nobody to pick: the who field is a plain name box
const mount = (event, a = {}) => {
  const saved = [];
  host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host);
  act(() => root.render(createElement(SpacePartPage, {
    event, capacity: playbookCapacity(event), engine: {}, save: (ed) => saved.push(ed), common: { nav: () => null, status: null },
    a: { guestCount: 8, who: WHO, ...a },
  })));
  return saved;
};
const click = (el) => act(() => { el.dispatchEvent(new MouseEvent('click', { bubbles: true })); });
afterEach(() => { act(() => root.unmount()); document.body.innerHTML = ''; });

const EV = { id: 'e1', type: 'Game Night', name: 'Game night', date: '2027-06-12', guestCount: 8, guestCountSource: 'host' };

describe('Gear says why nothing was added', () => {
  // THE LINE IS IN THE SHEET, BESIDE THE FIELD (browser check 12/29/2026): as a toast it sat on the page behind the dimmed cover.
  it('"Add it" with nothing typed says to add it first, in the sheet, and writes nothing', () => {
    const saved = mount(EV);
    click(document.querySelector('[data-borrowed-add]'));
    click(document.querySelector('[data-borrowed-add-save]'));
    const why = document.querySelector('[data-borrowed-form] [data-add-why]');
    expect(why && why.textContent).toBe('What was borrowed? Add it first.');
    expect(why.getAttribute('role')).toBe('alert');
    expect(saved, 'no toast behind the cover, and nothing written').toEqual([]);
    expect(document.querySelector('[data-borrowed-form]'), 'the form stays open').not.toBeNull();
  });
  it('a game already on the list says so beside the field, and writes nothing', () => {
    const key = playbookCapacity(EV).items.find(isGameLibrary).key;
    const saved = mount({ ...EV, gameLineup: [{ id: 'gm1', name: 'Codenames' }] }, { gearFocus: 'item:' + key });
    const box = document.querySelector('input[aria-label="Add a game you have"]');
    expect(box, 'the game library is open').not.toBeNull();
    box.value = 'codenames';
    act(() => { box.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); });
    const why = document.querySelector('[data-gear-item] [data-add-why]') || document.querySelector('[data-add-why]');
    expect(why && why.textContent).toBe('That one’s already on your games.');
    expect(why.previousElementSibling, 'right after the field').toBe(box);
    expect(saved).toEqual([]);
  });
});

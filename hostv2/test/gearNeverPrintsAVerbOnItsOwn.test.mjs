// "Have the · Need 2" (browser check 12/29/2026, a Family Reunion row). capacityVerbFor's "Have the" is written to stand before a
// name; Gear prints the verb on its own, so it prints only words that stand alone. Every playbook's gear, owned and not.
import { describe, test, expect } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import SpacePartPage from '../src/SpacePartPage.jsx';
import { whoFrom } from '../src/WhoPicker.jsx';
import { ALL_PLAYBOOKS, playbookCapacity } from '@app/lib/playbooks';

const STANDS_ALONE = ['Rent', 'Delivered', 'Get'];   // the approved picture's words
const render = (event, capacity, a = {}) => renderToStaticMarkup(createElement(SpacePartPage, {
  event, capacity, engine: {}, save: () => {}, common: { nav: () => null, status: null }, a: { guestCount: 30, who: whoFrom({ guests: [] }, [], []), ...a },
}));
const textOf = (html) => [...html.matchAll(/>([^<]+)</g)].map((m) => m[1]);

describe('Gear prints no verb fragment', () => {
  test('rows and item details, every playbook, with the host owning everything', () => {
    const bad = new Set(); let ownedRows = 0;
    for (const p of ALL_PLAYBOOKS) {
      const type = p.type || p.eventType;
      const base = { id: 'e1', type, name: type, date: '2027-06-12', guestEstimate: 30, guestCount: 30, guestMode: 'count' };
      const first = playbookCapacity(base);
      if (!first || !first.items.length) continue;
      const event = { ...base, capacityOwned: Object.fromEntries(first.items.map((i) => [i.key, true])) };
      const capacity = playbookCapacity(event);
      const owned = capacity.items.filter((i) => !i.skipped && i.verb === 'Have the');
      ownedRows += owned.length;
      const pages = [render(event, capacity), ...owned.slice(0, 1).map((i) => render(event, capacity, { gearFocus: 'item:' + i.key }))];
      for (const html of pages) for (const t of textOf(html)) {
        const m = /^(.+?) · (?:Need \d|no price|about )/.exec(t);
        if (m && !STANDS_ALONE.includes(m[1])) bad.add(type + ': ' + t);
      }
    }
    expect(ownedRows, 'the owned verb is really exercised').toBeGreaterThan(0);
    expect([...bad].slice(0, 6)).toEqual([]);
  });
});

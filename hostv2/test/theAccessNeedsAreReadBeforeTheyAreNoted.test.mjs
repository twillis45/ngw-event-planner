// @vitest-environment jsdom
// Engine review of batch 2 (12/29/2026): with the allergies already noted, one tap on "Access needs" marked the reply
// seen and the key was gone before the words were drawn. The first tap only opens them; "Noted" records.
import { describe, it, expect, afterEach } from 'vitest';
import { createElement, act, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { AllergyKey } from '../src/DietaryAnswer.jsx';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
let host; let root;
afterEach(() => { act(() => root.unmount()); host.remove(); });

describe('the access needs key', () => {
  it('shows the words before anything is written, and writes on "Noted"', () => {
    const writes = [];
    const start = { id: 'a1', type: 'Birthday', date: '2027-06-12', guestCount: 10, allergiesNoted: true, guests: [{ id: 'g0', name: 'Ana', rsvp: 'Yes', needs: 'Wheelchair-accessible seating' }] };
    function Page() {
      const [ev, setEv] = useState(start);
      return createElement(AllergyKey, { event: ev, patchEvent: (p) => { writes.push(p); setEv((e) => ({ ...e, ...p })); } });
    }
    host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host);
    act(() => root.render(createElement(Page)));
    const key = host.querySelector('[data-allergies-access]');
    expect(key, 'the key is offered').toBeTruthy();
    act(() => key.click());
    expect(writes).toEqual([]);
    expect(host.querySelector('[data-access-needs]').textContent).toContain('Wheelchair-accessible seating');
    act(() => host.querySelector('[data-access-noted]').click());
    expect(writes).toHaveLength(1);
    expect(writes[0]).not.toHaveProperty('allergiesNoted');
    expect(host.textContent).toBe('');
  });
});

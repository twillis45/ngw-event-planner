// @vitest-environment jsdom
// Gear jobs read "tables", "folding chairs" on Helpers (browser check 12/29/2026); Gear and the approved picture use a capital.
import { describe, it, expect, afterEach } from 'vitest';
import { createElement, act } from 'react';
import { createRoot } from 'react-dom/client';
import HelpersPartPage from '../src/HelpersPartPage.jsx';
import { whoFrom } from '../src/WhoPicker.jsx';
import { deriveHelperResponsibilities } from '@app/lib/helperResponsibility';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
window.matchMedia = window.matchMedia || (() => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} }));

let host; let root;
afterEach(() => { act(() => root.unmount()); document.body.innerHTML = ''; });
const EV = { id: 'e1', type: 'Cookout', name: 'Cookout', date: '2027-06-12', guestMode: 'count', guestEstimate: 12, guests: [],
  capacityHelpers: { 'folding chairs': 'Sam Okafor' }, timeline: [] };
const JOBS = { food: [], gear: [{ kind: 'gear', id: 'large coolers', label: 'large coolers', count: 2 }], steps: [] };

describe('Helpers says each job with a capital', () => {
  it('in the list, on the person, and in the job drop down', () => {
    host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host);
    act(() => root.render(createElement(HelpersPartPage, {
      event: EV, engine: {}, common: { nav: () => null, status: null },
      a: { helpers: deriveHelperResponsibilities(EV).responsibilities, helperAnswers: {}, openJobs: () => JOBS, who: whoFrom({ guests: [] }, [], []), helperForm: {} },
    })));
    const row = document.querySelector('[data-hp-person]');
    expect(row.querySelector('small').textContent).toBe('Folding chairs · not a guest');
    act(() => { row.dispatchEvent(new MouseEvent('click', { bubbles: true })); });
    const jobs = [...document.querySelectorAll('[data-hp-job] .nm')].map((n) => n.firstChild.textContent).sort();
    expect(jobs).toEqual(['Folding chairs']);
    expect([...document.querySelectorAll('#hp-more-job optgroup option')].map((o) => o.textContent)).toEqual(['Large coolers · 2']);
  });
});

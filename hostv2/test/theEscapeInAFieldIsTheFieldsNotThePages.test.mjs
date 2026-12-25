// @vitest-environment jsdom
// ESCAPE IN A GROUP OR MEAL SELECT IS THE SELECT'S, NOT THE PAGE'S (review GQ2 finding G1, 12/25/2026).
// The Guests page stood down for a focused SELECT (typingIn: INPUT, SELECT, TEXTAREA) and the shell's sheet handler did not (its isField left SELECT out),
// so Escape on the Group or Meal select left the whole page. The two now ask ONE predicate, guestsKit/escapeOwner.js. This mounts the REAL Guests page in the
// wide layout with a guest open, puts a bubble listener on window that is the shell's rule (read the same predicate, leave the page unless the key was handled
// or belongs to a field), and presses Escape on the focused select. The source half pins that the shell reads the shared predicate and keeps no test of its own.
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { createElement, act } from 'react';
import { createRoot } from 'react-dom/client';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import GuestsPage from '../../src/guestsKit/GuestsPage.jsx';
import { escapeBelongsToField } from '../../src/guestsKit/escapeOwner.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const here = path.dirname(fileURLToPath(import.meta.url));
const shellSrc = fs.readFileSync(path.join(here, '..', 'src', 'HostShellV2.jsx'), 'utf8');

const ev = {
  id: 'e1', name: 'Test party', date: '2027-06-01', guestMode: 'names', guestCount: 2, guestEstimate: 2, plusOnePolicy: 'no_plus_one', kidsPolicy: 'adults_only', rsvpDeadline: '2027-05-01',
  guests: [
    { id: 'g1', name: 'Jordan Ellis', rsvp: 'Yes' },
    { id: 'g2', name: 'Dee Park', rsvp: 'Pending' },
  ],
};
let host; let root; let left;
const shellEscape = (e) => {   // the shell's sheet rule, bubble phase: a handled key or a field's own Escape leaves the page alone
  if (e.key !== 'Escape' || e.defaultPrevented) return;
  if (escapeBelongsToField(e.target) || escapeBelongsToField(document.activeElement)) return;
  left = true;
};
beforeEach(() => {
  left = false; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host);
  window.addEventListener('keydown', shellEscape, false);
});
afterEach(() => { window.removeEventListener('keydown', shellEscape, false); act(() => root.unmount()); host.remove(); });
const mount = () => act(() => root.render(createElement(GuestsPage, { ev, save: () => true, sample: false, nav: () => {}, status: null, layout: 'split' })));
const press = (el) => act(() => { el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })); });

describe('Escape on a focused field in the guest pane', () => {
  it('on the Group or Meal select, the page is not left', () => {
    mount();
    act(() => host.querySelector('[data-guest="g1"]').click());   // a guest is open: the guard is armed
    const sels = [...host.querySelectorAll('select')];
    expect(sels.map((x) => x.getAttribute('aria-label')).join('|'), 'the guest pane draws a Meal and a Group select').toMatch(/Meal for .*\|Group/);
    for (const sel of sels) {
      left = false;
      act(() => sel.focus());
      expect(document.activeElement).toBe(sel);
      press(sel);
      expect(left, 'the shell would have closed the page from ' + sel.getAttribute('aria-label')).toBe(false);
    }
  });
  it('on no field at all, the guest closes and the page is still not left (the guard marks that Escape handled)', () => {
    mount();
    act(() => host.querySelector('[data-guest="g1"]').click());   // a guest is open: the guard is armed
    const btn = host.querySelector('[data-detail] button');
    act(() => btn.focus());
    press(btn);
    expect(left, 'the shell would have closed the page').toBe(false);
  });
});

describe('one predicate, read by both', () => {
  it('a select, a text field, a text area and an editable region own their Escape; a button, checkbox and file picker do not', () => {
    const make = (tag, type) => { const n = document.createElement(tag); if (type) n.type = type; return n; };
    expect(escapeBelongsToField(make('select'))).toBe(true);
    expect(escapeBelongsToField(make('input', 'text'))).toBe(true);
    expect(escapeBelongsToField(make('textarea'))).toBe(true);
    for (const t of ['checkbox', 'radio', 'file', 'button']) expect(escapeBelongsToField(make('input', t))).toBe(false);
    expect(escapeBelongsToField(make('button'))).toBe(false);
    const closes = make('select'); closes.setAttribute('data-esc-closes', ''); expect(escapeBelongsToField(closes)).toBe(false);
  });
  it('the shell reads the shared predicate and keeps no field test of its own', () => {
    expect(shellSrc).toMatch(/import \{ escapeBelongsToField \} from '@app\/guestsKit\/escapeOwner\.js'/);
    expect(shellSrc).not.toMatch(/const NOT_TEXT\b/);
    expect(shellSrc).not.toMatch(/const isField = \(n\) => n && !n\.hasAttribute\('data-esc-closes'\)/);
    expect(shellSrc).toMatch(/escapeBelongsToField\(e\.target\) \|\| escapeBelongsToField\(document\.activeElement\)/);
  });
  it('the Guests page asks the same predicate before it marks an Escape handled', () => {
    const page = fs.readFileSync(path.join(here, '..', '..', 'src', 'guestsKit', 'GuestsPage.jsx'), 'utf8');
    expect(page).toMatch(/import \{ escapeBelongsToField \} from '\.\/escapeOwner\.js'/);
    expect(page).toMatch(/escapeBelongsToField\(document\.activeElement\) \|\| escapeBelongsToField\(e\.target\)/);
  });
});

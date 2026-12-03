// @vitest-environment jsdom
// The owner, 11/26/2026: "Make sure we are auto formatting contact info. Phone
// and email in both versions. Also add verification for those values." hostv2's
// guest editor formatted the phone but never said a number was short, and
// marked a bad email only for screen readers (aria-invalid, nothing on screen).
// ContactInput uses lib/contactFormat's rules, the same as hostv4: a phone is
// formatted when she leaves the field; after leaving it, what's wrong shows in
// one line; an email is saved trimmed. The guest editor's Phone and Email use it.
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { createElement, act, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ContactInput from '../src/ContactInput.jsx';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
let host; let root; let writes;
function Harness({ kind }) {
  const [v, setV] = useState('');
  return createElement(ContactInput, { kind, label: kind === 'phone' ? 'Phone' : 'Email', className: 'field', value: v, onWrite: (x) => { writes.push(x); setV(x); } });
}
const mount = (kind) => act(() => root.render(createElement(Harness, { kind })));
beforeEach(() => { writes = []; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(() => { act(() => root.unmount()); host.remove(); });
const input = () => host.querySelector('input');
const type = (v) => act(() => {
  input().dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input(), v);
  input().dispatchEvent(new Event('input', { bubbles: true }));
});
const leave = () => act(() => { input().dispatchEvent(new FocusEvent('focusout', { bubbles: true })); });
const problem = (k) => host.querySelector('[data-contact-problem="' + k + '"]');

// 12/3/2026 (owner, 12/2/2026: "Format verification everywhere."): she types
// freely and the field is written in its saved form when she leaves it, so
// nothing reshapes the text under her cursor; the line says what to fix.
describe('hostv2 guest contact', () => {
  it('the phone is kept as typed, formatted on leaving; a short one says so once she leaves', () => {
    mount('phone');
    type('24055');
    expect(input().value).toBe('24055');
    expect(problem('phone')).toBeNull();
    leave();
    expect(problem('phone').textContent).toBe('That number looks short; it needs 10 digits.');
    expect(input().getAttribute('aria-invalid')).toBe('true');
    expect(input().value).toBe('24055');
    type('2405550123');
    expect(input().value).toBe('2405550123');
    leave();
    expect(input().value).toBe('(240) 555-0123');
    expect(writes[writes.length - 1]).toBe('(240) 555-0123');
    expect(problem('phone')).toBeNull();
  });
  it('a bad email shows a line; a good one is written trimmed', () => {
    mount('email');
    type('ana@example'); leave();
    expect(problem('email').textContent).toBe('That email needs an ending, like .com.');
    type('  ana@example.com '); leave();
    expect(writes[writes.length - 1]).toBe('ana@example.com');
    expect(problem('email')).toBeNull();
  });
  it('the guest editor uses it for Phone and Email', () => {
    const src = readFileSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../src/HostShellV2.jsx'), 'utf8');
    expect(src).toMatch(/<ContactInput kind="phone"[^>]*aria-label|<ContactInput kind="phone" label="Phone"/);
    expect(src).toMatch(/<ContactInput kind="email" label="Email"/);
  });
});

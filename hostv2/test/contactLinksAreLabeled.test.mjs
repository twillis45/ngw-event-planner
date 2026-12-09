// @vitest-environment jsdom
// ─── CONTACT GLYPHS: ONE LABELED LINK, SHOWN ONLY WHEN THE VALUE IS REAL ──────
// Owner, 12/8/2026: a call, text, email, web or map link is a glyph plus a word,
// 44px high, drawn by ONE component (ContactLink.jsx) on every surface. It shows
// only when the value is real and well-formed, and it only opens the phone's own
// app: nothing here sends. The word is the act ("Call"); the person is named only
// where several people share the row. Guest detail alone keeps icon-only buttons.
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { createElement as h, act } from 'react';
import { createRoot } from 'react-dom/client';
import ContactLink, { contactHref, contactLabel, CONTACT_KINDS } from '../src/ContactLink.jsx';
import { GLYPH_NAMES } from '../src/glyphs.jsx';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
let host; let root;
beforeEach(() => { host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(() => { act(() => root.unmount()); host.remove(); });
const show = (props) => { act(() => root.render(h(ContactLink, props))); return host.querySelector('a'); };

describe('the five contact glyphs are drawn in the one home', () => {
  it('call, text, email, web and map are glyphs', () => {
    for (const k of ['call', 'text', 'email', 'web', 'map']) expect(GLYPH_NAMES).toContain(k);
  });
});

describe('a contact link is hidden unless the value is real', () => {
  const bad = [
    ['call', ''], ['call', '24055'], ['call', 'not a number'], ['call', '(055) 555-0123'],
    ['text', '24055'], ['text', null],
    ['email', ''], ['email', 'ana@example'], ['email', 'ana at example.com'], ['email', 'a@@b.com'],
    ['web', ''], ['web', 'not a url'], ['web', 'javascript:alert(1)'], ['web', 'ftp://example.com'],
    ['map', ''], ['map', '   '],
  ];
  for (const [kind, value] of bad) {
    it(`${kind} with ${JSON.stringify(value)} draws nothing`, () => {
      expect(contactHref(kind, value)).toBeNull();
      expect(show({ kind, value })).toBeNull();
      expect(host.innerHTML).toBe('');
    });
  }
  it('a real value gives the phone-app href', () => {
    expect(contactHref('call', '(240) 555-0123')).toBe('tel:+12405550123');
    expect(contactHref('text', '240-555-0123')).toBe('sms:+12405550123');
    expect(contactHref('email', ' ana@Example.com ')).toBe('mailto:ana@example.com');
    expect(contactHref('web', 'example.com/a')).toBe('https://example.com/a');
    expect(contactHref('map', '9 Dock Rd, Annapolis, MD 21401')).toBe('https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent('9 Dock Rd, Annapolis, MD 21401'));
  });
  it('a message body rides the link; the link itself sends nothing', () => {
    expect(contactHref('text', '(240) 555-0123', { body: 'Hi & thanks' })).toBe('sms:+12405550123?&body=' + encodeURIComponent('Hi & thanks'));
    expect(contactHref('email', 'ana@example.com', { subject: 'Thank you', body: 'Hello' })).toBe('mailto:ana@example.com?subject=Thank%20you&body=Hello');
  });
});

describe('a contact link is a glyph and a word, 44 high', () => {
  it('draws its glyph beside the word, the glyph hidden from readers', () => {
    const a = show({ kind: 'call', value: '(240) 555-0123' });
    expect(a.textContent).toBe('Call');
    const svg = a.querySelector('svg.gl');
    expect(svg.getAttribute('data-glyph')).toBe('call');
    expect(svg.getAttribute('aria-hidden')).toBe('true');
    expect(svg.getAttribute('width')).toBe('16');
    expect(a.classList.contains('clink')).toBe(true);
    expect(a.getAttribute('href')).toBe('tel:+12405550123');
  });
  it('every kind has its own glyph and its word', () => {
    expect(Object.fromEntries(Object.entries(CONTACT_KINDS).map(([k, v]) => [k, [v.glyph, v.word]]))).toEqual({
      call: ['call', 'Call'], text: ['text', 'Text'], email: ['email', 'Email'], web: ['web', 'Website'], map: ['map', 'Directions'],
    });
  });
  it('web and map open outside the app and never hand the page over', () => {
    const w = show({ kind: 'web', value: 'example.com' });
    expect(w.getAttribute('target')).toBe('_blank');
    expect(w.getAttribute('rel')).toContain('noopener');
    const m = show({ kind: 'map', value: '9 Dock Rd, Annapolis, MD' });
    expect(m.getAttribute('target')).toBe('_blank');
    expect(m.textContent).toBe('Directions');
  });
  it('the value may show beside the word (a number she can read)', () => {
    const a = show({ kind: 'call', value: '(240) 555-0123', detail: '(240) 555-0123' });
    expect(a.textContent).toBe('Call (240) 555-0123');
  });
});

describe('a drafted message the caller built', () => {
  it('a given href draws a composer link with the same glyph and word', () => {
    const a = show({ kind: 'text', draft: true, href: 'sms:?&body=Hi' });
    expect(a.textContent).toBe('Open in Messages');
    expect(a.getAttribute('href')).toBe('sms:?&body=Hi');
    expect(a.querySelector('svg.gl').getAttribute('data-glyph')).toBe('text');
  });
  it('a null href hides it; disabled keeps the shape as a button that does nothing', () => {
    expect(show({ kind: 'text', draft: true, href: null })).toBeNull();
    act(() => root.render(h(ContactLink, { kind: 'text', draft: true, disabled: true })));
    const b = host.querySelector('button');
    expect(b.disabled).toBe(true);
    expect(b.textContent).toBe('Open in Messages');
    expect(b.querySelector('svg.gl')).not.toBeNull();
  });
});

describe('the label rule: the person is named only where several share the row', () => {
  it('a lone row says the act and nothing more', () => {
    expect(contactLabel('call', { name: 'Rosa' })).toBe('Call');
    expect(show({ kind: 'call', value: '(240) 555-0123', name: 'Rosa' }).textContent).toBe('Call');
  });
  it('several people on one row: the word names whom', () => {
    expect(contactLabel('call', { name: 'Rosa Diaz', several: true })).toBe('Call Rosa');
    expect(show({ kind: 'text', value: '(240) 555-0123', name: 'Rosa Diaz', several: true }).textContent).toBe('Text Rosa');
  });
  it('the accessible name carries the person even when the word does not (label-in-name)', () => {
    const a = show({ kind: 'call', value: '(240) 555-0123', name: 'Rosa Diaz' });
    expect(a.getAttribute('aria-label')).toBe('Call Rosa');
    expect(show({ kind: 'call', value: '(240) 555-0123' }).getAttribute('aria-label')).toBeNull();
  });
  it('a message link says where it opens, never "sent"', () => {
    expect(show({ kind: 'text', value: '(240) 555-0123', body: 'Hi', name: 'Dana' }).textContent).toBe('Open in Messages');
    expect(show({ kind: 'email', value: 'dana@example.com', subject: 'Hi', body: 'Hi' }).textContent).toBe('Open in Mail');
    // a subject alone is a plain email link (support), not a drafted message
    expect(show({ kind: 'email', value: 'help@example.com', subject: 'Help' }).textContent).toBe('Email');
  });
});

describe('guest detail keeps icon-only buttons, named for the person', () => {
  it('44px icon buttons whose name is the act and the guest', () => {
    const a = show({ kind: 'call', value: '(240) 555-0123', name: 'Dana Reyes', iconOnly: true });
    expect(a.getAttribute('aria-label')).toBe('Call Dana');
    expect(a.textContent).toBe('');
    expect(a.classList.contains('ged-icon')).toBe(true);
    expect(a.querySelector('svg.gl').getAttribute('width')).toBe('20');
    expect(a.querySelector('svg.gl').getAttribute('aria-hidden')).toBe('true');
  });
  it('with no name it still has one: the act', () => {
    expect(show({ kind: 'email', value: 'dana@example.com', iconOnly: true }).getAttribute('aria-label')).toBe('Email');
  });
});

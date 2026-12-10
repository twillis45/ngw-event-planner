// ─── YOUR PLAN IS A BOARD OF KEYS (canvas YP1; owner screenshot 12/10 3:31 AM "Get parity of Your plan") ──
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { keyWord } from '../src/neuMode.js';

const read = (f) => fs.readFileSync(path.join(__dirname, '..', 'src', f), 'utf8');
const SHELL = read('HostShellV2.jsx');
const CSS = read('neu-sections.css');

describe('Your plan under the flag is square keys, four across', () => {
  it('each key says one word; the full label and state stay its name', () => {
    expect(keyWord('Food, drinks & supplies')).toBe('Food');
    expect(keyWord('People you’re hiring')).toBe('Hiring');
    expect(keyWord('Who sits where')).toBe('Seats');
    expect(keyWord('Venue')).toBe('Venue');
    expect(SHELL).toContain('<span className="neu-yp-key" aria-hidden="true">{keyWord(r.label)}</span>');
    expect(read('styles.css')).toContain('.neu-yp-key, .neu-yp-hint{ display:none; }');
  });
  it('done is pressed in, the one that needs you is raised and lit, four across', () => {
    expect(CSS).toContain('grid-template-columns:repeat(4, minmax(0, 1fr))');
    expect(CSS).toContain('.yp-row:has(.yp-st.is-done){ box-shadow:var(--neu-press);');
    expect(CSS).toContain('.yp-row:has(.yp-st.is-now){ box-shadow:var(--neu-raise),');
    expect(SHELL).toContain('<span className="neu-yp-hint"> · pressed in means done</span>');
  });
});

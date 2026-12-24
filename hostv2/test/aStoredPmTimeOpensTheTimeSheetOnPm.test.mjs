// "Another time" on a plan whose time is stored "5:30 PM" (a plan made from a sentence) opened the sheet on AM and saved 05:30 as the host's word
// (Opus round-5 review P1-1). The sheet reads the stored time through lib/clock, so "5:30 PM" and "17:30" open alike; the done line says PM too (P1-2).
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { NeuTimeSheet, twelve } from '../src/NeuDatePage.jsx';

const noop = () => {};
const html = (start, proposal) => renderToStaticMarkup(h(NeuTimeSheet, { title: 'What time?', why: '', start, proposal, onSet: noop, onClose: noop }));

describe('the time sheet opens on the stored time', () => {
  it.each(['5:30 PM', '17:30'])('%s opens on 5:30 PM, and its key says so', (t) => {
    const out = html(t);
    expect(out).toContain('Set it to 5:30 PM');
    expect(out).toMatch(/aria-pressed="true"[^>]*data-dt-ampm="pm"/);
  });
  it('a stored "3:00 PM" arrival is not 3:00 AM', () => { expect(html('3:00 PM')).toContain('Set it to 3 PM'); });
  it('with nothing stored it opens on the proposal, then on 3 PM', () => {
    expect(html('', '9:15 AM')).toContain('Set it to 9:15 AM');
    expect(html('', '')).toContain('Set it to 3 PM');
  });
});
describe('the done line reads the same stored time', () => {
  it('twelve("5:30 PM") is 5:30 PM, not 5:30 AM', () => { expect(twelve('5:30 PM')).toBe('5:30 PM'); expect(twelve('17:30')).toBe('5:30 PM'); });
});
describe('the Date page keeps no clock reader of its own', () => {
  it('DatePartPage says the time through the shared twelve (it had a digits-only copy: "5:30 AM")', () => {
    const src = fs.readFileSync(new URL('../src/DatePartPage.jsx', import.meta.url), 'utf8');
    expect(src).not.toMatch(/const twelve = /);
    expect(src).toMatch(/twelveOf\(event\.startTime\)/);
  });
});

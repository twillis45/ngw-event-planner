// A DOT THAT SAYS "DONE" TAKES THE DONE COLOR (12/26/2026). A whole needs-you rule for the menu button's dot was pasted into the middle of the
// green selector list in neu-dot.css, so every selector above it fell into that rule and finished rows showed amber. CSS accepts that silently;
// this reads each dot selector's color back from the block it actually lands in, and the selector's own name says which it must be.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const CSS = fs.readFileSync(path.join(__dirname, '..', 'src', 'neu-dot.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const SAYS_DONE = /is-done|s-done|data-done|neu-done|sweep-done|="done"|r-yes|\.ok::|-paid|sent-led|\.sent::/;
// split a selector list at its own commas, not the ones inside :is() or :has()
const split = (list) => list.split(/,(?![^()]*\))/).map((s) => s.replace(/\[data-neu\]/g, '').trim()).filter(Boolean);
const DOTS = [...CSS.matchAll(/([^{}]+)\{([^{}]*)\}/g)].flatMap(([, list, body]) => {
  const tone = /background-color:\s*var\(--neu-dot-([a-z]+)\)/.exec(body);
  return tone ? split(list).map((sel) => ({ sel, tone: tone[1] })) : [];
});

describe('status dot colors', () => {
  it('every selector that says done takes --neu-dot-done', () => {
    const done = DOTS.filter((d) => SAYS_DONE.test(d.sel));
    expect(done.length, 'the premise: done selectors are read from the file').toBeGreaterThan(0);
    expect(done.filter((d) => d.tone !== 'done').map((d) => d.sel + ' -> ' + d.tone)).toEqual([]);
  });
});

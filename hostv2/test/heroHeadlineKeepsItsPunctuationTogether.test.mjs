// A hero headline must not start a line with "/" and must not split a hyphenated word (owner 12/16/2026; Dinner Party "or buffet / family-style?").
// keepHyphenatedWhole is the one place the headline is drawn; it wraps those runs in a nowrap span and leaves the text unchanged.
import { describe, it, expect } from 'vitest';
import { keepHyphenatedWhole } from '../src/askSize.js';

const kept = (text) => {
  const el = keepHyphenatedWhole(text);
  if (typeof el === 'string') return { text: el, spans: [] };
  const kids = [].concat(el.props.children);
  return { text: kids.map((k) => (typeof k === 'string' ? k : k.props.children)).join(''), spans: kids.filter((k) => typeof k !== 'string').map((k) => k.props.children) };
};

describe('the hero headline keeps its punctuation with its word', () => {
  it('keeps a slash with the word before it, so no line starts with "/"', () => {
    const r = kept('Plated, or buffet / family-style?');
    expect(r.spans).toContain('buffet /');
    expect(r.spans).toContain('family-style?');
    expect(r.text).toBe('Plated, or buffet / family-style?');
  });
  it('still keeps a hyphenated word whole, and changes no text', () => {
    const r = kept('DJ or self-run playlist?');
    expect(r.spans).toEqual(['self-run']);
    expect(r.text).toBe('DJ or self-run playlist?');
  });
  it('leaves a headline with neither as the plain string', () => {
    expect(keepHyphenatedWhole('Make the food calls.')).toBe('Make the food calls.');
  });
});

// Owner 12/10: "make sure those depth and height realism are systematic and tokenized".
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
const CSS = fs.readFileSync(path.join(__dirname, '..', 'src', 'neu-states.css'), 'utf8');
describe('key depth is tokens', () => {
  it('defines one recipe per key state and the lens per light', () => {
    for (const t of ['--neu-key-lift:', '--neu-key-raised:', '--neu-key-pressed:', '--neu-key-lit-needs:', '--neu-key-lit-now:', '--neu-led-lens:', '--neu-led-socket:', '--neu-led-real-needs:', '--neu-led-real-done:', '--neu-led-real-now:', '--neu-led-real-open:'])
      expect(CSS).toContain(t);
  });
  it('Your plan keys, the hold and the docked main key read the tokens, not their own lists', () => {
    expect(CSS).toContain('box-shadow:var(--neu-key-raised);');
    expect(CSS).toContain('box-shadow:var(--neu-key-pressed);');
    expect(CSS).toContain('box-shadow:var(--neu-key-lit-needs);');
    expect(CSS).toMatch(/\.neu-hold, \[data-neu\]\[data-neu\]\[data-neu\] \.shell-cta \.cta[^{]*\{ box-shadow:var\(--neu-key-lit-now\); \}/);
  });
});

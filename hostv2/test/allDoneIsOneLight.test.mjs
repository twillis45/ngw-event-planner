// ─── ALL DONE IS ONE LIGHT (owner 12/9/2026 1:41 PM: "yes" to one "All 8 done" light) ──
// Behind ?neu=1 the plan-parts strip showed one green LED per part; with every part done that is eight lights at
// once, against the one-light rule. Done: one LED and "All N set" (planPartsCount). Not done: a light per part, so what needs you shows.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const SRC = fs.readFileSync(path.join(__dirname, '..', 'src', 'HoldToConfirm.jsx'), 'utf8');
const NEU = fs.readFileSync(path.join(__dirname, '..', 'src', 'neu.css'), 'utf8');

describe('all done is one light', () => {
  it('every part done draws one LED and the words', () => {
    expect(SRC).toContain('{total > 0 && done >= total ? (');
    expect(SRC).toContain('<span className="neu-strip-all" data-neu-all-done><span className="neu-light is-done" aria-hidden="true" />{planPartsCount(prog)}</span>');
  });
  it('otherwise each part keeps its light and the count', () => {
    expect(SRC).toContain("{lights.map((l) => <span key={l.id} className={'neu-light is-' + l.light}");
    expect(SRC).toContain('<span className="neu-strip-n">{planPartsCount(prog)}</span>');
    expect(NEU).toContain('.neu-strip-all{ margin-left:auto;');
  });
});

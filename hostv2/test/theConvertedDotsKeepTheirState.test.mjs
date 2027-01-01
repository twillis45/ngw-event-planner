// THE CONVERTED DOTS KEEP THEIR STATE (owner 1/1/2027, "approve the inlaid lighter-blue dots"; review of aa196d6d3, finding 1).
// Each of these lost its own fill: the one rule for its state in neu-dot.css is now all that colors it. A selector dropped from
// that rule draws an unfilled dot, so each is listed here with the state it must be in.
//   bead   = the plain carved floor (a light, handle or mark that is not a done / needs status beside its words)
//   status = the state's rule that also carries its face and its size (done wears the green check, owner 12/29/2026)
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const css = fs.readFileSync(path.join(__dirname, '..', 'src', 'neu-dot.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const ON = '[data-neu][data-neu][data-neu][data-neu] ';
// selector -> 'state kind' for every rule that paints a state's floor
const painted = new Map();
for (const [, head, body] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
  const state = /background-color:\s*var\(--neu-dot-([a-z]+)\)/.exec(body)?.[1];
  if (!state) continue;
  const status = /background-image:\s*var\(--neu-dot-(done|now)-face\)|width:\s*var\(--neu-dot-mark-size\)/.test(body);
  for (const s of head.split(/,\s*\n/).map((x) => x.trim())) if (s.startsWith(ON)) painted.set(s.slice(ON.length), [...(painted.get(s.slice(ON.length)) || []), state + (status ? ' status' : ' bead')]);
}

const CTA = (s) => s + ':not(.soft):not(:disabled)::before';
const WANT = {
  'done status': ['.neu-handoff-dot', '[data-message-status][data-tone="ok"]::before', '.neu-fl-dot.is-done', '.neu-day-tail [data-dayof-collapsed] .fcheck', '.nsp-state[data-state="set"]::before'],
  'needs status': ['.nsp-state[data-state="open"]::before'],
  'open status': ['.nsp-state[data-state="off"]::before'],
  'done bead': ['.neu-mh-led', '.neu-fl-chipdot.is-done', '.neu-wq-way[aria-pressed="true"] .neu-wq-wled', '.neu-bd[data-lean="on"] .neu-bd-knob', '.neu-bd[data-lean="on"] .neu-bd-state::before'],
  'needs bead': ['.pulse-mk.is-late', '.pulse-rw:has(.pulse-mk.is-late) > .pulse-line::before', '.neu-mh[data-lean="near"] .neu-mh-led', '.neu-mh[data-lean="over"] .neu-mh-led', '.neu-wellrow.is-owed .neu-wr-dot',
    '.conflictbar::before', '[data-message-status][data-tone="warn"]::before', '.neu-bo-bead.is-behind', '.neu-off-bead.is-late', '.neu-bd[data-lean="under"] .neu-bd-knob', '.neu-bd[data-lean="under"] .neu-bd-state::before',
    '.gk.gk-v2 .acts .a.rm::before'],
  'now bead': [CTA('.hero.elegant .card.hero-card .cta'), CTA('.shell-cta .cta:first-of-type'), CTA('.gk.gk-v2 .primary'), CTA('.cta.big'), CTA('.neu-handoff-go'), CTA('.neu-live-done'),
    '.pulse-day', '.neu-bd-knob', '.neu-bd-state::before', '.neu-fl-chipdot.is-now', '.neu-bo-bead.is-next', '.neu-off-bead.is-today'],
};

describe('every converted dot is in its state rule', () => {
  for (const [want, selectors] of Object.entries(WANT)) {
    it.each(selectors)(`%s is ${want}`, (sel) => {
      expect(painted.get(sel) || []).toContain(want);
    });
  }
});

describe('rulings the dot rules hold', () => {
  it('Remove is amber, never red (owner 12/26/2026, "remove red")', () => {
    const neu = fs.readFileSync(path.join(__dirname, '..', 'src', 'neu.css'), 'utf8');
    expect(neu).not.toMatch(/\.acts \.a\.rm::before\{[^}]*led-danger/);
  });
  it('no new red dot token: a failed message keeps the red it had (left open by the owner, 12/26/2026)', () => {
    expect(css).not.toContain('--neu-dot-danger');
    expect(fs.readFileSync(path.join(__dirname, '..', 'src', 'theme.js'), 'utf8')).not.toContain("key: 'danger'");
  });
});

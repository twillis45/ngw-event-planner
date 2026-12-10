// ─── THE CALM ENTRY (canvas 06 Quiet entry / QE boards; owner 12/9/2026 1:45 PM) ──
// Behind ?neu=1, once per visit, before the plan: the days in a ring, the name, the date, one thing first (the same
// ask the Next step hero leads with), one lit key, "Everything else can wait."
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const SRC = path.join(__dirname, '..', 'src');
const SHELL = fs.readFileSync(path.join(SRC, 'HostShellV2.jsx'), 'utf8');
const CALM = fs.readFileSync(path.join(SRC, 'NeuCalmEntry.jsx'), 'utf8');
const NEU = fs.readFileSync(path.join(SRC, 'neu.css'), 'utf8');

describe('the calm entry', () => {
  it('shows only behind the flag, on the plan, once per visit', () => {
    expect(SHELL).toContain("{neuMode && calmOpen && stage === 'plan' && event && event.date && (");
    expect(SHELL).toContain("sessionStorage.getItem(CALM_SEEN_KEY) !== '1'");
    expect(SHELL).toContain("sessionStorage.setItem(CALM_SEEN_KEY, '1')");
  });
  it('says the same one thing the Next step hero leads with, and nothing invented', () => {
    expect(SHELL).toContain('ask={heroAskText || null} onOpen={closeCalm} />');
    expect(CALM).toContain('One thing first:');
    expect(CALM).toContain('Everything else can wait.');
    expect(CALM).toContain('Open the plan');
  });
  it('the count rolls down to the real number, and sits still under reduced motion', () => {
    expect(CALM).toContain("window.matchMedia('(prefers-reduced-motion: reduce)').matches");
    expect(CALM).toContain('{days > 0 && <span className="neu-calm-n" ref={num} aria-hidden="true">{days}</span>}');
  });
  it('one lit key; no colour literal or gradient', () => {
    const part = NEU.slice(NEU.indexOf('── THE CALM ENTRY'));
    const part = (() => { const a = NEU.indexOf('── THE CALM ENTRY'); const b = NEU.indexOf('/* ── ', a + 5); return NEU.slice(a, b < 0 ? undefined : b); })();
    expect(part).toContain('box-shadow:var(--neu-lit); }');
    expect(part).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(|gradient\(/);
  });
});

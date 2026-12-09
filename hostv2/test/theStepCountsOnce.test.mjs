// ─── ONE COUNT ON THE STEP (owner screenshot, 12/9/2026 7:27 AM) ─────────────
// Under ?neu=1 the phone printed "7 of 8 handled · What's counted" above the
// step and "Plan parts · 7 of 8" under it. The strip is the count; the line
// steps aside behind the flag only, and What's counted stays reachable from
// Your plan's own line.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const NEU = fs.readFileSync(path.join(__dirname, '..', 'src', 'neu.css'), 'utf8');
const SHELL = fs.readFileSync(path.join(__dirname, '..', 'src', 'HostShellV2.jsx'), 'utf8');

describe('the step counts once under the depth look', () => {
  it('the phone count line steps aside, behind the flag only', () => {
    expect(NEU).toMatch(/\[data-neu\] \.pp-prog-b\{ display:none; \}/);
  });
  it('What’s counted is still one tap away on Your plan', () => {
    expect(SHELL).toMatch(/className="yp-prog" data-yp-prog aria-expanded=\{handledOpen\} aria-controls="whats-counted"/);
  });
});

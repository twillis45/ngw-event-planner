// ─── A PART PAGE'S KEY IS THE LIT KEY TOO (owner screenshot 12/9/2026 9:00 PM: "Still no pulse in chrome") ──
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const NEU = fs.readFileSync(path.join(__dirname, '..', 'src', 'neu.css'), 'utf8');
const K = '[data-neu] .gk.gk-v2 .action > .primary:not(:disabled)';

describe("a part page's bottom key breathes like the Next step key", () => {
  it('takes the glow and the LED from the same lit rules and tokens', () => {
    expect(NEU).toContain('[data-neu] .shell-cta .cta::after,\n' + K + '::after,');
    expect(NEU).toContain('[data-neu] .shell-cta .cta:first-of-type:not(.soft):not(:disabled)::before,\n' + K + '::before,');
    expect(NEU).toContain('[data-neu][data-neu][data-neu] .gk.gk-v2 .action > .primary:not(:disabled){ position:relative; z-index:0; box-shadow:var(--neu-lit-hi); }');
  });
  it('keeps breathing under reduced motion, opacity only', () => {
    expect(NEU).toContain(K + '::after, [data-neu] .neu-live-done:not(:disabled)::after{ animation:neu-lit-fade 3.6s ease-in-out infinite !important;');
    expect(NEU).toContain(K + '::before, [data-neu] .neu-live-done:not(:disabled)::before{ animation:neu-led-fade 2.8s ease-in-out infinite !important;');
  });
});

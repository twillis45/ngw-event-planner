// ─── THE NAME SHARES THE SEARCH ROW; THE LAST ROW CLEARS THE KEY'S BAR (owner screenshot, 12/9/2026 12:01 PM) ──
// Behind ?neu=1 on the phone: the search key's own row takes no height, so the event's name starts a row higher and
// leaves room for the key; the board fades into the plate above the bottom key's bar instead of slicing its last row.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const NEU = fs.readFileSync(path.join(__dirname, '..', 'src', 'neu.css'), 'utf8');

describe('the depth look gives the header and the last row room', () => {
  it('the search row takes no height, unless the sign-in row shares it', () => {
    expect(NEU).toContain('[data-neu][data-bp="mobile"] .phone-search-slot:not(:has(.keep-ask)){ height:0; margin-bottom:0;');
    expect(NEU).toContain('[data-neu][data-bp="mobile"] .app.has-phone-search .tt-head{ padding-right:56px; }');
  });
  it('the board fades into the plate above the key bar, and ends with room', () => {
<<<<<<< HEAD
    expect(NEU).toContain('[data-neu][data-shell="new"] > .shell-cta::before{');
    expect(NEU).toContain('box-shadow:0 -12px 16px 2px var(--neu-c-page)');
    expect(NEU).not.toMatch(/shell-cta::before\{[^}]*gradient/);
=======
    expect(NEU).toContain('[data-neu][data-shell="new"] > .shell-cta{ box-shadow:0 -12px 18px -12px var(--neu-dark); }');
    expect(NEU).not.toContain('.shell-cta::before');
    expect(NEU).not.toMatch(/shell-cta[^{]*\{[^}]*gradient/);
>>>>>>> neu-light-colors
    expect(NEU).toContain('[data-neu][data-shell="new"] .app{ padding-bottom:28px; }');
  });
});

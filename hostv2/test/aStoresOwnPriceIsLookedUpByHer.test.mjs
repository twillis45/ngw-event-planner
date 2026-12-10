import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
const SHELL = readFileSync(new URL('../src/HostShellV2.jsx', import.meta.url), 'utf8');
describe('a store’s own price is looked up by her, never fetched (owner 12/10)', () => {
  it('links the store’s own search and counts what she types, per unit × the amount, as not paid', () => {
    expect(SHELL).toContain("'Total Wine': (q) => 'https://www.totalwine.com/search/all?text=' + encodeURIComponent(q)");
    expect(SHELL).toContain("Walmart: (q) => 'https://www.walmart.com/search?q=' + encodeURIComponent(q)");
    expect(SHELL).toContain("Amazon: (q) => 'https://www.amazon.com/s?k=' + encodeURIComponent(q)");
    expect(SHELL).toContain('const n = Math.max(0, Math.round(per * qty));');
    expect(SHELL).toContain('[it.id]: false }, foodPaidFrom');
  });
});

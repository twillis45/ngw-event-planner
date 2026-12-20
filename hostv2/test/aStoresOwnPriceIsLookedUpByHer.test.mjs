import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
const SHELL = readFileSync(new URL('../src/HostShellV2.jsx', import.meta.url), 'utf8');
describe('a store’s own price is looked up by her, never fetched (owner 12/10)', () => {
  it('links the store’s own search and counts what she types, per unit × the amount, as not paid', () => {
    // P4-1 (12/17/2026): the store search URLs moved into the one retailer table (src/lib/retailers.js); the shell reads it.
    expect(SHELL).toContain('retailLinks(it, { term: q');
    const TABLE = readFileSync(new URL('../../src/lib/retailers.js', import.meta.url), 'utf8');
    expect(TABLE).toContain("'https://www.totalwine.com/search/all?text=' + enc(q)");
    expect(TABLE).toContain("'https://www.walmart.com/search?q=' + enc(q)");
    expect(TABLE).toContain("'https://www.amazon.com/s?k=' + enc(q)");
    expect(SHELL).toContain('const n = Math.max(0, foundTotal(per, qty));');
    expect(SHELL).toContain('[it.id]: false }, foodPaidFrom');
  });
});

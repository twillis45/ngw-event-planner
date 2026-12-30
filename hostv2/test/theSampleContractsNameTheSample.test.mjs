// The two sample contracts name the sample plan they belong to, by its made-up host.
import { test, expect } from 'vitest';
import { readFileSync } from 'node:fs';

for (const f of ['dj-marcus-kane-contract.pdf', 'freedom-hall-contract.pdf']) {
  test(f + ' names the sample the plan names', () => {
    expect(readFileSync(new URL('../public/sample-contracts/' + f, import.meta.url), 'latin1')).toContain('Part of the Renna sample plan.');
  });
}

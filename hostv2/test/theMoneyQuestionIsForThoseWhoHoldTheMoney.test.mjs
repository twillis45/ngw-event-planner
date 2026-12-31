// A co-host the host keeps money from is not shown "is it the same money?"
// (REVIEW-money-ask.md, 12/31/2026). Both places that ask read one rule.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const read = (f) => fs.readFileSync(path.join(__dirname, '..', 'src', f), 'utf8');

describe('the money question and co-host roles', () => {
  it('the sheet and the Your money page both read the rule', () => {
    expect(read('HostShellV2.jsx')).toMatch(/seesMoneyAsk\(event\._cohostOf \? cohostRoles : null\) && \(spend\.categories/);
    expect(read('HostShellV2.jsx')).toMatch(/<PartsKitV2 [^\n]*asksMoney=\{seesMoneyAsk\(event\._cohostOf \? cohostRoles : null\)\}/);
    expect(read('PartsKitV2.jsx')).toMatch(/const asks = \(\(asksMoney && spend && spend\.categories\) \|\| \[\]\)/);
  });
});

// A hall is not "arriving" (REVIEW-vendor-kinds-2 fix 3, 12/30/2026): a card or row that shows a vendor's saved time
// takes its word from the kind row (src/lib/vendorKinds timeWordOf), never a typed "arrives".
import { it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

it.each(['DayPage.jsx', 'HostShellV2.jsx', 'NeuHiring.jsx'])('%s types no "arrives" beside a vendor time', (file) => {
  const src = fs.readFileSync(path.join(__dirname, '../src', file), 'utf8');
  expect(src.match(/'arrives '|· arrives \{/g) || []).toEqual([]);
  expect(src).toContain('timeWordOf(');
});

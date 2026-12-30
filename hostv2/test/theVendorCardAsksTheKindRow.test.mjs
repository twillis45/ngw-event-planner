// A kind row that leaves a part out (src/lib/vendorKinds) is only true if the card asks the row before drawing it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../src/HostShellV2.jsx', import.meta.url), 'utf8');
for (const part of ['find', 'informal', 'contact', 'outreach', 'time', 'surprise', 'details', 'deposit', 'payDue', 'contract']) {
  test('the card asks before drawing: ' + part, () => assert.ok(src.includes(`show('${part}')`)));
}

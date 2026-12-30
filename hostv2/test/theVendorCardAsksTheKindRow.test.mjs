// A kind row that leaves a part out (src/lib/vendorKinds) is only true if the card asks the row before drawing it.
import { it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const shell = fs.readFileSync(path.join(__dirname, '..', 'src', 'HostShellV2.jsx'), 'utf8');
it.each(['find', 'informal', 'contact', 'outreach', 'time', 'surprise', 'details', 'deposit', 'payDue', 'contract'])('the card asks before drawing %s', (part) => {
  expect(shell).toContain(`show('${part}')`);
});

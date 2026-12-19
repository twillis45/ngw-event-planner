// The Day before's lead ("N plan steps left · N late · N due now", hostv2) and What's counted's Checklist row say late and due now
// through the ONE phrase, lib/openSteps.lateAndDueNowWords, over the same openSteps numbers. This pins that the shell line is built
// from that function (not typed "late" over the past-window count, which read "7 late" on a plan made today), and that its inputs
// are the section's `late` and `past`. The words themselves are pinned in src/lib/__tests__/whatsCountedAgreesOnLate.test.js.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const read = (...p) => fs.readFileSync(path.join(__dirname, ...p), 'utf8');
const SHELL = read('..', 'src', 'HostShellV2.jsx');
const line = SHELL.split('\n').find((l) => l.includes("case 'tasks':") && l.includes('plan step'));

describe('the Day before lead and the panel share one phrase for late and due now', () => {
  it('the shell line is built by lateAndDueNowWords from the section’s late and past', () => {
    expect(line, 'the Day before tasks line exists').toBeTruthy();
    expect(line).toMatch(/lateAndDueNowWords\(\s*Number\(sec\.late\)[^,]*,\s*Number\(sec\.past\)/);
    expect(line, 'no hand-typed "late" over the past count').not.toMatch(/\$\{p\} late/);
    expect(SHELL).toMatch(/import \{ lateAndDueNowWords \} from '@app\/lib\/openSteps'/);
  });
  it('What’s counted’s row is built by the same function', () => {
    expect(read('..', '..', 'src', 'CommandCenter.jsx')).toMatch(/lateAndDueNowWords\(overdueCount, pastCount\)/);
  });
});

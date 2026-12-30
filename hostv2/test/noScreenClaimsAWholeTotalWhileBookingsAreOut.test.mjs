// The screens' own sentences (review 12/30/2026). The engine's are behavior-tested in
// src/lib/__tests__/noSurfaceClaimsAWholeTotalWhileBookingsAreOut.test.js; this pins that each screen reads them.
import { test, expect } from 'vitest';
import { readFileSync } from 'node:fs';

const read = (f) => readFileSync(new URL('../src/' + f, import.meta.url), 'utf8');
const shell = read('HostShellV2.jsx'); const kit = read('PartsKitV2.jsx'); const vp = read('NeuVpParts.jsx');
const head = read('NeuMoneyHead.jsx'); const after = read('AfterPage.jsx'); const notin = read('NeuNotInTotal.jsx');
const dial = read('NeuBudgetDial.jsx'); const sheets = read('NeuMoneySheets.jsx');

test('the headline asks what is priced before it asks what is left', () => {
  const at = shell.indexOf('mf.planned > 0 && !(mf.expected > 0) && (mf.notPriced');
  expect(at).toBeGreaterThan(0);
  expect(at).toBeLessThan(shell.indexOf('if (left == null && mf.notPriced) return'));
  expect(shell).toContain('basis: overBasis(mf)');
});

test('no screen writes its own "for …/expected" or "plus estimates for the rest"', () => {
  for (const s of [shell, kit]) {
    expect(s).not.toMatch(/'for ' \+ expectedLabel/);
    expect(s).not.toContain('plus estimates for the rest');
    expect(s).toContain('expectedPhrase(mf)');
    expect(s).toContain('costsSubline(mf)');
  }
});

test('the well, the sheet head and the dial claim nothing a part total cannot', () => {
  expect(vp).not.toContain('The well fills to');
  expect(kit).toContain('wellFillsText(mf, ');
  expect(kit).toMatch(/toPay=\{phone \|\| mf\.notPriced \? null/);
  expect(kit).toContain('shareOfText(mf)');
  expect(head).toMatch(/mf\.leftToSpend > 0 && !mf\.notPriced/);
  expect(shell).toContain('part={!!moneyFigures(money).notPriced}');
  expect(dial).toMatch(/lean && \(lean === 'under' \|\| !part\)/);
});

test('"back under your budget" is not said while bookings are out', () => {
  expect(kit).toMatch(/: mf\.notPriced \? '' : /);
  expect(sheets).toMatch(/: out \? '' : /);
  expect(shell).toContain('out={!!moneyFigures(money).notPriced}');
});

test('After names its total as Money does', () => {
  expect(after).not.toMatch(/: 'Expected total'/);
  expect(after.match(/expectedLabel\(moneyFigures\(money\), 'Expected total'\)/g)).toHaveLength(2);
});

test('the bookings block says where to add a price, and what the food estimate is', () => {
  expect(notin).toContain('Add each price in Hiring.');
  expect(notin).toContain('listedRolesNote(unpriced)');
});

test('Hiring does not say the paperwork is all set over an unsigned contract', () => {
  expect(shell).toMatch(/paper \? 'Everyone’s locked in\.' : 'Everyone’s locked in — confirms, times, and paperwork all set\.'/);
  expect(shell).toContain("sourceCategory === 'documents'");
});

test('the contract row can mark the contract signed, and claims nothing before that', () => {
  expect(shell).toMatch(/data-contract-sign[^\n]*writeVendor\(v\.id, \{ contractSigned: true \}/);
  expect(shell).not.toContain('paper trail');
});

test('with bookings out, "Not in this total" is one plate, and its note sits under the total', () => {
  expect(notin).toContain("' extras') + ' you can skip'");
  expect(notin.indexOf('data-notin-note')).toBeLessThan(notin.indexOf('<section'));
});

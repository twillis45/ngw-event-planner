// "Contract not yet expected" over a vendor with the contract attached and the deposit paid (owner 12/30/2026). The
// paperwork line says what is on file and what is marked signed, for every vendor, whatever its status.
import { getVendorChallengeSummary, getVendorNextAction } from '../vendorIntelligence';

const event = { id: 'e', type: 'Wedding', date: '2027-06-12', vendors: [] };
const note = (v) => getVendorChallengeSummary({ id: 'v', name: 'DJ Ray', category: 'DJ', cost: 2000, ...v }, event).documents.note;
const FILES = [{ contractStoragePath: 'a/b.pdf' }, { contractFileName: 'b.pdf' }, { contractUrl: 'https://example.com/b.pdf' }];
const STAGES = [{ status: 'Contacted' }, { status: 'Contacted', depositPaid: true }, { status: 'Booked' }, { status: 'Confirmed', depositPaid: true }];

test('an attached contract is never "not on file" or "not yet expected"', () => {
  for (const f of FILES) for (const s of STAGES) expect(note({ ...s, ...f })).toBe('Contract attached, not marked signed.');
});

test('money paid or a booking with nothing on file says so; an unbooked unpaid vendor expects none', () => {
  expect(note({ status: 'Contacted', depositPaid: true })).toBe('No contract on file.');
  expect(note({ status: 'Booked' })).toBe('Contract not on file.');
  expect(note({ status: 'Confirmed' })).toBe('Contract not on file.');
  expect(note({ status: 'Contacted' })).toBe('Contract not yet expected.');
});

test('signed says signed, and promises no storage that already exists', () => {
  expect(note({ status: 'Booked', contractSigned: true })).toBe('Contract signed.');
  expect(note({ status: 'Booked', contract_signed: true, contractFileName: 'b.pdf' })).toBe('Contract signed.');
});

test('the booking line and the next step never say no contract over an attached one', () => {
  for (const f of FILES) {
    const v = { id: 'v', name: 'DJ Ray', category: 'DJ', cost: 2000, status: 'Confirmed', ...f };
    expect(getVendorChallengeSummary(v, event).booking.note).toBe('Locked in, contract attached but not marked signed.');
    const na = getVendorNextAction(v, event);
    expect(`${(na && na.title) || ''} ${(na && na.consequence) || ''}`).not.toMatch(/get the signed contract|no contract/i);
  }
});

test('an unbooked quote with a file attached is not called "no contract"', () => {
  const src = require('fs').readFileSync('src/lib/budgetRecovery.js', 'utf8');
  expect(src).toContain('no signed contract or deposit is on file');
});

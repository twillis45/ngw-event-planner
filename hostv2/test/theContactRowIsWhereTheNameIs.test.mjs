// The places that name a vendor or the venue draw the one contact row (ContactActions over lib/contactOf).
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const read = (f) => fs.readFileSync(path.join(__dirname, '..', 'src', f), 'utf8');
describe('contact from where the info is', () => {
  it('The Day: a late, unconfirmed or payment alert has the vendor’s keys on it, and the venue has its own', () => {
    expect(read('DayPage.jsx')).toMatch(/data-alert-contact/);
    expect(read('DayPage.jsx')).toMatch(/data-day-venue/);
  });
  it('the venue page draws the venue’s keys', () => expect(read('NeuVenuePage.jsx') + read('HostShellV2.jsx')).toMatch(/data-venue-contact/));
  it('a vendor draft opens in her own mail', () => expect(read('HostShellV2.jsx')).toMatch(/data-draft-mail/));
  it('no screen picks between the two phone numbers by itself', () => {
    const own = /\.dayOfPhone \|\| \w+\.phone|\.phone \|\| \w+\.dayOfPhone/;
    for (const f of ['HostShellV2.jsx', 'DayPage.jsx', 'NeuHiring.jsx']) expect([f, own.test(read(f))]).toEqual([f, false]);
  });
});

describe('every vendor draft button reads the one list of words', () => {
  it('the shell calls vendorDraft, not the old generators', () => {
    const shell = read('HostShellV2.jsx');
    expect(shell).toContain("from '@app/lib/vendorMessages'");
    expect(shell).not.toMatch(/draftVendor(Outreach|Reconfirm|PaymentReminder)\(/);
  });
});

describe('late on the day', () => {
  it('the alert offers the "Where are you?" text and "Running late"', () => {
    const day = read('DayPage.jsx');
    expect(day).toMatch(/moment: 'where'/);
    expect(day).toMatch(/data-vendor-late/);
  });
});

describe('her own mail', () => {
  it('takes the subject once: the draft’s first line is the subject, not also the body', () => {
    expect(read('HostShellV2.jsx')).toMatch(/contactHref\('email', vendorWho\.email, inviteSubjectAndBody\(shownDraft\(\), /);
  });
});

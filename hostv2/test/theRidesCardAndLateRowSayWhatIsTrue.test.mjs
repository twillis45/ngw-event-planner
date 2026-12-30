// REVIEW-vendor (12/30/2026): fix 3 and the design faults, on the drawn card where it can be drawn.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { createElement as h } from 'react';
import RidesCard from '../src/RidesCard.jsx';
import { vendorKind } from '../../src/lib/vendorKinds';

const read = (f) => fs.readFileSync(path.join(__dirname, '..', 'src', f), 'utf8');
const draw = (v) => renderToStaticMarkup(h(RidesCard, { v, kind: vendorKind(v), event: { id: 'e' }, writeVendor() {}, openDraft() {}, openBoard() {} }));
const ride = { id: 'r', category: 'Rideshare / car service staging' };

describe('the rides card', () => {
  it('shows what was saved on the record before (fix 3)', () => {
    const html = draw({ ...ride, phone: '302-555-0100', contactName: 'Pat', depositAmt: 50, briefNote: 'Side door', contractUrl: 'https://example.com/c' });
    for (const s of ['Also saved here', 'tel:', 'Pat', '$50', 'Side door', 'https://example.com/c']) expect(html).toContain(s);
    expect(draw(ride)).not.toContain('Also saved here');
  });
  it('says the approved-for-review words', () => {
    expect(draw(ride)).toContain('Mark the plan set');
    expect(draw(ride)).toContain('Write a note to guests');
    expect(draw({ ...ride, status: 'Booked' })).toContain('aria-pressed="true"');
    expect(draw(ride)).toContain('class="mini clink" href="https://m.uber.com/"');
  });
  it('keeps the time in its own field, and the guest note is no vendor contact', () => {
    expect(read('RidesCard.jsx')).toContain('rideFrom: e.target.value');
    expect(read('HostShellV2.jsx')).toContain('openDraft={(title, d) => openDraft(title, d)}');
  });
});
describe('the shell', () => {
  it('words and keys', () => {
    const s = read('HostShellV2.jsx');
    for (const gone of ["'no plan yet'", 'more open. They show here', 'Payment note', 'Write them about the']) expect(s).not.toContain(gone);
    expect(s).toContain('subject: sheet.subject || sheet.title');
  });
  it('the late row is amber, says Text, and keeps its two answers together', () => {
    const d = read('DayPage.jsx');
    expect(d).toContain('data-late-answers');
    expect(d).toContain("href={contactHref('text', named.phone, { body: where.body })}");
  });
  it('the lit link in a sheet has a lit edge', () => expect(fs.readFileSync(path.join(__dirname, '..', 'src', 'neu-vendorcard.css'), 'utf8')).toMatch(/\.cta\.clink/));
});

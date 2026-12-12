// A photo kept with a receipt can always be seen and removed (review nit N3, 12/8/2026),
// even on a run with nothing checked off, where the sheet has no lines to share a total
// across. Renders the real sheet to static markup with a stubbed client; no browser.
import { describe, it, expect, vi } from 'vitest';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

vi.mock('@app/lib/aiProxy', () => ({
  isAiProxyConfigured: () => true,
  receiptReadAvailable: () => Promise.resolve(true),
  parseReceiptPhoto: () => Promise.reject(new Error('not used')),
}));

const { default: ReceiptSheet } = await import('../src/ReceiptSheet.jsx');

const noop = () => {};
const draft = (over) => ({ open: true, key: 'k', from: 'run', store: 'Butcher', lineIds: [], total: '', notOn: false, not: '', receiptId: null, ...over });
const render = (d) => renderToStaticMarkup(h(ReceiptSheet, { event: { id: 'e1' }, plan: { groups: [] }, draft: d, eventId: 'e1',
  onChange: noop, onSave: noop, onDone: noop, onCancel: noop }));

describe('a kept photo on a run with nothing checked off', () => {
  it('is empty of lines, and still shows the kept photo with Remove photo', () => {
    const html = render(draft({ photo: 'receipts/e1/a.jpg', photoSaved: 'receipts/e1/a.jpg' }));
    expect(html).toContain('data-rs-empty');                 // nothing to share a total across
    expect(html).toContain('data-rs-photo-kept');
    expect(html).toContain('Kept with this receipt');
    expect(html).toContain('data-rs-photo-remove');
    expect(html).toContain('data-rs-thumb');
  });
  it('without a photo there is nothing to show on an empty run', () => {
    const html = render(draft({}));
    expect(html).toContain('data-rs-empty');
    expect(html).not.toContain('data-rs-photo');
  });
});

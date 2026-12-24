// ─── THE KEPT-OPEN QUESTION SHOWS IN THE DEPTH LOOK (Opus review M4 + round 2, 12/24/2026) ────────
// NeuCalls reads the hold: a call with no pick gets ONE lit key ("Not sure yet") and its row says the host
// was not sure. VendorsPartPage says "Check with <venue> before you book." on the caterer while the
// venue question is held. Rendered to static markup; no jsdom.
import { describe, it, expect, beforeAll } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { createElement as h } from 'react';
import NeuCalls from '../src/NeuCalls.jsx';
import VendorsPartPage from '../src/VendorsPartPage.jsx';
import { buildVendorPlan } from '@app/lib/vendorPlan';
import { localISO, getToday } from '@app/lib/dates';

const two = [{ value: 'a', label: 'Yes' }, { value: 'b', label: 'No' }];
const row = { id: 'who_pays', label: 'Who pays?', ask: 'Who pays?', status: 'open' };
const card = (nd, isHeld) => renderToStaticMarkup(h(NeuCalls, {
  list: [row], settled: [], leadRow: row, selRow: null, onSel: () => {}, engineLead: null,
  ndFor: () => nd, a: { decide: () => {}, hold: () => {}, isHeld: () => isHeld }, openCall: () => () => {},
}));

describe('NeuCalls reads the hold', () => {
  it('a call with no pick lights "Not sure yet" (kind hold) and its row says "You weren’t sure yet." once held', () => {
    const html = card({ id: 'who_pays', options: two, proposed: null }, true);
    expect(html).toContain('Not sure yet');
    expect(html).toContain('data-pick-kind="hold"');
    expect(html).toContain('You weren’t sure yet.');
  });
  it('with a pick it keeps "Go with our pick" and no hold key', () => {
    const html = card({ id: 'who_pays', options: two, proposed: { value: 'a', why: 'Because' } }, false);
    expect(html).toContain('Go with our pick');
    expect(html).not.toContain('data-pick-kind');
    expect(html).not.toContain('You weren’t sure yet.');
  });
});

describe('the caterer line on the hiring page', () => {
  const day = (n) => localISO(getToday(Date.now() + n * 86400000));
  const ev = { id: 'e1', type: 'Wedding', name: 'W', date: day(200), guestCount: 150, guestEstimate: 150, totalBudget: 40000, venue: 'The Hall', vendors: [], guests: [], timeline: [], budget: [] };
  const page = (event) => {
    globalThis.window = { location: { search: '?neu=1' } };
    const a = { vendorPlan: buildVendorPlan(event), vendorDiy: {}, openVendor: () => {}, isHeld: () => false };
    return renderToStaticMarkup(h(VendorsPartPage, { event, engine: null, a, common: { nav: () => null } }));
  };
  it('says "Check with The Hall before you book." while the venue question is held', () => {
    expect(page({ ...ev, callHolds: { venue: day(100) } })).toContain('Check with The Hall before you book.');
  });
  it('says nothing without the hold', () => {
    expect(page(ev)).not.toContain('before you book.');
  });
});

describe('the shell queue drops a held foundational blocker', () => {
  it('builds the blocker part of queueRanked through unheldActions', async () => {
    const { readFileSync } = await import('node:fs');
    const src = readFileSync(new URL('../src/HostShellV2.jsx', import.meta.url), 'utf8');
    expect(src).toContain('...unheldActions(unsettledActions(blockerDecisions, event), event),');
  });
});

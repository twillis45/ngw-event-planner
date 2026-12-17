// @vitest-environment jsdom
// ─── NO GUEST, HELPER, FAMILY OR VENDOR PAGE NAMES THE HOST BY AN ADDRESS ────
// nye25 root H (12/16/2026): hostNameFor / host_name_for skip an address and
// take the next real source. A scorer found raw reads of the host line on the
// pages that open for someone who is not the host: InviteV2 (and the two
// widgets it feeds), HelperLinkV2, FamilyViewV2, VendorBriefV2, EventHashtag
// and the "+ Hosted by" socket. Each page below is RENDERED with an event whose
// hostName and hostNames are the host's account address, and the address must
// appear nowhere on it. With a real name on the next source, that name shows.
// The server half is backend/tests/test_the_public_payloads_never_carry_an_address.py.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';

// InviteV2 and the shell it imports take seconds to load the first time, and longer when the suite runs in parallel.
vi.setConfig({ testTimeout: 60000, hookTimeout: 60000 });
const ADDR = 'host.person@example.com';
let invitePayload; let helperPayload; let familyPlan; let vendorPayload;

vi.mock('@app/lib/api/rsvp', async (orig) => ({
  ...(await orig()),
  isRsvpApiConfigured: () => true,
  checkRsvpCapability: async () => ({ ready: true }),
  fetchMyRsvp: async () => null,
  flushRsvpOutbox: async () => {},
  fetchPublicInvite: vi.fn(async () => invitePayload),
}));
vi.mock('@app/lib/api/helperLink', async (orig) => ({
  ...(await orig()),
  isHelperLinkApiConfigured: () => true,
  fetchPublicHelperLink: vi.fn(async () => helperPayload),
}));
vi.mock('@app/lib/api/familyView', async (orig) => ({
  ...(await orig()),
  isFamilyViewConfigured: () => true,
  fetchFamilyPlan: vi.fn(async () => ({ ok: true, plan: familyPlan })),
}));
vi.mock('@app/lib/api/vendorBrief', async (orig) => ({
  ...(await orig()),
  isVendorBriefApiConfigured: () => true,
  looksLikeBriefCode: () => true,
  fetchPublicVendorBrief: vi.fn(async () => vendorPayload),
}));

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
let root; let box;
const settle = async (until) => {
  for (let i = 0; i < 60 && !until(); i++) await act(async () => { await new Promise((r) => setTimeout(r, 50)); });
};
const mount = async (el, ready) => {
  box = document.createElement('div'); document.body.appendChild(box); root = createRoot(box);
  await act(async () => { root.render(el); });
  await settle(() => !/Loading/.test(box.textContent) && ready(box));
  return box;
};
beforeEach(() => { localStorage.clear(); window.history.replaceState({}, '', '/'); });
afterEach(() => { if (root) { act(() => root.unmount()); box.remove(); root = null; } });

const TOKEN = 'abcdefghijklmnopqrstuvwx';
const INVITE = { id: 'srv1', name: 'Ryan’s 50th', type: 'Birthday', date: '2027-03-06', startTime: '18:00', venue: 'Our place', venueKind: 'home', venueAddress: '1234 Long Example Street', venueCity: 'Annapolis', venueState: 'MD', venueZip: '21401', guest: { id: 'g1', name: 'Maggie Adams' } };

describe('the guest invite', () => {
  const open = async (over) => {
    invitePayload = { ...INVITE, ...over };
    window.history.replaceState({}, '', '/?rsvp=ABC123&g=' + TOKEN);   // her own link: the server's payload
    const { default: InviteV2 } = await import('../src/InviteV2.jsx');
    return mount(React.createElement(InviteV2, { code: 'ABC123' }), (b) => /Ryan/.test(b.textContent));
  };
  for (const layout of ['classic', 'glance']) {
    it(`${layout}: hostNames only an address reads no "Hosted by" and no address`, async () => {
      const b = await open({ inviteLayout: layout, hostNames: ADDR });
      expect(b.textContent).toMatch(/Ryan/);
      expect(b.textContent).not.toContain(ADDR);
      expect(b.textContent).not.toMatch(/Hosted by/);
    });
    it(`${layout}: hostName and hostNames both an address read neither`, async () => {
      const b = await open({ inviteLayout: layout, hostName: ADDR, hostNames: ADDR });
      expect(b.textContent).not.toContain(ADDR);
      expect(b.textContent).not.toMatch(/Hosted by/);
    });
    it(`${layout}: an address first, a name second: the name is the host`, async () => {
      const b = await open({ inviteLayout: layout, hostName: ADDR, hostNames: 'Rosa Diaz' });
      expect(b.textContent).not.toContain(ADDR);
      expect(b.textContent).toContain('Rosa Diaz');
    });
  }
  it('the update and ask widgets are told no address either (their copy says "Ask <first name>")', async () => {
    const b = await open({ hostNames: ADDR });
    // GuestUpdatesV2 and GuestAskV2 mount for a code with no preview; neither may print the address.
    expect(b.innerHTML).not.toContain(ADDR);
    expect(b.innerHTML).not.toContain('host.person');
  });
  it('the host’s preview of her own invite is held to the same rule', async () => {
    const { default: InviteV2 } = await import('../src/InviteV2.jsx');
    const b = await mount(React.createElement(InviteV2, { code: 'ABC123', preview: { ...INVITE, hostName: ADDR, hostNames: ADDR, rsvpCode: 'ABC123' } }),
      (x) => /Ryan/.test(x.textContent));
    expect(b.textContent).not.toContain(ADDR);
    expect(b.textContent).not.toMatch(/Hosted by/);
  });
});

describe('the helper page', () => {
  const open = async (over) => {
    helperPayload = { eventName: 'Ryan’s 50th', eventDate: '2027-03-06', helperName: 'Jordan Lee', jobs: [{ label: 'Bring the stuffing' }], ...over };
    const { default: HelperLinkV2 } = await import('../src/HelperLinkV2.jsx');
    return mount(React.createElement(HelperLinkV2, { code: 'HELPERCODE1234567890' }), (b) => /stuffing/.test(b.textContent));
  };
  it('an address as the host reads "From the host", never the address', async () => {
    const b = await open({ hostName: ADDR, hostNames: ADDR });
    expect(b.innerHTML).not.toContain(ADDR);
    expect(b.textContent).toContain('From the host');
    expect(b.textContent).not.toMatch(/From host\./);
  });
  it('an address first, a name second: the name is the host', async () => {
    const b = await open({ hostName: ADDR, hostNames: 'Rosa Diaz' });
    expect(b.innerHTML).not.toContain(ADDR);
    expect(b.textContent).toContain('From Rosa Diaz');
  });
});

describe('the family page', () => {
  const open = async (over) => {
    familyPlan = { name: 'Ryan’s 50th', date: '2027-03-06', ...over };
    const { default: FamilyViewV2 } = await import('../src/FamilyViewV2.jsx');
    return mount(React.createElement(FamilyViewV2, { code: 'FAMILYCODE123456789012345' }), (b) => /View only/.test(b.textContent));
  };
  it('an address as the host reads "the host", never the address', async () => {
    const b = await open({ hostName: ADDR, hostNames: ADDR });
    expect(b.innerHTML).not.toContain(ADDR);
    expect(b.textContent).toContain('View only — the host keeps the plan');
  });
  it('an address first, a name second: the name is the host', async () => {
    const b = await open({ hostName: ADDR, hostNames: 'Rosa Diaz' });
    expect(b.innerHTML).not.toContain(ADDR);
    expect(b.textContent).toContain('View only — Rosa Diaz keeps the plan');
  });
});

describe('the vendor brief', () => {
  const open = async (over) => {
    vendorPayload = { vendorName: 'Demo DJ', name: 'Ryan’s 50th', eventName: 'Ryan’s 50th', date: '2027-03-06', category: 'dj', ...over };
    const { default: VendorBriefV2 } = await import('../src/VendorBriefV2.jsx');
    return mount(React.createElement(VendorBriefV2, { token: 'VENDORCODE123456789012' }), (b) => /The details/.test(b.textContent));
  };
  it('an address as the host reads "From the host" and names no day-of contact', async () => {
    const b = await open({ hostName: ADDR, plannerName: ADDR });
    expect(b.innerHTML).not.toContain(ADDR);
    expect(b.textContent).toContain('From the host');
    expect(b.textContent).not.toMatch(/Day-of contact/);
  });
  it('an address on the host line, a name on the planner line: the name is the sender', async () => {
    const b = await open({ hostName: ADDR, plannerName: 'Rosa Diaz' });
    expect(b.innerHTML).not.toContain(ADDR);
    expect(b.textContent).toContain('From Rosa Diaz');
  });
});

describe('the host pieces the guest pages share', () => {
  it('the hashtag screen offers "from the honoree" on a real name only, never reads the address', async () => {
    const { default: EventHashtag } = await import('../src/EventHashtag.jsx');
    const b = await mount(React.createElement(EventHashtag, { event: { id: 'e1', type: 'Birthday', name: 'Party', date: '2027-03-06', hostName: ADDR, hostNames: ADDR }, onSet: () => {} }), () => true);
    expect(b.innerHTML).not.toContain(ADDR);
  });
  it('"+ Hosted by" is offered when the only host line is an address (the page would print nothing)', async () => {
    const { inviteSockets } = await import('../src/inviteSockets.js');
    const keys = (ev) => inviteSockets({ name: 'X', date: '2027-03-06', ...ev }).map((s) => s.k);
    expect(keys({ hostName: ADDR, hostNames: ADDR })).toContain('who');
    expect(keys({ hostName: ADDR, hostNames: 'Rosa Diaz' })).not.toContain('who');
  });
});

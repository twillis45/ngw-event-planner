// ─── A CLICK ON AN ITEM LANDS ON THE ITEM (owner, 12/18/2026) ──────────────────────────────────────────────────
// "When an item referenced on Next step is clicked, it should take you to the actual item or field where you can make the change and
// take the action." The pure half: the Calendar's money, reply-by and vendor-promise rows carry the route Next step uses for the same
// thing, the resolver honors the vendor-add field, and the Hiring label names Hiring. The click half is e2e/clicksLandOnTheItem.spec.mjs.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { resolveRoute } from '@app/lib/routeResolver';
import { landingSelectors, landingKey } from '../src/landingTargets.js';
import { calendarItems } from '@app/lib/planCalendar';
import { STEP_TARGETS, firstUndoneVendorRoute } from '@app/lib/stepTarget';
import { checklistRouteFor } from '@app/lib/taskRoute';

const read = (f) => fs.readFileSync(path.join(__dirname, '..', 'src', f), 'utf8');
const NOW = new Date('2026-12-18T10:00:00');
const iso = (n) => { const d = new Date('2026-12-18T12:00:00'); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const EV = {
  id: 'cl-money', name: 'Mara turns 40', type: 'Birthday', date: iso(12), createdAt: iso(-60) + 'T14:00:00.000Z', guestMode: 'list', guestEstimate: 12, timeline: [], budget: [],
  rsvpDeadline: iso(-2), invitesSentAt: iso(-10) + 'T10:00:00.000Z',
  guests: [{ id: 'g1', name: 'Ana Ruiz', rsvp: 'Yes', invitedAt: iso(-10) }, { id: 'g2', name: 'Ben Cole', rsvp: '', invitedAt: iso(-10) }],
  vendors: [
    { id: 'v-cake', name: 'Sweet Cakes', category: 'Cake', status: 'Confirmed', cost: 600, depositAmt: 200, depositPaid: false, depositDueDate: iso(3) },
    { id: 'v-dj', name: 'DJ Marlo', category: 'DJ', status: 'Confirmed', cost: 900, depositAmt: 300, depositPaid: true, payDueDate: iso(-2), balancePaid: false },
  ],
};
const rowsOf = (ev) => calendarItems(ev, NOW).items;

describe('the Calendar rows that are money, replies or a vendor carry where they are done', () => {
  it('a deposit and a balance route to the vendor’s payment section, the Next step money route', () => {
    const items = rowsOf(EV);
    const dep = items.find((i) => i.id === 'deposit-v-cake');
    const bal = items.find((i) => i.id === 'balance-v-dj');
    expect(dep.route).toEqual({ tab: 'Vendors', vendorId: 'v-cake', vendorSection: 'payment' });
    expect(bal.route).toEqual({ tab: 'Vendors', vendorId: 'v-dj', vendorSection: 'payment' });
    expect(resolveRoute(dep.route)).toMatchObject({ kind: 'vendors', focus: 'v-cake', vendorSection: 'payment' });
  });
  it('the reply-by row routes to the nudge once the invites went out', () => {
    const r = rowsOf(EV).find((i) => i.id === 'replies');
    expect(r.route).toEqual({ tab: 'Guests', focusField: 'rsvp-nudge' });
    expect(resolveRoute(r.route)).toEqual({ kind: 'guests', focus: 'nudge' });
  });
  it('every row that says it is money, replies or a vendor has a route the resolver can open', () => {
    const acting = rowsOf(EV).filter((i) => ['replies', 'vendor'].includes(i.kind) || /^(deposit|balance)-/.test(String(i.id)));
    expect(acting.length).toBeGreaterThanOrEqual(3);
    for (const i of acting) expect(resolveRoute(i.route), i.id + ' has no route').not.toBeNull();
  });
});

describe('the resolver honors the vendor-add field, and the Hiring page has a control for it', () => {
  it('"Book the DJ" with nobody hired resolves to Hiring on its add field, not the bare list', () => {
    const route = firstUndoneVendorRoute({ vendors: [] });
    expect(route).toEqual({ tab: 'Vendors', focusField: 'vendor-add' });
    const r = resolveRoute(route);
    expect(r).toMatchObject({ kind: 'vendors', focus: null, field: 'vendor-add' });
    expect(landingKey(r)).toBe('vendors:vendor-add');
    expect(landingSelectors(r)).toEqual(expect.arrayContaining([expect.stringContaining('data-hr-hire')]));
  });
  it('a vendor on the list still lands on that vendor, with no field', () => {
    const r = resolveRoute({ tab: 'Vendors', vendorId: 'v1' });
    expect(r).toEqual({ kind: 'vendors', focus: 'v1', vendorSection: null });
    expect(landingSelectors(r)).toBeNull();
  });
  it('a Budget route already has its landing control (the total), whatever focus it carries', () => {
    expect(landingSelectors(resolveRoute({ tab: 'Budget' }))).toBeTruthy();
  });
  it('the Hiring page marks the control the landing names', () => {
    expect(fs.readFileSync(path.join(__dirname, '..', 'src', 'NeuHiring.jsx'), 'utf8')).toContain('data-hr-hire');
  });
});

describe('the checklist target that opens Hiring names Hiring', () => {
  it('"Line them up" is gone; the label says where it goes', () => {
    expect(STEP_TARGETS.vendors.label).toBe('Open hiring');
    const hit = checklistRouteFor('x', { taskId: 't_bookdj', target: 'vendors' }, { id: 'e', type: 'Day Party', vendors: [] });
    expect(hit.label).toBe('Open hiring');
  });
});

describe('every opener goes through the one door (routeSheet), by the source', () => {
  const H = read('HostShellV2.jsx');
  it('the part page engine rows open through routeSheet, keeping Back', () => {
    const at = H.indexOf('const openAction = (a) => () => {');
    const body = H.slice(at, at + 700);
    expect(body).toContain('routeSheet(');
    expect(body).not.toContain('setSheet({ ...res');
  });
  it('the Calendar opens the checklist at the step, through routeSheet', () => {
    expect(H).not.toContain("onOpenChecklist={() => setSheet({ kind: 'tasks' })}");
    expect(H).toMatch(/<CalendarSheet [^]*?onOpenChecklist=\{\([^)]*\) => routeSheet\(/);
  });
  it('the calm entry rows open their item through the board’s own opener', () => {
    const C = read('NeuCalmEntry.jsx');
    expect(C).toContain('onOpenItem');
    expect(C).not.toMatch(/className="neu-calm-row[^>]*onClick=\{onOpen\}/);
    expect(C).not.toMatch(/className="neu-calm-lead" onClick=\{onOpen\}/);
  });
});

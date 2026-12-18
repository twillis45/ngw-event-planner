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
import { checklistRouteFor, stepRoute, actionRoute } from '@app/lib/taskRoute';
import { stepTargetFor } from '@app/lib/stepTarget';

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
  it('a reply-by row before any invite went out names no guest the resolver would ignore: it opens the guest list', () => {
    const ev = { ...EV, invitesSentAt: null, guests: EV.guests.map((g) => ({ ...g, invitedAt: null })) };
    const r = rowsOf(ev).find((i) => i.id === 'replies');
    expect(r.route).toEqual({ tab: 'Guests' });
    expect(resolveRoute(r.route)).toEqual({ kind: 'guests', focus: null });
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
  it('a role named on the add route is carried, and its Hire key is the first thing the landing looks for', () => {
    const r = resolveRoute({ tab: 'Vendors', focusField: 'vendor-add', vendorRole: 'DJ' });
    expect(r).toMatchObject({ kind: 'vendors', focus: null, field: 'vendor-add', role: 'DJ' });
    const sel = landingSelectors(r);
    expect(sel[0]).toBe('[data-hr-role="DJ"] [data-hr-hire]');
    expect(sel.length).toBeGreaterThan(1);   // and the first open role is the fallback
  });
  it('a vendor that exists still lands on that vendor, and the role is not consulted', () => {
    const r = resolveRoute({ tab: 'Vendors', vendorId: 'v1', vendorRole: 'DJ' });
    expect(r).toEqual({ kind: 'vendors', focus: 'v1', vendorSection: null });
  });
  it('the Hiring page marks each role row with the same attribute the landing names', () => {
    const N = fs.readFileSync(path.join(__dirname, '..', 'src', 'NeuHiring.jsx'), 'utf8');
    expect(N).toContain('data-hr-role={r.category}');
    expect(N).toMatch(/<button[^>]*className="neu-hr-key" data-hr-hire /);
  });
});

describe('a step that is one hire opens Hiring on that role (by the step id, never its words)', () => {
  const COOK = { id: 'cl-cook', name: 'Cookout', type: 'The Cookout', date: iso(10), vendors: [], timeline: [] };
  const DAYP = { id: 'cl-dp', name: 'Day party', type: 'Day Party', date: iso(10), vendors: [], timeline: [] };
  it('Book the DJ names the DJ role on both playbooks that have the step, from the checklist and from the board', () => {
    const want = { tab: 'Vendors', focusField: 'vendor-add', vendorRole: 'DJ' };
    expect(stepRoute(COOK, 'pbt-cl-cook-t_music')).toEqual(want);
    expect(stepRoute(DAYP, 'pbt-cl-dp-t_bookdj')).toEqual(want);
    expect(actionRoute(DAYP, { taskId: 'pbt-cl-dp-t_bookdj' })).toEqual(want);
    expect(checklistRouteFor('x', { taskId: 'pbt-cl-dp-t_bookdj' }, DAYP).route).toEqual(want);
  });
  it('the Coming up rows build their route through the same builder (stepTargetFor), so they name the role too', () => {
    expect(stepTargetFor(COOK, { id: 'pbt-cl-cook-t_music' }).route).toEqual({ tab: 'Vendors', focusField: 'vendor-add', vendorRole: 'DJ' });
    expect(stepTargetFor(DAYP, { id: 'pbt-cl-dp-t_bookdj' }).route).toEqual({ tab: 'Vendors', focusField: 'vendor-add', vendorRole: 'DJ' });
    expect(read('HostShellV2.jsx')).toMatch(/const st = u\.taskId \? stepTargetFor\(event, \{ id: u\.taskId \}\)/);
  });
  it('another step that opens Hiring keeps the first-open-role landing, with no role', () => {
    const r = stepRoute(DAYP, 'pbt-cl-dp-t_food');
    expect(r.vendorRole).toBeUndefined();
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
  it('the calm entry rows open their item through the shell’s one opener, and that opener only navigates', () => {
    const C = read('NeuCalmEntry.jsx');
    expect(C).toContain('onOpenItem');
    expect(C).not.toMatch(/className="neu-calm-row[^>]*onClick=\{onOpen\}/);
    expect(H).toContain('onOpenItem={(item) => { closeCalm(); item.go(); }}');
    expect(H).toContain('go: calmGo(queue[0], 0)');
    expect(H).toMatch(/\{ go: calmGo\(a, i \+ 1\)/);
    const at = H.indexOf('const openQueueItem = ');
    const body = H.slice(at, H.indexOf('const calmGo = ', at));
    for (const settles of ['onCta(', 'writeVendor(', 'setVendorStatus(', 'patchEvent(']) expect(body, 'a queue row must never settle: ' + settles).not.toContain(settles);
    expect(body).toContain('routeSheet(');
  });
  it('Enter on a focused row is that row’s own click: the overlay’s key listener leaves a focused button alone', () => {
    expect(read('NeuCalmEntry.jsx')).toMatch(/e\.key === 'Enter' && !\(e\.target && e\.target\.closest && e\.target\.closest\('button, a'\)\)/);
  });
});

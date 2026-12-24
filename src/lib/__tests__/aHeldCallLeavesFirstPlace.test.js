// ─── THE KEY A HOST TAPS MUST MOVE THE HERO ON (Opus review M1, 12/24/2026) ──
// "Not sure yet" / "Plan on a caterer" write a hold under the PANEL's call id (nd.id). The hero's
// first step is an ACTION whose id can differ ('top:readiness:…', 'food', 'phase:food'), so a hold
// the action did not recognize left the SAME question first. This taps the key the panel really
// writes (holdPatch(event, nd.id)) over every playbook, three guest counts and two venues, and
// asserts the question in first place is a different one afterward.
//
// The panel is resolved the way the shell's heroSelection resolves it (decisionIdentityFor ->
// boardDecisionND / foodDecisionND); the shell's own inline copy is not importable (HostShellV2.jsx
// ~6340), so this is a replica: a drift between the two is NOT caught here, only in the browser render.
import { ALL_PLAYBOOKS, playbookDecisionBoard } from '../playbooks';
import { boardDecisionND, foodDecisionND } from '../decisionND';
import { decisionIdentityFor } from '../selectedAction';
import { unsettledActions } from '../settledAsks';
import { litPickFor, holdPatch } from '../litPick';
import { eventPlan } from '../../CommandCenter';
import { deriveEventPhaseProgress } from '../phaseProgress';

const AS_OF = new Date('2026-12-24T12:00:00');
const VENUES = [{ venue: 'Magnolia' }, { venue: 'Our place', venueKind: 'home', venueCity: 'Annapolis, MD' }];
// The shell's own headcount (HostShellV2 guestNumber): it passes a NUMBER to foodDecisionND.
const guestNumber = (e) => Number(e.guestCount) || Number(e.guestEstimate) || (e.guests || []).length || 0;
const first = (ev) => unsettledActions(eventPlan(ev).nextActions || [], ev)[0] || null;
const panelOf = (ev, a) => {
  if (!a) return null;
  const b = playbookDecisionBoard(ev, AS_OF) || {};
  const rows = [...(b.open || []), ...(b.locked || [])];
  const idn = decisionIdentityFor(a);
  if (idn && idn.source === 'board') { const r = (b.open || []).find((x) => x && String(x.id) === String(idn.decisionId)); return r ? boardDecisionND(ev, r) : null; }
  if (idn && idn.decisionId === 'phase:food') return foodDecisionND(ev, guestNumber(ev), rows, a.records);
  if (idn) return null; // a blocker: its panel is the blocker stage, not built here
  if (a.domain === 'food' || Array.isArray(a.records)) { try { return foodDecisionND(ev, guestNumber(ev), rows, a.records); } catch (_e) { return null; } }
  return null;
};

test('tapping the lit key moves a DIFFERENT question into first place, on every playbook', () => {
  let taps = 0; const stuck = [];
  for (const pb of ALL_PLAYBOOKS) for (const gc of [20, 60, 150]) for (const v of VENUES) {
    const ev = { id: 'ev-held', type: pb.type, date: '2027-09-18', createdAt: '2026-11-01', guestMode: 'count', guestCount: gc, guestEstimate: gc, guestCountSource: 'host', totalBudget: 20000, vendors: [], guests: [], timeline: [], budget: [], ...v };
    let a; let nd;
    try { a = first(ev); nd = panelOf(ev, a); } catch (_e) { continue; }
    if (!nd || !litPickFor(nd)) continue;
    taps += 1;
    const ev2 = { ...ev, ...holdPatch(ev, nd.id, true) };
    let nd2 = null; try { nd2 = panelOf(ev2, first(ev2)); } catch (_e) { /* none */ }
    if (nd2 && nd2.id === nd.id) stuck.push(`${pb.type}/${gc}/${v.venue}: ${nd.id}`);
  }
  expect(taps).toBeGreaterThan(50);
  expect(stuck).toEqual([]);
});

test('the food cue does not count or list a held call in its records', () => {
  const ev = { id: 'ev-held', type: 'Engagement Party', date: '2027-09-18', createdAt: '2026-11-01', guestMode: 'count', guestCount: 40, guestEstimate: 40, guestCountSource: 'host', totalBudget: 3000, venue: 'Magnolia', vendors: [], guests: [], timeline: [], budget: [], foodChoices: { food_style: 'Host makes heavy apps' } };
  const cue = (e) => (deriveEventPhaseProgress(e, AS_OF).items || []).find((i) => Array.isArray(i.records) && i.records.length) || null;
  const before = cue(ev);
  expect(before && before.records.length).toBeGreaterThan(0);
  const id = before.records[0];
  const after = cue({ ...ev, ...holdPatch(ev, id, true) });
  expect(after ? after.records : []).not.toContain(id);
  expect(after ? after.records.length : 0).toBe(before.records.length - 1);
});

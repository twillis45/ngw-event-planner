// ─── THE INVITE IS NOT THE NEXT STEP WHILE IT CANNOT GO OUT (owner report 12/24/2026 7:32 PM) ───
// "Send invitation is out of place before certain confirmations." New Year's Eve, 7 days out: Next step led with
// "Send the invitation…" while inviteGaps(event) (the one check the invite sheet holds Send behind, owner 11/19/2026)
// was non-empty: the event was still the bare type name (placeholder) and had no findable street address.
// Relationship asserted, not a pinned list: for EVERY playbook, a Next step that is the invite send must have no invite gaps.
import { eventPlan } from '../../CommandCenter';
import { buildExperienceContext } from '../experienceContext';
import { ALL_PLAYBOOKS, playbookChecklist } from '../playbooks';
import { inviteGaps } from '../inviteGaps';
import { stepTargetKey } from '../stepTarget';
import { actionIsLate } from '../actionReason';
import { severeBlocker } from '../eventOrientation';
import { useFrozenClock } from '../../testUtils/frozenClock';

useFrozenClock('2026-12-24T19:32:00');

const answered = (pb) => Object.fromEntries((pb.decisions || []).map((d) => [d.id, d.default || (d.options && d.options[0])]));
const seed = (pb) => {
  const ev = { id: 'inv', name: pb.type, type: pb.type, date: '2026-12-31', guestMode: 'count', guestEstimate: 15, guestCountSource: 'host', guests: [],
    venue: 'Home', venueKind: 'home', venueCity: 'Austin, TX', startTime: '18:00', startTimeSource: 'host', totalBudget: 400, budget: [], vendors: [],
    createdAt: '2026-12-24', foodChoices: answered(pb) };
  const rows = playbookChecklist(ev) || [];
  return { ...ev, timeline: rows.map((r) => ({ id: r.id, task: r.task, leadDays: r.leadDays, week: r.week, category: r.category, done: false })) };
};
const SENDS = ['invite', 'share-invite'];
const heroSendTarget = (ev) => {
  const hero = ((eventPlan(ev, buildExperienceContext(ev, null, 1)) || {}).nextActions || [])[0];
  const row = hero && ev.timeline.find((t) => hero.title && hero.title.replace(/\.$/, '') === t.task);
  return row ? stepTargetKey(ev, row) : null;
};

test('no playbook leads with the invite send while the invite has gaps', () => {
  const offenders = ALL_PLAYBOOKS.map(seed).filter((ev) => SENDS.includes(heroSendTarget(ev)) && inviteGaps(ev).length > 0).map((ev) => ev.type + ' [' + inviteGaps(ev).join('+') + ']');
  expect(offenders).toEqual([]);
});

// ─── THE GRID: every playbook x made today / long ago x 4, 7, 21 days out x each gap (spec A, 12/24/2026) ───
// Two tiers lead with the invite: the compression tier (a plan made late, its step due now) and the decision tier (a step that went late).
// Both pass decomposeSetComposite, so each is its own describe and each is red-proofed separately. The asked kind is what the hero DECLARES
// (askKind), read through the same helpers the shell reads (heroAskFor, editorKindFor), never the title's words.
import { heroAskFor } from '../heroAsk';
import { getActionReason } from '../actionReason';
import { editorKindFor, stepRowIdOf } from '../heroEditor';

const addDays = (iso, n) => { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); const p = (x) => String(x).padStart(2, '0'); return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); };
const TODAY = '2026-12-24';
const MADE = { today: TODAY, 'long ago': '2026-09-01' };
const DAYS = [4, 7, 21];
// Each gap opens ONE inviteGaps key on a plan that is otherwise complete, and names what the hero must ask (heroAskFor's words come from ASK_KINDS).
const GAPS = {
  name: { open: (ev) => ({ ...ev, name: ev.type }), kinds: ['name'], editor: 'name' },
  address: { open: (ev) => ({ ...ev, venueAddress: '', venueStreet: '' }), kinds: ['street-address'], editor: 'venue' },
  place: { open: (ev) => ({ ...ev, venue: '', venueKind: undefined, venueCity: '', venueAddress: '', venueStreet: '', venueConfirmed: false }), kinds: ['location', 'venue-kind', 'venue-kind-trip', 'town'], editor: 'venue' },
  time: { open: (ev) => ({ ...ev, startTimeSource: 'derived' }), kinds: ['start-time'], editor: 'date' },
  date: { open: (ev) => ({ ...ev, date: '' }), kinds: ['date'], editor: 'date' },
};
const complete = (pb, made, days) => {
  const ev = seed(pb);
  const date = addDays(TODAY, days);
  const base = { ...ev, name: 'The Hendersons’ ' + pb.type, date, createdAt: MADE[made], venueAddress: '42 Elm Ct, Austin, TX 78701' };
  const rows = playbookChecklist(base) || [];
  return { ...base, timeline: rows.map((r) => ({ id: r.id, task: r.task, leadDays: r.leadDays, week: r.week, category: r.category, done: false })) };
};
const heroOf = (ev) => ((eventPlan(ev, buildExperienceContext(ev, null, 1)) || {}).nextActions || [])[0];

Object.keys(MADE).forEach((made) => {
  describe('the invite waits on its gaps: plan made ' + made, () => {
    // Built inside each test: the frozen clock exists only there (a cell built at collection time reads the real day).
    const gridCells = () => {
      const cells = [];
      ALL_PLAYBOOKS.forEach((pb) => DAYS.forEach((days) => {
        const ev = complete(pb, made, days);
        cells.push({ pb, days, ev, leads: SENDS.includes(heroSendTarget(ev)) });
      }));
      return cells;
    };
    test('a gap-free invite still leads somewhere on the grid (the guard is not vacuous)', () => {
      expect(gridCells().filter((c) => c.leads && inviteGaps(c.ev).length === 0).length).toBeGreaterThan(0);
    });
    Object.entries(GAPS).forEach(([gap, g]) => {
      test('gap "' + gap + '": where the finished invite leads, the plan asks that gap instead, and the invite never leads', () => {
        const wrong = [];
        gridCells().forEach(({ pb, days, ev, leads }) => {
          const open = g.open(ev);
          if (inviteGaps(open)[0] !== gap) { wrong.push(pb.type + '/' + days + ': gap "' + gap + '" did not open first: ' + inviteGaps(open).join('+')); return; }
          const hero = heroOf(open);
          if (hero && SENDS.includes(heroSendTarget(open))) wrong.push(pb.type + '/' + days + ': the invite leads with gap ' + gap);
          // The gap's own ask, or a checklist step that is itself that gap's work (a late "Pick the date and time" step opens the same date editor).
          if (leads && !(hero && (g.kinds.includes(hero.askKind) || !!stepRowIdOf(hero)) && editorKindFor(hero, open) === g.editor)) wrong.push(pb.type + '/' + days + ': asked ' + (hero && hero.askKind) + '/' + (hero && editorKindFor(hero, open)));
        });
        expect(wrong).toEqual([]);
      });
    });
    // THE GAP ASK KEEPS THE INVITE'S PLACE, NOT ITS LATENESS (owner 12/24/2026, renders: "Name your event." carried "14 days late").
    // The ranking reads the step's lead and due days, so the ask keeps them; what the host READS says nothing about days late.
    Object.entries(GAPS).forEach(([gap, g]) => {
      test('gap "' + gap + '": the ask holds the finished invite\'s place (same due days) and prints no lateness', () => {
        const wrong = [];
        let compared = 0;
        gridCells().forEach(({ pb, days, ev, leads }) => {
          if (!leads) return;
          const open = g.open(ev);
          const hero = heroOf(open); const finished = heroOf(ev);
          if (!hero || !finished || stepRowIdOf(hero)) return;   // a checklist step that is itself the gap's work speaks as that step
          compared += 1;
          // A hero with no due days of its own (the place and date gaps are asked by the foundation rung) has nothing to hold or hide.
          const carriesDays = hero.dueInDays != null && Number.isFinite(Number(hero.dueInDays));
          if (carriesDays && hero.dueInDays !== finished.dueInDays) wrong.push(pb.type + '/' + days + ': ranking due days ' + hero.dueInDays + ' vs ' + finished.dueInDays);
          const r = getActionReason(hero, { event: open });
          if (r && /\blate\b|days? ago|\boverdue\b/i.test(r.text)) wrong.push(pb.type + '/' + days + ': reason says "' + r.text + '"');
          if (carriesDays && hero.dueIsRankOnly !== true) wrong.push(pb.type + '/' + days + ': the hero does not declare its due days rank-only');
        });
        expect(wrong).toEqual([]);
        expect(compared).toBeGreaterThan(0);
      });
    });
    test('the asks say the spec’s two new lines', () => {
      const ev = complete(ALL_PLAYBOOKS.find((p) => p.type === 'New Year’s Eve Party' || /New Year/.test(p.type)), made, 7);
      const named = GAPS.name.open(ev); const street = GAPS.address.open(ev);
      expect(heroAskFor(heroOf(named), named)).toBe('Name your event.');
      expect(heroAskFor(heroOf(street), street)).toBe('Add the street address.');
    });
  });
});

// Review 12/24/2026 (Opus, integrated tree): a gap ask holds the finished invite's due days ONLY to keep its place in the ranking.
// Nothing that counts or labels lateness may read them: the rail's "N late" (actionIsLate) and the orientation's severe blocker.
describe('a rank-only due date is never lateness', () => {
  const rankOnly = { id: 'gap', title: 'Name your event.', dueInDays: -14, dueIsRankOnly: true };
  test('actionIsLate says no for a rank-only ask and still says yes for the same days without the flag', () => {
    expect(actionIsLate({ ...rankOnly, dueIsRankOnly: false }, { timeline: [] }, new Date())).toBe(true);
    expect(actionIsLate(rankOnly, { timeline: [] }, new Date())).toBe(false);
  });
  test('severeBlocker does not call a rank-only lead overdue, and still does for a plain overdue lead', () => {
    expect(severeBlocker([{ ...rankOnly, dueIsRankOnly: false }])).toBeTruthy();
    expect(severeBlocker([rankOnly])).toBeNull();
  });
});

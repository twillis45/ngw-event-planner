// ─── A PLAN FOR TWO NEVER SAYS "EVERYONE" (owner review, 12/10/2026) ─────────────
// The Lisbon Couples Trip still carried five group wordings after the destination
// steps and the estimate were fixed: "Sort where everyone stays" (Then, in order),
// a created-timeline row "Where Everyone Stays", the sections "Who sits where" and
// "Space, seats & helpers", and the risk "Final headcount still not locked 3 days
// out". One declaration (`meta.audience: 'pair'`) already says the plan is for two;
// the shared readers below now read it (isPairEvent) and name no event type.
//   • sections:  no seating or space door for two (the checklist, calls and the
//     "Your days" door stay); the stay door says "where you are staying".
//   • stay words: ONE source (lib/stayWords) for the ask, the reveal stage, the door.
//   • risks: a count of two has nothing to lock, so the shared headcount risk stands down.
import { ALL_PLAYBOOKS, isPairEvent, playbookRisks } from '../playbooks';
import { sectionGroups, LODGING_LABEL, lodgingLabelFor } from '../sectionDirectory';
import { deriveEventPhaseProgress } from '../phaseProgress';
import { buildAssembleRevealStages } from '../assembleRevealEngines';
import { lodgingAsk } from '../lodgingIntel';
import { stayWords } from '../stayWords';
import { eventPlan } from '../../CommandCenter';

const NOW = new Date('2026-12-10T12:00:00');
const ev = (type, extra = {}) => ({ id: 'e1', type, name: 'x', date: '2027-10-10', endDate: '2027-10-13', guestMode: 'count', guestEstimate: 2, isDestination: true, venueCity: 'Lisbon', nights: 3, ...extra });
const doors = (e) => sectionGroups({ event: e, travel: { relevant: true }, crab: null, outdoor: false }).flatMap((g) => g.rows);
const GROUP_WORDS = /everyone|headcount|who sits where|space, seats/i;

describe('isPairEvent', () => {
  test('reads the playbook declaration, nothing else', () => {
    expect(isPairEvent(ev('Couples Trip'))).toBe(true);
    expect(isPairEvent(ev('Group Trip'))).toBe(false);
    expect(isPairEvent(ev('Wedding'))).toBe(false);
    expect(isPairEvent(null)).toBe(false);
    expect(isPairEvent({})).toBe(false);
    expect(ALL_PLAYBOOKS.filter((pb) => isPairEvent({ type: pb.type })).map((pb) => pb.type)).toEqual(['Couples Trip']);
  });
});

describe('the sections', () => {
  test('a plan for two has no seating or space door, and keeps the rest', () => {
    const ks = doors(ev('Couples Trip')).map((r) => r.k);
    expect(ks).not.toContain('seating');
    expect(ks).not.toContain('space');
    for (const k of ['venue', 'guests', 'food', 'budget', 'vendors', 'days', 'tasks', 'calendar', 'decisions', 'lodging']) expect(ks).toContain(k);
  });
  test('every other type keeps both doors', () => {
    for (const pb of ALL_PLAYBOOKS) {
      if (pb.type === 'Couples Trip') continue;
      const ks = doors(ev(pb.type)).map((r) => r.k);
      // 2d7882050 (12/12): a Group Trip is a trip, and its plan hides the seating door (who sits where is not its question).
      expect([pb.type, ks.includes('seating'), ks.includes('space')]).toEqual([pb.type, pb.type !== 'Group Trip', true]);
    }
  });
  test('the stay door says where you are staying for two, and keeps its group name for everyone else', () => {
    expect(doors(ev('Couples Trip')).find((r) => r.k === 'lodging').label).toBe('Travel & where you are staying');
    expect(lodgingLabelFor(ev('Couples Trip'))).toBe('Travel & where you are staying');
    expect(doors(ev('Group Trip')).find((r) => r.k === 'lodging').label).toBe(LODGING_LABEL);
    expect(LODGING_LABEL).toBe('Travel & where everyone stays');
  });
});

describe('the stay words, one source', () => {
  test('two people: you; a group: everyone', () => {
    expect(stayWords(true).ask).toBe('Sort where you are staying');
    expect(stayWords(false).ask).toBe('Sort where everyone stays');
    expect(stayWords(true).stage).toBe('Where You Are Staying');
    expect(stayWords(false).stage).toBe('Where Everyone Stays');
    expect(stayWords(true).why).not.toMatch(/everyone/i);
  });
  test('lodgingAsk reads it', () => {
    expect(lodgingAsk(ev('Couples Trip'), { pair: true })).toBe('Sort where you are staying');
    expect(lodgingAsk(ev('Couples Trip'))).toBe('Sort where everyone stays');
    expect(lodgingAsk(ev('Group Trip'))).toBe('Sort where everyone stays');
  });
  test('Then, in order, for a Couples Trip', () => {
    const p = deriveEventPhaseProgress(ev('Couples Trip'), NOW);
    const lod = p.items.find((i) => i.id === 'lodging');
    expect(lod.cueLabel).toBe('Sort where you are staying');
    expect(lod.ask).toBe('Sort where you are staying.');
    expect(JSON.stringify(p)).not.toMatch(/everyone stays/i);
  });
  test('Then, in order, for a Group Trip is unchanged', () => {
    const lod = deriveEventPhaseProgress(ev('Group Trip', { guestEstimate: 8 }), NOW).items.find((i) => i.id === 'lodging');
    expect(lod.cueLabel).toBe('Sort where everyone stays');
  });
  test('Then, in order, on Your plan (the queue the shell reads) says it the same way', () => {
    const lod = (type) => eventPlan(ev(type, { guestEstimate: 4 }), null).nextActions.find((a) => a.id === 'lodging');
    expect(lod('Couples Trip').title).toBe('Sort where you are staying.');
    expect(`${lod('Couples Trip').ask} ${lod('Couples Trip').consequence}`).not.toMatch(/everyone|group/i);
    expect(lod('Group Trip').title).toBe('Sort where everyone stays.');
    expect(lod('Group Trip').consequence).toMatch(/group rates/);
  });
  test('the created-timeline stage', () => {
    const stage = (type) => buildAssembleRevealStages(ev(type), null, {}, null).find((s) => s.key === 'lodging');
    expect(stage('Couples Trip').title).toBe('Where You Are Staying');
    expect(`${stage('Couples Trip').what} ${stage('Couples Trip').why}`).not.toMatch(/everyone/i);
    expect(stage('Group Trip').title).toBe('Where Everyone Stays');
  });
});

describe('the headcount risk', () => {
  test('a plan for two is not told to lock a headcount; the other risks stay', () => {
    const items = (playbookRisks(ev('Couples Trip')) || {}).items || [];
    expect(items.length).toBeGreaterThan(0);
    expect(JSON.stringify(items)).not.toMatch(/headcount/i);
  });
  test('a Group Trip still has it', () => {
    const items = (playbookRisks(ev('Group Trip', { guestEstimate: 8 })) || {}).items || [];
    expect(JSON.stringify(items)).toMatch(/who.s going is still not locked/i); // 9d011c5f5 (12/16): trips stop leaking party words, so "headcount" became "who’s going"
  });
});

test('nothing on a Couples Trip plan page names a group', () => {
  const e = ev('Couples Trip');
  const text = JSON.stringify([doors(e).map((r) => r.label), deriveEventPhaseProgress(e, NOW).items.map((i) => i.ask || i.cueLabel)]);
  expect(text).not.toMatch(GROUP_WORDS);
});

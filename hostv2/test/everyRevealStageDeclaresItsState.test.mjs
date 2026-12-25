// ─── EVERY STAGE ON "YOUR EVENT, STARTED" DECLARES ITS STATE (owner 12/24/2026 7:26 and 7:4x PM) ───
// "Can't read green well and I thought the in progress was in amber." The chip's look used to be GUESSED from the
// stage's words (a regex in HostShellV2 over "Ready" / "Needs" / "Awaiting"), and "Ready" is both a set budget and an
// unbought list. Now each stage carries `state` beside `status`, a STATUS key from statusLegend.js, and the screen reads
// only that. This walks every playbook's event through the four builders (identity, blocker, domain, risk) and checks
// the declaration and the two facts the spec fixed: a picked stay is open until it is booked, and the word is the legend's.
// Red-proof: delete one `state` in src/lib/assembleRevealEngines.js, or give one a word that is not a STATUS key.
import { describe, it, expect } from 'vitest';
import { ALL_PLAYBOOKS } from '@app/lib/playbooks';
import { buildAssembleRevealStages } from '@app/lib/assembleRevealEngines';
import { buildExperienceContext } from '@app/lib/experienceContext';
import { STATUS } from '../src/statusLegend.js';

const row = (category, n) => ({ id: category + n, category, name: category, cost: 100 * n, estimated: 100 * n });
const inDays = (n) => { const d = new Date(Date.now() + n * 864e5); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const memo = new Map();
const stagesFor = (type, over = {}) => {
  const k = type + JSON.stringify(over);
  if (!memo.has(k)) memo.set(k, buildStages(type, over));
  return memo.get(k);
};
const buildStages = (type, over) => {
  const ev = {
    id: 'rs-' + type, name: 'Reveal ' + type, type, date: '2027-06-17', endDate: '2027-06-19', venue: 'Santa Fe, NM',
    guestMode: 'count', guestEstimate: 12, isDestination: true, totalBudget: 4000, budget: [row('Venue', 1)],
    vendors: [{ name: 'A caterer', category: 'Catering' }], guests: [], timeline: [], ...over,
  };
  let identity = null;
  try { identity = buildExperienceContext(ev, null, 1).eventIdentity; } catch { /* the engine builds without it */ }
  return buildAssembleRevealStages(ev, identity, null, {}) || [];
};

// every shape that picks a different branch: plain, dates owed, a stay picked, a stay booked, a crowd close in (the risk stage)
const SHAPES = {
  plain: {},
  crowdSoon: { guestCount: 150, guestEstimate: 150, date: inDays(20), endDate: undefined },
  datesOwed: { datesToConfirm: true },
  stayPicked: { lodgingOptions: [{ url: 'https://www.airbnb.com/rooms/1', status: 'chosen', label: 'The Ranch House' }] },
  stayHeldNoPick: { lodging: { hotelName: 'The Ranch House', code: 'ABC123' } },
  stayBooked: { lodgingOptions: [{ url: 'https://www.airbnb.com/rooms/1', status: 'chosen', label: 'The Ranch House' }], lodging: { hotelName: 'The Ranch House', code: 'ABC123' } },
};

describe('every reveal stage declares a state that is a STATUS key', () => {
  const types = ALL_PLAYBOOKS.map((p) => p.type);
  it('(premise) the walk covers many playbooks and finds the stage kinds', { timeout: 120000 }, () => {
    expect(types.length).toBeGreaterThan(10);
    const keys = new Set(types.flatMap((t) => Object.values(SHAPES).flatMap((o) => stagesFor(t, o).map((s) => s.key.replace(/^blocker-.*/, 'blocker')))));
    for (const k of ['identity', 'blocker', 'timeline', 'food', 'shopping', 'guests', 'budget', 'vendors', 'lodging', 'risks']) expect(keys.has(k), 'premise: a ' + k + ' stage is walked').toBe(true);
  });
  it('state is a key of STATUS on every stage of every playbook, in every shape', { timeout: 120000 }, () => {
    const bad = [];
    for (const t of types) for (const [shape, over] of Object.entries(SHAPES)) for (const s of stagesFor(t, over)) {
      if (!Object.prototype.hasOwnProperty.call(STATUS, s.state)) bad.push(`${t}/${shape}/${s.key}: ${JSON.stringify(s.state)} (status "${s.status}")`);
    }
    expect(bad).toEqual([]);
  });
  it('the three states a reveal draws are the legend\'s done, needs and open, each with its word', () => {
    expect([STATUS.done.word, STATUS.needs.word, STATUS.open.word]).toEqual(['Done', 'Needs you', 'Open']);
  });
});

describe('the declared state follows the spec\'s table', () => {
  const byKey = (stages) => Object.fromEntries(stages.map((s) => [s.key, s.state]));
  it('identity is done, or needs when the dates are owed', () => {
    expect(byKey(stagesFor('Birthday')).identity).toBe('done');
    expect(byKey(stagesFor('Birthday', SHAPES.datesOwed)).identity).toBe('needs');
  });
  it('guests and vendors need you; timeline, food and shopping are open; budget is done', () => {
    const k = byKey(stagesFor('Birthday'));
    expect([k.guests, k.vendors, k.timeline, k.food, k.shopping, k.budget]).toEqual(['needs', 'needs', 'open', 'open', 'open', 'done']);
  });
  it('a stay: none picked needs you, picked but not booked is open, booked is done', () => {
    expect(byKey(stagesFor('Birthday')).lodging).toBe('needs');
    expect(byKey(stagesFor('Birthday', SHAPES.stayPicked)).lodging).toBe('open');
    expect(byKey(stagesFor('Birthday', SHAPES.stayBooked)).lodging).toBe('done');
    // a booked stay with no chosen option is still a booked stay: done, not "Needs you" (Opus review finding 2)
    expect(byKey(stagesFor('Birthday', SHAPES.stayHeldNoPick)).lodging).toBe('done');
  });
  it('a risk stage needs you', () => {
    expect(byKey(stagesFor('Birthday', SHAPES.crowdSoon)).risks).toBe('needs');
  });
  it('every blocker stage needs you', { timeout: 120000 }, () => {
    const blockers = ALL_PLAYBOOKS.flatMap((p) => stagesFor(p.type)).filter((s) => String(s.key).startsWith('blocker-'));
    expect(blockers.length).toBeGreaterThan(0);
    for (const b of blockers) expect(b.state, b.key).toBe('needs');
  });
});

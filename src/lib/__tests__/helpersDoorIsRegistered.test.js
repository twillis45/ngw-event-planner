// ─── HELPERS IS ITS OWN DOOR UNDER YOUR PLAN (owner 12/19/2026, spec 24 places) ─────────────────────────────────────────────
// A census: every registry that lists the plan's doors names `helpers`, and the helper parts have left Space. The lib places run for
// real; the hostv2 places are read as source (they are JSX/ESM the CRA jest cannot import), each pinned by the line that names the door.
import fs from 'fs';
import path from 'path';
import { sectionGroups, rowVoice } from '../sectionDirectory';
import { resolveRoute } from '../routeResolver';
import { targetFor, STEP_TARGETS } from '../stepTarget';
import { DATA_SHEETS } from '../responsiveSurface';
import { milestoneActionRoute } from '../taskRoute';
import { SPACE_PART, HELPERS_PART, spacePathState, groupBStepFor } from '../partPathsB';
import { ALL_PLAYBOOKS } from '../playbooks';

const root = path.resolve(__dirname, '../../..');
const src = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const keysOf = (groups) => groups.flatMap((g) => g.rows.map((r) => r.k));
const planRows = (state) => sectionGroups(state).find((g) => g.title === 'Your plan').rows;

describe('the door in the one directory', () => {
  test('Helpers is a door right after Guests, named Helpers', () => {
    const rows = planRows({ event: {} });
    const i = rows.findIndex((r) => r.k === 'guests');
    expect(rows[i + 1]).toMatchObject({ k: 'helpers', label: 'Helpers' });
    expect(rows[i + 1].sub).toMatch(/helping/i);
  });
  test('the room screen is Space & gear and says nothing about helpers', () => {
    const space = planRows({ event: {} }).find((r) => r.k === 'space');
    expect(space.label).toBe('Space & gear');
    expect(space.sub).not.toMatch(/helper/i);
  });
  test('a plan for two has no Helpers door, as it has no Space door', () => {
    const pairKeys = keysOf(sectionGroups({ event: { type: 'Couples Trip' } }));
    expect(pairKeys).not.toContain('space');
    expect(pairKeys).not.toContain('helpers');
    expect(keysOf(sectionGroups({ event: { type: 'Cookout' } }))).toContain('helpers');
  });
  test('every door is still unique', () => {
    const keys = keysOf(sectionGroups({ event: {} }));
    expect(new Set(keys).size).toBe(keys.length);
  });
  test('a trip\u2019s gear door no longer says helpers; its Helpers door stays', () => {
    const trip = { type: 'Group Trip' };
    // No trip name of its own (the old one said Helpers): the screen's own name stands.
    expect((rowVoice(trip, 'space') || {}).label).toBeUndefined();
    expect(JSON.stringify(rowVoice(trip, 'space'))).not.toMatch(/helper/i);
  });
});

describe('where a route lands', () => {
  test('focus helpers, and any helper-<id>, land on the Helpers screen', () => {
    expect(resolveRoute({ focusField: 'helpers' })).toMatchObject({ kind: 'helpers' });
    expect(resolveRoute({ tab: 'Event Details', focusField: 'helpers' })).toMatchObject({ kind: 'helpers' });
    expect(resolveRoute({ focusField: 'helper-abc' })).toMatchObject({ kind: 'helpers' });
  });
  test('the old door: the space route still opens the room, and is not Helpers', () => {
    expect(resolveRoute({ tab: 'Event Details', focusField: 'space' }).kind).toBe('space');
    expect(resolveRoute({ focusField: 'space-borrowed' }).kind).toBe('space');
  });
  test('a task about a helper or the point person routes to Helpers; tents and chairs stay on Space', () => {
    const r = (task) => resolveRoute(milestoneActionRoute(task, { id: 'e' }, 'x') || {});
    expect(r('Find a point person for the day')).toMatchObject({ kind: 'helpers' });
    expect(r('Rent tents and chairs')).toMatchObject({ kind: 'space' });
  });
});

describe('a target\u2019s label names the screen it lands on (Assign it)', () => {
  test('the assign target says Helpers and lands on the Helpers screen', () => {
    const t = targetFor('assign', { id: 'e', type: 'Cookout', date: '2027-08-01', guests: [], vendors: [], budget: [], timeline: [] });
    expect(t.label).toBe('Open Helpers');
    expect(resolveRoute(t.route).kind).toBe('helpers');
    expect(STEP_TARGETS.assign.label).toBe(t.label);
  });
  test('every playbook step that targets assign lands on helpers; the reunion volunteers step is one of them', () => {
    let n = 0; const bad = [];
    for (const pb of ALL_PLAYBOOKS) for (const s of pb.tasks || []) {
      if (s.target !== 'assign') continue;
      n++;
      const t = targetFor('assign', { id: 'e', type: pb.type, guests: [], vendors: [], budget: [], timeline: [] });
      if (resolveRoute(t.route).kind !== 'helpers' || !/Helpers/.test(t.label)) bad.push(pb.type + ':' + s.id);
    }
    expect(n).toBeGreaterThanOrEqual(1);
    expect(bad).toEqual([]);
    const reunion = ALL_PLAYBOOKS.find((p) => /reunion/i.test(p.type));
    const recruit = (reunion.tasks || []).find((s) => s.id === 't-recruit-volunteers');
    expect(recruit.target).toBe('assign');
  });
});

describe('the registries', () => {
  test('Helpers sheets get the data frame width, not the narrower legacy one', () => {
    expect(DATA_SHEETS).toContain('helpers');
  });
  test('the helper parts left Space: no helpers step, no helpers count in its state', () => {
    expect(SPACE_PART.steps.map((s) => s.k)).not.toContain('helpers');
    expect(SPACE_PART.order).not.toContain('helpers');
    const s = spacePathState({ id: 'e', timeline: [{ id: 't', task: 'Grill', owner: 'Sam' }] }, { helpers: [{ status: 'assigned' }] });
    expect(s.helpers).toBeUndefined();
  });
  test('HELPERS_PART has the told and confirmed steps', () => {
    expect(HELPERS_PART.key).toBe('helpers');
    expect(HELPERS_PART.steps.map((s) => s.k)).toEqual(['told', 'confirmed']);
  });
  test('the day-before step for a helper belongs to the helpers part', () => {
    expect(groupBStepFor('helpers', { r: { kind: 'helpers' }, ff: 'helpers', idn: null })).toBe('confirmed');
    expect(groupBStepFor('space', { r: { kind: 'space' }, ff: 'helper-x', idn: null })).toBeNull();
  });
  test('the day-before raise lands on Helpers (bundle), each job on its own row', () => {
    const reg = src('src/lib/surfaceRegistry.js');
    expect(reg).toMatch(/route: \{ focusField: 'helpers' \}/);
    expect(reg).not.toMatch(/Helpers live on the "Space/);
  });
  test('the partPaths engine maps helpers', () => {
    expect(src('src/lib/partPaths.js')).toMatch(/helpers/);
  });
});

describe('hostv2 registries name the door (source census)', () => {
  const h = (p) => src('hostv2/src/' + p);
  test('partPathFor: a case and a SECTION_PAGE entry', () => {
    const f = h('partPathFor.js');
    expect(f).toMatch(/case 'helpers'/);
    expect(f).toMatch(/helpers: 'helpers'/);
  });
  test('planDoors LANDING_DOOR, neuMode KEY_WORDS, glyphs SECTION, PartsKit pages, shell PART_OF_KIND', () => {
    expect(h('planDoors.js')).toMatch(/helpers: 'helpers'/);
    expect(h('glyphs.jsx')).toMatch(/helpers:/);
    expect(h('PartsKitV2.jsx')).toMatch(/page === 'helpers'/);
    expect(h('PartsKitV2.jsx')).toMatch(/helpers: HELPERS_TITLE|helpers: 'Helpers'/);
    expect(h('HostShellV2.jsx')).toMatch(/helpers: 'helpers'/);
  });
  test('the shell has no door that sends a helper to Space any more', () => {
    const sh = h('HostShellV2.jsx');
    expect(sh).not.toMatch(/helpers: \(\) => setSheet\(\{ kind: 'space' \}\)/);
    expect(sh).not.toMatch(/'Space, seats & helpers'/);
  });
});

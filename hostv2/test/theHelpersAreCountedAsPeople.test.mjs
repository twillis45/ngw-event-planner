// ─── THE HELPERS ARE COUNTED AS PEOPLE, EVERYWHERE (owner 12/16/2026, commit 0b17a9b21; applied to the board 12/23/2026, "Go with recommendations") ───
// Renna's plan read 3 helpers on Space and 6 on the board (theNumbersAgree). The board counted JOBS: "Helpers 0 of 6" over six rows,
// two of them Nessa's, two Rory's. The ruling of 12/16 is one person = one helper, however many jobs; the ONE grouping is helperPeople
// (lib/helperResponsibility). Every place that prints a helper count reads it, so a person is confirmed only when ALL their jobs are.
//
// The check is the relationship, not a pinned total: each reader's count equals helperPeople's, over every sample event, with and
// without a helper's own answer through their link. A reader that counts jobs again goes red on Renna (6 jobs, 3 people).
// Red-proof (run 12/23/2026): count `resp.length` in whoIsConfirmed, or `unconfirmed.length` in dayBefore, or raise per job in the
// registry, and the matching case below fails; type "people helping" in the shell and the source case fails.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import W from '@app/data/wandaGoldEvent';
import { ALL_SAMPLES } from '../src/eventPool.js';
import { deriveHelperResponsibilities, helperPeople, confirmHelpersKey, helperCountWord, andMore } from '@app/lib/helperResponsibility';
import { summarizeWhoIsConfirmed, whoIsConfirmedLines, whoIsConfirmedGroups } from '@app/lib/whoIsConfirmed';
import { spaceWaiting } from '@app/lib/spaceWaiting';
import { spacePathState, spaceHeadline, SPACE_PART } from '@app/lib/partPathsB';
import { partPath } from '@app/lib/partPath';
import { buildDayBeforePlan } from '@app/lib/dayBefore';
import { raiseAll, surfaceMeta } from '@app/lib/surfaceRegistry';

const iso = (n) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const src = (f) => fs.readFileSync(new URL('../../src/' + f, import.meta.url), 'utf8');
const shell = fs.readFileSync(new URL('../src/HostShellV2.jsx', import.meta.url), 'utf8');

const jobsOf = (ev) => deriveHelperResponsibilities(ev).responsibilities;
const peopleOf = (ev) => helperPeople(jobsOf(ev));
const openPeople = (ev) => peopleOf(ev).filter((p) => p.open.length);

// Every sample with helpers, at the day-before window so the day-before plan and the registry's raise apply.
const WITH_HELPERS = [...new Map([W, ...ALL_SAMPLES].map((e) => [e.id, { ...e, date: iso(1), endDate: undefined }])).values()].filter((e) => jobsOf(e).length);
const task = (id, owner, label) => ({ id, task: label || 'Job ' + id, owner });
const BASE = { id: 'x', name: 'Winter Cookout', type: 'Cookout', date: iso(1), startTime: '15:00', startTimeSource: 'host', guests: [], guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', venue: 'Our place', venueKind: 'home', totalBudget: 600 };
// Nessa: two jobs, one confirmed. Rory: one job. Rae: three jobs.
const SPLIT = { ...BASE, timeline: [task('a', 'Nessa Ostby', 'Pie'), task('b', 'Nessa Ostby', 'Salad'), task('c', 'Rory Quill', 'Ice'), task('d', 'Rae Whitfield', 'Chairs'), task('e', 'Rae Whitfield', 'Tables'), task('f', 'Rae Whitfield', 'Lights')], helperConfirmed: { a: true } };

describe('the premise: the samples hold what the check needs', () => {
  it('Renna has six jobs held by three people', () => {
    expect(jobsOf(W).length).toBe(6);
    expect(peopleOf(W).length).toBe(3);
  });
  it('some sample has a person with two or more jobs, and the sweep covers them', () => {
    expect(WITH_HELPERS.some((e) => peopleOf(e).some((p) => p.items.length > 1))).toBe(true);
    expect(WITH_HELPERS.length).toBeGreaterThan(1);
  });
});

describe('every reader counts the people helperPeople finds', () => {
  for (const ev of WITH_HELPERS) {
    const people = peopleOf(ev), open = openPeople(ev);
    it(`${ev.id}: the board's chip, group, sentence and tile`, () => {
      const s = summarizeWhoIsConfirmed(ev, {}, {}).helpers;
      expect(s.total).toBe(people.length);
      expect(s.confirmed).toBe(people.length - open.length);
      expect(whoIsConfirmedLines(summarizeWhoIsConfirmed(ev, {}, {})).parts.find((p) => p.key === 'helpers').text).toBe(`Helpers ${s.confirmed} of ${s.total}`);
      const g = whoIsConfirmedGroups(ev, {}, {}).helpers;
      expect(g.count).toBe(open.length);
      expect(g.rows).toHaveLength(open.length);
    });
    it(`${ev.id}: Space's list, headline, step and key`, () => {
      const w = spaceWaiting({ jobs: jobsOf(ev), borrowed: { rows: [] }, supplies: [] });
      expect(w.helpers).toHaveLength(open.length);
      const st = spacePathState(ev, { capacity: { items: [] }, helpers: jobsOf(ev) });
      expect(st.helpers.people).toHaveLength(people.length);
      const step = partPath(SPACE_PART, st).steps.find((x) => x.k === 'helpers');
      expect(step.val).toBe(`${people.length - open.length} of ${people.length}`);
      if (open.length) expect(spaceHeadline({ ...st, bring: { left: 0, total: 0 }, borrowed: { total: 0, back: 0 } }).text).toBe(`${open.length} ${open.length === 1 ? 'helper' : 'helpers'} to confirm`);
      const k = confirmHelpersKey(st.helpers.people);
      if (open.length > 1) expect(k.label).toBe(`Confirm ${open.length} helpers`);
    });
    it(`${ev.id}: the day-before line and the registry's asks are per person`, () => {
      const sec = (buildDayBeforePlan(ev).sections || []).find((s) => s.key === 'helpers');
      expect(sec.open).toBe(open.length);
      if (open.length > 1) expect(sec.detail).toMatch(new RegExp(`and ${open.length - 1} more helpers? to confirm\\.$`));
      const raised = raiseAll(ev).filter((r) => r.surface === 'helpers');
      expect(raised).toHaveLength(open.length);
      expect(new Set(raised.map((r) => r.key)).size).toBe(raised.length);
    });
  }
});

describe('Renna, measured: three helpers on the board as on Space', () => {
  const ev = { ...W, date: iso(1), endDate: undefined };
  it('the words', () => {
    expect(whoIsConfirmedLines(summarizeWhoIsConfirmed(ev, {}, {})).parts.find((p) => p.key === 'helpers').text).toBe('Helpers 0 of 3');
    expect(whoIsConfirmedGroups(ev, {}, {}).helpers.count).toBe(3);
    expect(surfaceMeta('helpers').bundleTitle(3)).toBe('Confirm 3 helpers');
    expect(buildDayBeforePlan(ev).sections.find((s) => s.key === 'helpers').detail).toMatch(/ — and 2 more helpers to confirm\.$/);
  });
  it('a person with several open jobs is one row that opens Space; a person with one keeps their job’s door', () => {
    const rows = whoIsConfirmedGroups(ev, {}, {}).helpers.rows;
    const by = Object.fromEntries(rows.map((r) => [r.name, r]));
    expect(by['Nessa Ostby'].route).toBeNull();            // three open jobs
    expect(by['Church singer (Rory’s surprise)'].route).toEqual({ tab: 'Vendors', vendorId: 'ev-x-wanda-v8' });  // one open job
  });
});

describe('a person is confirmed only when all their jobs are', () => {
  it('one of Nessa’s two jobs confirmed: not confirmed, and the board lists only the open one', () => {
    const s = summarizeWhoIsConfirmed(SPLIT, {}, {}).helpers;
    expect(s).toMatchObject({ total: 3, confirmed: 0 });
    const g = whoIsConfirmedGroups(SPLIT, {}, {}).helpers;
    expect(g.count).toBe(3);
    const vida = g.rows.find((r) => r.name === 'Nessa Ostby');
    expect(vida.label).toBe('Salad');
    expect(vida.route).toEqual({ tab: 'Planning Tasks', taskId: 'b' });
    expect(g.rows.find((r) => r.name === 'Rae Whitfield')).toMatchObject({ label: 'Chairs and 2 more', route: null });
  });
  it('all of Nessa’s jobs confirmed: she counts, and drops off the board', () => {
    const ev = { ...SPLIT, helperConfirmed: { a: true, b: true } };
    expect(summarizeWhoIsConfirmed(ev, {}, {}).helpers).toMatchObject({ total: 3, confirmed: 1 });
    expect(whoIsConfirmedGroups(ev, {}, {}).helpers.rows.map((r) => r.name)).toEqual(['Rory Quill', 'Rae Whitfield']);
  });
  it('a helper’s own answer through their link settles the person, every job at once; "can’t" still shows', () => {
    const jobs = jobsOf(SPLIT);
    const id = (name) => jobs.find((j) => j.helperName === name).helperId;
    const said = { [id('Nessa Ostby')]: { state: 'confirmed' }, [id('Rae Whitfield')]: { state: 'declined' } };
    const s = summarizeWhoIsConfirmed(SPLIT, {}, said).helpers;
    expect(s).toMatchObject({ total: 3, confirmed: 1 });
    const g = whoIsConfirmedGroups(SPLIT, {}, said).helpers;
    expect(g.count).toBe(2);
    expect(g.rows.find((r) => r.name === 'Rae Whitfield')).toMatchObject({ note: 'can’t', label: 'Chairs and 2 more' });
    expect(whoIsConfirmedLines(summarizeWhoIsConfirmed(SPLIT, {}, said)).cantDo).toMatch(/Rae Whitfield can’t/);
  });
});

describe('the asks are per person, so a bundle never reads "Confirm 1 helpers"', () => {
  const asks = (ev) => raiseAll(ev).filter((r) => r.surface === 'helpers');
  it('three people raise three asks, and the bundle title counts people', () => {
    const r = asks(SPLIT);
    expect(r).toHaveLength(3);
    expect(surfaceMeta('helpers').bundleTitle(r.length)).toBe('Confirm 3 helpers');
  });
  it('one person with three dishes is one ask, in the confirm key’s own words, landing on Space', () => {
    const one = { ...BASE, timeline: [task('a', 'Nessa Ostby', 'Pie'), task('b', 'Nessa Ostby', 'Salad'), task('c', 'Nessa Ostby', 'Rolls')] };
    const r = asks(one);
    expect(r).toHaveLength(1);
    expect(r[0].title).toBe(confirmHelpersKey(peopleOf(one)).label);
    expect(r[0].route).toEqual({ tab: 'Planning', focusField: 'space' });
  });
  it('a person with one open job is asked about that job, at its own row', () => {
    const r = asks(SPLIT).find((x) => /Nessa Ostby/.test(x.title));
    expect(r.title).toBe('Confirm Nessa Ostby is still bringing Salad');
    expect(r.route).toEqual({ tab: 'Planning Tasks', taskId: 'b' });
  });
});

describe('the words are said once, in one place', () => {
  it('several open jobs read as the first job and a count, by the one "and N more" helper (Space\u2019s supplies line says it the same way)', () => {
    expect(andMore(['Chairs'], 1)).toBe('Chairs');
    expect(andMore(['Chairs', 'Tables'], 1)).toBe('Chairs and 1 more');
    expect(andMore(['Chairs', 'Tables', 'Lights'], 1)).toBe('Chairs and 2 more');
    expect(andMore(['Plates', 'forks'], 2)).toBe('Plates and forks');
    expect(andMore(['Plates', 'coffee mugs', 'forks', 'ice'], 2)).toBe('Plates, coffee mugs and 2 more');
    const two = { ...SPLIT, timeline: SPLIT.timeline.filter((t) => t.id !== 'f') };
    expect(whoIsConfirmedGroups(two, {}, {}).helpers.rows.find((r) => r.name === 'Rae Whitfield')).toMatchObject({ label: 'Chairs and 1 more', route: null });
    // Renna: Nessa holds three jobs, so her row is her first job and "and 2 more"; Rory two, "and 1 more"; the singer one, as named.
    const rows = whoIsConfirmedGroups(W, {}, {}).helpers.rows;
    expect(rows.find((r) => r.name === 'Nessa Ostby').label).toMatch(/ and 2 more$/);
    expect(rows.find((r) => r.name === 'Rory Quill').label).toMatch(/ and 1 more$/);
    expect(rows.find((r) => r.name === 'Nessa Ostby').route).toBeNull();
  });
  it('the board and Space share the one "and N more" helper', () => {
    for (const f of ['lib/whoIsConfirmed.js', 'lib/spaceWaiting.js']) expect(src(f), f).toMatch(/andMore/);
    // no second copy of the phrase, in any quotes ('...more', "...more", `...more`)
    for (const f of ['lib/spaceWaiting.js', 'lib/whoIsConfirmed.js']) expect(src(f).split('\n').filter((l) => !/^\s*\/\//.test(l)).join('\n'), f).not.toMatch(/more['"`]/);
  });
  it('the shell prints the people, by the FULL expressions (a job list in the same call would still contain "helperCountWord(")', () => {
    // Your plan row: the count word over the people the one grouping finds, never over the job list.
    expect(shell).toContain("sub: helpers.length ? helperCountWord(helpersByPerson(helpers)) : 'sized to your count'");
    expect(shell).toMatch(/helperPeople as helpersByPerson, helperCountWord/);
    expect(shell).not.toMatch(/helperCountWord\((?!helpersByPerson\()/);
    // The board's group head and the Next step tile read the group count whoIsConfirmedGroups makes, not the length of a job list.
    expect(shell).toContain('<span data-who-count>{g.helpers.count} not confirmed</span>');
    expect(shell).toContain("['helpers', grp.helpers ? grp.helpers.count : 0, 'space']");
    expect(shell).toContain('g = whoIsConfirmedGroups(event, confirmationByVendor, helperAnswerByKey)');
    expect(shell).toContain('const grp = whoIsConfirmedGroups(event, confirmationByVendor, helperAnswerByKey)');
    // ...and that group's count is the open PEOPLE (lib, relationship on every sample: see the first describe), from the summary's people total.
    expect(src('lib/whoIsConfirmed.js')).toContain('count: s.helpers.total - s.helpers.confirmed');
  });
  it('the one noun and the one items word: the day-before row, Space\u2019s headline, the Neu helpers pane and the confirm key read them (same facts, no second plural)', () => {
    expect(shell).toContain("`${n} ${helperNoun(n)} to confirm`");
    expect(src('lib/partPathsB.js')).toContain("open + ' ' + helperNoun(open) + ' to confirm'");
    const neu = fs.readFileSync(new URL('../src/NeuBxB.jsx', import.meta.url), 'utf8');
    expect(neu).toContain('figure={helperCountWord(people)}');
    expect(neu).toContain('{helperItemCount(itemsN)}');
    expect(neu).not.toMatch(/'1 helper'|'1 item'/);
    const lib = src('lib/helperResponsibility.js');
    expect(lib).toContain("label: 'Confirm ' + helperCountWord(open), ids");
    expect(lib).toContain("helperItemCount(p.open.length)");
    // the plural of "helper" is made once, in helperNoun
    expect(lib.split('\n').filter((l) => !/^\s*(\/\/|\/?\*)/.test(l)).join('\n').match(/'helpers'/g)).toHaveLength(1);
  });
  it('the Your plan row reads the people from the one grouping, in the one count word', () => {
    expect(shell).toContain('helperCountWord(');
    expect(shell).not.toMatch(/' (people|person) helping'/);
    expect(shell).not.toMatch(/Helpers (&amp;|&) tasks/);
    expect(helperCountWord([{}])).toBe('1 helper');
    expect(helperCountWord([{}, {}, {}])).toBe('3 helpers');
  });
  it('no surface prints a helper count of jobs: the readers import the one grouping', () => {
    for (const f of ['lib/whoIsConfirmed.js', 'lib/dayBefore.js', 'lib/surfaceRegistry.js', 'lib/spaceWaiting.js', 'lib/partPathsB.js']) expect(src(f), f).toMatch(/helperPeople|helpersToConfirm/);
    const lines = src('lib/whoIsConfirmed.js');
    expect(lines).not.toMatch(/total: resp\.length/);
  });
  it('the bundle and the chip say the helpers, not "what they offered" or "& tasks"', () => {
    expect(surfaceMeta('helpers').bundleTitle(4)).not.toMatch(/still bringing what they offered/);
  });
});

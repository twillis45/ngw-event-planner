// The must-fixes from the review of 22a4e54e9 and the three rulings on it (12/29/2026). Each test holds one reader.
import fs from 'fs';
import path from 'path';
import { ALL_PLAYBOOKS, playbookFoodPlan, sizingRange, getPlaybook, playbookDecisionBoard, isDietaryChoice } from '../playbooks';
import { guestCountFor, listOverTyped } from '../guestCountFor';
import { lockCountChoices } from '../guestEdits';
import { guestsHeadline } from '../sectionHeadlines';
import { briefGuestCount } from '../vendorBrief';
import { vendorsPathState, venuePathState, placeRowValue } from '../partPaths';
import { deriveEventPhaseProgress } from '../phaseProgress';
import { buildVendorCopilotContext, getRuleBasedPreview } from '../vendorCopilot';
import { getVendorNextAction, getVendorChallengeSummary } from '../vendorIntelligence';
import { computeDayAlerts } from '../dayAlerts';
import { calendarItems } from '../planCalendar';
import { parseClock, clock12 } from '../clock';
import { shiftIso } from '../sampleDateRebase';
import { SAMPLE_EVENTS_EXTRA } from '../../data/sampleEventsExtra';
import { SAMPLE_EVENTS_DMV } from '../../data/sampleEventsDMV';

const NOW = new Date();
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const dayIn = (n) => { const d = new Date(NOW); d.setDate(d.getDate() + n); return iso(d); };
const near = (type, extra = {}) => ({ id: 'pw', name: 'Near', type, date: dayIn(12), guestCount: 20, guestCountSource: 'host', guestMode: 'count',
  venueKind: 'home', venue: 'Home', guests: [], vendors: [], budget: [], timeline: [], ...extra });
const root = path.join(__dirname, '../../..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const walk = (d) => fs.readdirSync(path.join(root, d), { withFileTypes: true }).flatMap((e) => (e.isDirectory()
  ? (e.name === '__tests__' ? [] : walk(d + '/' + e.name)) : /\.(js|jsx)$/.test(e.name) && !/\.test\./.test(e.name) ? [d + '/' + e.name] : []));
const code = (f) => read(f).split('\n').map((l, i) => [i + 1, l]).filter(([, l]) => !/^\s*(\/\/|\*|\/\*|\{\/\*)/.test(l));

describe('what a vendor is still owed', () => {
  const HAND_MATH = /\bcost\b[^;{}:=?]*?-(?![>-])[^;{}:]*?(\bdep\b|depositAmt)|\bcost\b[^;{}]*?-\s*[^;{}:]*balancePaid|outstanding balance[^;]*\.cost/i;
  const vendor = { id: 'v1', name: 'Maple Table', category: 'Catering', status: 'Deposit Paid', contractSigned: true, cost: 900, depositAmt: 300, depositPaid: true, payDueDate: dayIn(-9) };
  test('the check sees every way the sum has been written', () => {
    for (const l of [
      'const a = v.cost - v.depositAmt;',
      'const a = (Number(v.cost) || 0) - (Number(v.depositAmt) || 0);',
      'const a = num(v.cost) - num(v.depositAmt);',
      'const a = (v.cost || 0) - (v.depositPaid ? v.depositAmt : 0);',
    ]) expect([l, HAND_MATH.test(l)]).toEqual([l, true]);
  });
  test('no file, in any folder, works it out for itself', () => {
    const files = ['src/CommandCenter.jsx', ...walk('src/lib'), ...walk('src/guestsKit'), ...walk('src/plan')];
    expect(files.some((f) => f.split('/').length > 3)).toBe(true);
    // The old shell's planning page is frozen with App.js (its sum is left as it was); the list only shrinks.
    const bad = files.filter((f) => f !== 'src/lib/vendorMoney.js' && f !== 'src/plan/VendorPlanningWorkspace.jsx')
      .flatMap((f) => code(f).filter(([, l]) => HAND_MATH.test(l)).map(([n, l]) => `${f}:${n} ${l.trim().slice(0, 90)}`));
    expect(bad).toEqual([]);
  });
  test('the drafted note says the balance', () => {
    const d = getRuleBasedPreview(buildVendorCopilotContext(vendor, near('Dinner Party'))).draftMessage;
    expect(d).toContain('outstanding balance ($600)');
  });
  test('a deposit that covered the whole price is owed nothing anywhere', () => {
    const paid = { ...vendor, depositAmt: 900, payDueDate: dayIn(0) };
    const ev = near('Dinner Party', { date: dayIn(0), vendors: [paid] });
    expect(computeDayAlerts(ev).filter((a) => /^Payment due/.test(a.headline))).toEqual([]);
    const late = { ...paid, payDueDate: dayIn(-4) };
    expect(getVendorNextAction(late, near('Dinner Party'))?.title || '').not.toMatch(/final payment/i);
    expect(getVendorNextAction(late, near('Dinner Party', { date: dayIn(-2) }))?.title || '').not.toMatch(/final payment/i);
    expect(JSON.stringify(getVendorChallengeSummary(late, near('Dinner Party')))).not.toMatch(/overdue/i);
  });
  test('no screen asks only whether it was marked paid', () => {
    const files = ['src/CommandCenter.jsx', ...walk('src/lib')].filter((f) => f !== 'src/lib/vendorMoney.js');
    const bad = files.flatMap((f) => code(f).filter(([, l]) => /pay(DueDate|Days)\b/.test(l) && /![\w.]*balancePaid/.test(l)).map(([n, l]) => `${f}:${n} ${l.trim().slice(0, 90)}`));
    expect(bad).toEqual([]);
  });
  test('the calendar names the figure it shows when it is not the whole balance', () => {
    const ev = near('Dinner Party', { vendors: [{ ...vendor, depositPaid: false, status: 'Contracted', payDueDate: dayIn(3) }] });
    expect(JSON.stringify(calendarItems(ev, NOW))).toContain('Balance due after the deposit · Maple Table');
  });
});

describe('the guest number', () => {
  const names = (n, rsvp) => Array.from({ length: n }, (_, i) => ({ id: 'g' + i, name: 'Guest ' + i, ...(rsvp ? { rsvp } : {}) }));
  const long = near('Get-Together', { guestCount: undefined, guestEstimate: 24, guestMode: 'list', guests: names(45), plusOnePolicy: 'no', kidsPolicy: 'kids_welcome', rsvpDeadline: dayIn(5) });
  const said = (ev) => [guestCountFor(ev).count, sizingRange(ev, getPlaybook(ev.type)).label];
  test('45 names over a typed 24 is one number everywhere', () => {
    expect(said(long)).toEqual([45, '45']);
    expect(guestsHeadline(long).figure).toMatch(/\b45\b/);
    expect(briefGuestCount(long)).toBe(45);
    expect(listOverTyped(long)).toBe(24);
    expect(lockCountChoices(long)).toEqual([{ id: 'list', n: 45 }, { id: 'typed', n: 24 }]);
  });
  test('confirmed yeses still lead', () => {
    const ev = { ...long, guests: [...names(3, 'Yes'), ...names(42).map((g) => ({ ...g, id: 'h' + g.id }))] };
    expect(lockCountChoices(ev)).toEqual([{ id: 'yes', n: 3 }, { id: 'list', n: 45 }, { id: 'typed', n: 24 }]);
  });
  test('a shorter list, a locked count and a headcount plan keep the typed number', () => {
    for (const ev of [{ ...long, guests: names(3) }, { ...long, guestCount: 24, guestCountLocked: true }, { ...long, guestMode: 'count' }]) {
      expect([guestCountFor(ev).count, listOverTyped(ev)]).toEqual([24, 0]);
    }
  });
  test('no file reads the typed number past the one reader', () => {
    const own = ['src/lib/guestCountFor.js', 'src/lib/playbooks/index.js', 'src/lib/taskEngine.js', 'src/lib/intelEval.js'];
    const bad = [...walk('src/lib'), ...walk('src/guestsKit')].filter((f) => !own.includes(f))
      .flatMap((f) => code(f).filter(([, l]) => /guestCount\)?\)?\s*\|\|\s*[\w()?.]*guestEstimate/.test(l)).map(([n]) => `${f}:${n}`));
    expect(bad).toEqual([]);
  });
  test('a catering line that buys past the planned number says both', () => {
    const seen = [];
    for (const pb of ALL_PLAYBOOKS) {
      const base = near(pb.type, { guestMode: 'list' });
      const board = playbookDecisionBoard(base) || {};
      for (const d of [...(board.open || []), ...(pb.decisions || [])]) {
        const opt = (d.options || []).find((o) => typeof o === 'string' && /cater/i.test(o));
        if (!opt) continue;
        const line = ((playbookFoodPlan({ ...base, foodChoices: { [d.id]: opt } }) || {}).list || []).find((x) => x.id === 'fa-catering');
        if (line && line.qty !== 20) seen.push([pb.type, line.unit]);
      }
    }
    expect(seen.length).toBeGreaterThan(0);
    expect(seen.filter(([, u]) => !/20 planned/.test(u))).toEqual([]);
  });
});

describe('a vendor who is not booked', () => {
  const ev = (status, name = 'Maple Table') => near('Dinner Party', { vendors: [{ id: 'v1', name, category: 'Catering', status }] });
  test('a named vendor still deciding is considered, not hired', () => {
    for (const s of ['Considering', 'Deciding', 'Quoted']) {
      const c = vendorsPathState(ev(s)).roleCover;
      expect([s, c.hired, c.covered, c.considering]).toEqual([s, 0, 0, 1]);
      expect(c.rows.find((r) => r.vendorId === 'v1')).toMatchObject({ hired: false, named: true });
    }
    expect(vendorsPathState(ev('Booked')).roleCover).toMatchObject({ hired: 1, covered: 1, considering: 0 });
  });
  test('an unnamed slot is an open role', () => {
    const c = vendorsPathState(ev('Considering', '')).roleCover;
    expect(c.rows.find((r) => r.vendorId === 'v1')).toMatchObject({ hired: false, named: false, diy: false });
    expect([c.hired, c.considering]).toEqual([0, 0]);
  });
});

test('the Space row never gives a count the venue page does not show', () => {
  let asked = 0;
  for (const pb of ALL_PLAYBOOKS) {
    for (const extra of [{ venueKind: undefined, venue: '' }, { venueKind: undefined, venue: 'Oak Hall' }, { venueKind: 'home', venue: '' }, { venueKind: 'home', venue: 'Home' }]) {
      const s = venuePathState(near(pb.type, extra));
      const word = placeRowValue(s);
      if (s.qs.length || !s.vf.display) { asked += 1; expect([pb.type, word]).toEqual([pb.type, expect.not.stringMatching(/to check/)]); }
      if (s.qs.length) expect(word).toMatch(/^Where (is it|are you staying)\?$/);
    }
  }
  expect(asked).toBeGreaterThan(0);
});

test('with diets noted, the food reason names the open call by the step’s words', () => {
  let compared = 0;
  const bad = [];
  for (const pb of ALL_PLAYBOOKS) {
    const base = near(pb.type);
    const board = playbookDecisionBoard(base) || {};
    const foodChoices = {};
    // Every call answered except who makes the food and the allergy call.
    for (const d of (pb.decisions || [])) if (d.default != null && !isDietaryChoice(d)) foodChoices[d.id] = d.default;
    for (const open of [null, ...(board.open || []).map((r) => r.id)]) {
      const picks = { ...foodChoices }; if (open) delete picks[open];
      const ev = { ...base, foodChoices: picks, dietaryNoted: true };
      const food = deriveEventPhaseProgress(ev, NOW).items.find((i) => i.id === 'food');
      if (!food || !/menu choice/.test(food.why || '')) continue;
      compared += 1;
      const { foodPathState } = require('../partPaths');
      const menu = foodPathState(ev, playbookFoodPlan(ev)).menuOpen.length;
      if (Number(/^(\d+)/.exec(food.why)[1]) !== menu) bad.push(`${pb.type} · ${open}: “${food.why}” over ${menu} on the menu step`);
    }
  }
  expect(compared).toBeGreaterThan(0);
  expect([...new Set(bad)]).toEqual([]);
});

test('every sample time reads as a clock time, at the same hour after the sample moves', () => {
  const times = [];
  const visit = (node) => {
    if (!node || typeof node !== 'object') return;
    for (const [k, v] of Object.entries(node)) {
      if (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}/.test(v) && /^(arrivalTime|arrival_time|time|startTime|endTime|setupTime)$/.test(k)) times.push(v);
      else visit(v);
    }
  };
  visit([SAMPLE_EVENTS_EXTRA, SAMPLE_EVENTS_DMV]);
  expect(times.length).toBeGreaterThan(40);
  expect(times.filter((t) => !clock12(t) || clock12(shiftIso(t, 1)) !== clock12(t) || shiftIso(t, 1) === t)).toEqual([]);
  expect(clock12('2026-09-11T16:00:00')).toBe('4:00 PM');
  expect(clock12('2026-09-11 16:00 (Fri check-in)')).toBe('4:00 PM (Fri check-in)');
  expect([parseClock('24:00'), parseClock('25:30'), parseClock('12:60')]).toEqual([null, null, null]);
});

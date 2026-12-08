// A sample plan never reaches the account: ONE rule, tied to the data and to the server.
//
// Production held 28 sample plans (ev-x-*, ev-dmv-*, ev-demo-dinner-party,
// demo-jun) under one studio, uploaded in two bulk bursts. The writers: the
// frozen CRA shell's debounced save-everything effect and its import modal,
// and hostv2's isRealHostEvent, which rejected only /^demo-/.
//
// samplePlan.isSampleEventId is the one rule. This file proves, in one place:
//   1. every id in every shipped sample file (and the CRA seeds) is a sample,
//   2. real id shapes are not,
//   3. isRealHostEvent (hostv2's one filter) uses it,
//   4. the JS list equals the server's list (backend/app/sample_events.py).
const fs = require('fs');
const path = require('path');
const { isSampleEventId, SAMPLE_ID_PREFIXES, SAMPLE_ID_EXACT } = require('../samplePlan');
const { isRealHostEvent, shouldShowWelcome } = require('../welcomeGate');
const { SAMPLE_EVENTS_EXTRA, SAMPLE_EVENT_IDS_EXTRA } = require('../../data/sampleEventsExtra');
const { SAMPLE_EVENTS_DMV, SAMPLE_EVENT_IDS_DMV } = require('../../data/sampleEventsDMV');
const { SAMPLE_HOST_DINNER_DEMO, SAMPLE_HOST_DINNER_DEMO_ID } = require('../../data/sampleHostPlaybookDemo');
const { WANDA_GOLD_EVENT } = require('../../data/wandaGoldEvent');
const { REPAST_SAMPLE_EVENT } = require('../../data/repastSampleEvent');

const ROOT = path.resolve(__dirname, '../../..');

// The CRA shell's seeds, read from its source text (never imported, never edited).
const appSource = fs.readFileSync(path.join(ROOT, 'src/App.js'), 'utf8');
const craSeedLine = appSource.split('\n').find((l) => /const SEED_EVENT_IDS\s*=/.test(l));
const CRA_SEED_LITERALS = (craSeedLine.match(/'[a-z0-9-]+'/g) || []).map((s) => s.slice(1, -1));
const CRA_EXTRA = ['ev-june', 'demo-jun'];

const dataIds = [
  ...SAMPLE_EVENTS_EXTRA.map((e) => e.id),
  ...SAMPLE_EVENTS_DMV.map((e) => e.id),
  ...SAMPLE_EVENT_IDS_EXTRA, ...SAMPLE_EVENT_IDS_DMV,
  SAMPLE_HOST_DINNER_DEMO.id, SAMPLE_HOST_DINNER_DEMO_ID,
  WANDA_GOLD_EVENT.id, REPAST_SAMPLE_EVENT.id,
];
const ALL_SAMPLE_IDS = [...new Set([...dataIds, ...CRA_SEED_LITERALS, ...CRA_EXTRA])];

describe('every sample id is a sample', () => {
  test('the sweep found the ids it should (the sweep itself is not empty)', () => {
    expect(SAMPLE_EVENTS_EXTRA.length).toBeGreaterThan(5);
    expect(SAMPLE_EVENTS_DMV.length).toBeGreaterThan(1);
    expect(CRA_SEED_LITERALS).toEqual(expect.arrayContaining(['ev-wedding', 'ev-msg']));
    expect(ALL_SAMPLE_IDS.length).toBeGreaterThan(25);
  });
  test.each(ALL_SAMPLE_IDS)('%s', (id) => {
    expect(isSampleEventId(id)).toBe(true);
    expect(isRealHostEvent({ id, name: 'A named plan' })).toBe(false);
  });
});

describe('real ids still pass', () => {
  const REAL = [
    'cust-1764000000000-ab12cd', 'ev-copy-1764000000000', 'ev-k3j9x2', 'ev-1', 'ev-abc',
    'demoqa-wedding-1', '0b9f0c3e-3d2a-4a53-9d6e-1c1d8f1e7a10', 'evt-1', 'gn',
  ];
  test.each(REAL)('%s', (id) => {
    expect(isSampleEventId(id)).toBe(false);
    expect(isRealHostEvent({ id, name: 'Her plan' })).toBe(true);
  });
  test('non-strings are not samples', () => {
    expect(isSampleEventId(undefined)).toBe(false);
    expect(isSampleEventId(null)).toBe(false);
    expect(isSampleEventId(42)).toBe(false);
  });
  test('a host with only sample plans is still brand new to the welcome gate', () => {
    expect(shouldShowWelcome({ appEvents: [{ id: 'ev-x-wanda', name: 'Wanda' }], welcomed: false })).toBe(true);
  });
});

// ── JS list == server list ──────────────────────────────────────────────────
const serverFile = path.join(ROOT, 'backend/app/sample_events.py');
const serverPresent = fs.existsSync(serverFile);
// Until PR #523 (backend/app/sample_events.py) is on main this file is absent
// and the test is SKIPPED, loudly, by title. It must be re-enabled by merging
// #523: when the file exists the assertion below always runs. Do not weaken it.
const serverTest = serverPresent ? test : test.skip;
serverTest(serverPresent
  ? 'the JS rule equals the server rule (backend/app/sample_events.py)'
  : 'SKIPPED: backend/app/sample_events.py is missing until PR #523 merges; re-check after it lands', () => {
  const py = fs.readFileSync(serverFile, 'utf8');
  const prefixes = /SAMPLE_ID_PREFIXES\s*=\s*\(([^)]*)\)/.exec(py);
  const exact = /SAMPLE_ID_EXACT\s*=\s*frozenset\(\{([^}]*)\}\)/.exec(py);
  expect(prefixes).not.toBeNull();
  expect(exact).not.toBeNull();
  const strings = (s) => (s.match(/"([^"]+)"|'([^']+)'/g) || []).map((q) => q.slice(1, -1));
  expect(strings(prefixes[1]).sort()).toEqual([...SAMPLE_ID_PREFIXES].sort());
  expect(strings(exact[1]).sort()).toEqual([...SAMPLE_ID_EXACT].sort());
});

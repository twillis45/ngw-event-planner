// ─── A HOST'S OWN EVENTS MUST SURVIVE A RELOAD ───────────────────────────────
//
// Regression gate for a bug that shipped 2026-09-24 and was found the same day
// while debugging something else entirely.
//
// `eventPool.js` carried `export { LS_CUSTOMS } from '@app/lib/customEventStore'`
// — a pure re-export, which forwards the binding to consumers and creates NO
// local binding. `loadCustomEvents()` in that same module then read
// `localStorage.getItem(LS_CUSTOMS)`, threw a ReferenceError into its own
// `catch`, and returned `[]`. Every event the host had created vanished from
// ALL_SAMPLES, so BOOT_EVENT_ID could not resolve one and fell back to
// ROSTER[0]. The events were still in storage; the app simply could not see them.
//
// WHY THIS LIVES IN VITEST AND NOT JEST: jest cannot execute hostv2 at all
// (`react-scripts` pins roots to demo/src), so the 36 jest suites that "cover"
// this tree only read it as text. A regex would have found the identifier on
// both lines and called it present. Only executing the module catches it.
import { describe, it, expect, beforeEach, vi } from 'vitest';

// WARM THE POOL'S GRAPH ONCE, AT FILE SCOPE (flake fix, 12/2/2026). Each test
// still imports its own fresh copy of eventPool.js (?visibleN), because the
// module reads storage when it loads and each test seeds different storage.
// But the first copy also paid the cold transform of every module the pool
// imports (about 2.3 s idle; the same cause as qaFixturesAreDemoOnly's flake),
// inside its own test budget, which is why that test once carried 20 s. The
// pool's dependencies hold no storage state, so they are loaded here, before
// any test runs, and each ?visibleN copy re-evaluates only the pool itself.
// Kept to the pool's own import list (src/eventPool.js); eventPool.js itself is
// not imported here, so no copy runs before its test has seeded its storage.
await Promise.all([
  import('@app/lib/failureTelemetry'), import('@app/lib/playbooks'), import('@app/lib/artworkMarks'),
  import('@app/lib/welcomeGate'), import('@app/lib/eventDates'), import('@app/data/sampleEventsExtra'),
  import('@app/data/sampleEventsDMV'), import('@app/data/wandaGoldEvent'), import('@app/data/repastSampleEvent'),
  import('@app/lib/customEventStore'), import('../src/inviteShared.js'), import('@app/lib/eventIds'),
]);

const withStore = (seed) => {
  const store = { ...seed };
  globalThis.localStorage = {
    getItem: (k) => (k in store ? store[k] : null),
    setItem: (k, v) => { store[k] = String(v); },
    removeItem: (k) => { delete store[k]; },
    key: () => null, length: 0,
  };
  return store;
};

describe("a host's own events are visible to the event pool", () => {
  beforeEach(() => { });

  // ── THIS TEST USED TO PAY THE COLD IMPORT (2026-11-17; warmed 12/2/2026) ─
  // History, kept for the next reader: the 20 s below is gone. The graph is
  // warmed at file scope (above), so this test runs on the default 5 s again.
  // The first import of eventPool.js transforms its whole module graph. Measured
  // alone: 2333 / 2180 / 2247 ms for this test, ~20 ms for each test after it.
  // In CI the hostv2 unit files run in parallel (26 s of test time in a 9.4 s
  // wall), and on PR #159 this one crossed vitest's 5000 ms default — a TIMEOUT,
  // never an assertion, on a PR that touched no hostv2 code. Same cause and same
  // remedy as shellParses.test.mjs (11/2): the ceiling was under the real cost.
  // 20 s is still a hang detector; raise it only against a new measurement.
  it('loadCustomEvents returns an event that is in storage', async () => {
    withStore({ 'ngw-hostv2-custom-events': JSON.stringify([{ id: 'vis-1', name: 'Mine', type: 'Repast' }]) });
    const mod = await import('../src/eventPool.js?visible1');
    expect(mod.loadCustomEvents().map((e) => e.id)).toContain('vis-1');
  });

  it('LS_CUSTOMS is a real local binding here, not only a re-export', async () => {
    // The specific defect: the module could still EXPORT the key while being
    // unable to READ it. Asserting the export alone would have passed.
    withStore({});
    const mod = await import('../src/eventPool.js?visible2');
    expect(mod.LS_CUSTOMS).toBe('ngw-hostv2-custom-events');
    expect(() => mod.loadCustomEvents()).not.toThrow();
  });

  it('a stored event reaches ALL_SAMPLES, which is what boot resolves against', async () => {
    withStore({ 'ngw-hostv2-custom-events': JSON.stringify([{ id: 'vis-3', name: 'Mine', type: 'Repast' }]) });
    const mod = await import('../src/eventPool.js?visible3');
    expect(mod.ALL_SAMPLES.some((e) => e && e.id === 'vis-3')).toBe(true);
  });

  it('BOOT_EVENT_ID lands on the host’s own event, not the first roster sample', async () => {
    withStore({
      'ngw-hostv2-custom-events': JSON.stringify([{ id: 'vis-4', name: 'Mine', type: 'Repast' }]),
      'ngw-hostv2-last-event': 'vis-4',
    });
    const mod = await import('../src/eventPool.js?visible4');
    expect(mod.BOOT_EVENT_ID).toBe('vis-4');
  });
});

// THE OLD SINGLE-EVENT SLOT IS LEFT ALONE (12/26/2026). The loader once folded it into the list; moving it could lose a
// plan or bring a deleted one back, so it is neither read nor written. Recovering it is a later, opt-in feature.
describe('the old single-event slot', () => {
  it('loading leaves the list and the slot exactly as they were', async () => {
    const seed = {
      'ngw-hostv2-custom-event': JSON.stringify({ id: 'custom', rsvpCode: 'mine', name: 'My one event', type: 'Repast' }),
      'ngw-hostv2-custom-events': JSON.stringify([{ id: 'vis-5', name: 'Mine', type: 'Repast' }]),
    };
    const store = withStore(seed);
    const read = vi.spyOn(globalThis.localStorage, 'getItem');
    const mod = await import('../src/eventPool.js?oldslot');
    expect(mod.CUSTOM_EVENTS_AT_LOAD.map((e) => e.id)).toEqual(['vis-5']);
    expect(read.mock.calls.map(([k]) => k)).not.toContain(mod.LS_CUSTOM);
    expect(store).toEqual(seed);
  });
});

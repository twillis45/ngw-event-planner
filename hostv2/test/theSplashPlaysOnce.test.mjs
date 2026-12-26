// Once a browser session, and never on a day of the event (owner 12/26/2026, "Use Opus rule"). One rule, src/splashDue.js, read by
// the first paint's script (src/splashBoot.js) and by the app. The browser half is e2e/theSplashLifts.spec.mjs.
import { describe, test, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { splashDue, markSplashShown, SPLASH_SHOWN_KEY } from '../src/splashDue.js';
import { splashBoot } from '../src/splashBoot.js';
import { LS_LAST_EVENT } from '../src/storageKeys.js';
import { LS_CUSTOMS } from '@app/lib/customEventStore';
import vm from 'node:vm';
import { splashBootJs } from '../splashBootBuild.mjs';

const NOW = new Date('2026-12-14T09:00:00');
const store = (seed = {}) => { const m = new Map(Object.entries(seed)); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) }; };
const attrs = {};
const win = ({ event, session = store(), search = '' } = {}) => ({
  location: { search }, sessionStorage: session,
  localStorage: store(event ? { [LS_LAST_EVENT]: 'e', [LS_CUSTOMS]: JSON.stringify([{ id: 'e', ...event }]) } : {}),
  document: { documentElement: { setAttribute: (k, v) => { attrs[k] = v; } }, querySelector: () => null },
});
const drawn = (w) => { for (const k of Object.keys(attrs)) delete attrs[k]; splashBoot(w, NOW); return 'data-spl' in attrs; };

describe('the splash plays once a session, and never on event day', () => {
  test('a first open plays it; after the cover starts, the same session does not; a new session does', () => {
    const session = store();
    expect(splashDue(win({ session }), NOW)).toBe(true);
    markSplashShown(win({ session }));
    expect(splashDue(win({ session }), NOW)).toBe(false);
    expect(splashDue(win(), NOW)).toBe(true);
  });
  test('never on a day of the event she lands on; before, after and undated it plays', () => {
    const due = (event) => splashDue(win({ event }), NOW);
    expect(due({ date: '2026-12-14' })).toBe(false);
    expect(due({ date: '2026-12-13', endDate: '2026-12-15' })).toBe(false);
    for (const date of ['2026-12-13', '2026-12-15', '']) expect(due({ date }), date || 'no date').toBe(true);
  });
  test('the design-review hold still shows it', () => {
    expect(splashDue(win({ session: store({ [SPLASH_SHOWN_KEY]: '1' }), search: '?splashhold' }), NOW)).toBe(true);
  });
  test('the first paint draws the stage only when it is due, and takes the theme either way', () => {
    expect(drawn(win())).toBe(true);
    expect(drawn(win({ session: store({ [SPLASH_SHOWN_KEY]: '1' }) }))).toBe(false);
    expect(attrs['data-spl-theme']).toBe('dark');
    expect(drawn(win({ event: { date: '2026-12-14' } }))).toBe(false);
  });
  // The script as the page gets it: a browser has no `process`, so a module that reads it kills the script and the first paint
  // goes back to the plain dark dot (it did, 12/26/2026: the store's telemetry came in with its key).
  test('the built first-paint script runs in a bare browser, without the store or its telemetry', async () => {
    const js = await splashBootJs();
    for (const k of Object.keys(attrs)) delete attrs[k];
    const w = win();
    vm.runInNewContext(js, { window: w, URLSearchParams });
    expect(Object.keys(attrs).sort()).toEqual(['data-spl', 'data-spl-theme']);
    expect(js).not.toContain('process.');
    expect(js).not.toContain('ngw-hostv2-write-log');
  });
  test('the rule is written once: both readers call it, and nobody else types the flag', () => {
    const src = fileURLToPath(new URL('../src/', import.meta.url));
    const read = (f) => readFileSync(src + f, 'utf8');
    for (const f of ['splashBoot.js', 'HostShellV2.jsx']) expect(read(f), f).toMatch(/splashDue\(/);
    expect(readdirSync(src).filter((f) => /\.jsx?$/.test(f) && read(f).includes(`'${SPLASH_SHOWN_KEY}'`))).toEqual(['splashDue.js']);
  });
});

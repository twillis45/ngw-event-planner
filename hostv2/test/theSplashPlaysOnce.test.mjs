// Once a browser session, and never on a day of the event (owner 12/26/2026, "Use Opus rule"). One rule, src/splashDue.js, read by
// the first paint's script (src/splashBoot.js) and by the app. The browser half is e2e/theSplashLifts.spec.mjs.
import { describe, test, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { splashDue, splashDrawn, markSplashShown, SPLASH_SHOWN_KEY } from '../src/splashDue.js';
import { splashBoot } from '../src/splashBoot.js';
import { LS_LAST_EVENT, LS_ACCOUNT_EVENTS } from '../src/storageKeys.js';
import { LS_CUSTOMS } from '@app/lib/customEventStore';
import vm from 'node:vm';
import { createHash } from 'node:crypto';
import { splashBootJs, splashBootFile } from '../splashBootBuild.mjs';

const NOW = new Date('2026-12-14T09:00:00');
const store = (seed = {}) => { const m = new Map(Object.entries(seed)); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) }; };
const attrs = {};
const root = { setAttribute: (k, v) => { attrs[k] = v; }, hasAttribute: (k) => k in attrs, removeAttribute: (k) => { delete attrs[k]; } };
const win = ({ event, others = [], account = [], last = 'e', session = store(), search = '' } = {}) => ({
  location: { search, href: 'https://ngw.test/hostv2/' + search }, sessionStorage: session,
  localStorage: store({ [LS_LAST_EVENT]: last, [LS_CUSTOMS]: JSON.stringify([...(event ? [{ id: 'e', ...event }] : []), ...others]), [LS_ACCOUNT_EVENTS]: JSON.stringify(account) }),
  document: { documentElement: root, querySelector: () => null },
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
  // An alert's link (?event=, lib/eventLink) opens that plan, not the last one she had open; the app reads the link before it
  // draws, so only the first paint can see it (review, 12/26/2026).
  test('the event an alert links to is the one she lands on', () => {
    const others = [{ id: 'today', date: '2026-12-14' }];
    expect(splashDue(win({ event: { date: '2026-12-20' }, others, search: '?event=today' }), NOW)).toBe(false);
    expect(splashDue(win({ event: { date: '2026-12-20' }, others, search: '?event=not-hers' }), NOW)).toBe(true);
  });
  test('a plan that came from her account counts, the same as one made here', () => {
    expect(splashDue(win({ account: [{ id: 'acct', date: '2026-12-14' }], last: 'acct' }), NOW)).toBe(false);
    expect(splashDue(win({ account: [{ id: 'acct', date: '2026-12-15' }], last: 'acct' }), NOW)).toBe(true);
  });
  test('storage that throws: it plays, and nothing breaks', () => {
    const w = win();
    for (const k of ['sessionStorage', 'localStorage']) Object.defineProperty(w, k, { get() { throw new Error('blocked'); } });
    expect(drawn(w)).toBe(true);
    markSplashShown(w);
    expect(splashDrawn(w), 'a crash screen that starts the app again does not replay it').toBe(false);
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
  test('the rule is asked once: the first paint decides, the app reads what it drew, and nobody else types the flag', () => {
    const src = fileURLToPath(new URL('../src/', import.meta.url));
    const read = (f) => readFileSync(src + f, 'utf8');
    expect(readdirSync(src).filter((f) => /\.jsx?$/.test(f) && f !== 'splashDue.js' && /splashDue\(/.test(read(f)))).toEqual(['splashBoot.js']);
    expect(read('HostShellV2.jsx')).toMatch(/splashDrawn\(/);
    expect(readdirSync(src).filter((f) => /\.jsx?$/.test(f) && read(f).includes(`'${SPLASH_SHOWN_KEY}'`))).toEqual(['splashDue.js']);
  });
  // The offline worker answers a precached file from its cache by name, and its build id is made of names: an unhashed script
  // would stay the old one beside a new app.
  test('the first-paint script is named by its content', async () => {
    const { fileName, source } = await splashBootFile();
    expect(source).toBe(await splashBootJs());
    expect(fileName).toBe(`assets/splash-boot-${createHash('sha256').update(source).digest('hex').slice(0, 8)}.js`);
  });
});

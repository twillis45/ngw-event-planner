// ─── WHAT'S NEW, IN PLAIN WORDS, AND NEVER BEHIND (owner, 11/22/2026) ────────
//
// The version line in You & settings opens a short "What's new" list read from
// src/whatsNew.json: a date, a headline with no version number, and one to
// three plain bullets. It is written by hand on purpose. Generating it from PR
// titles or handoff notes was ruled too fragile; those are written for us,
// not for a host.
//
// THE GUARD: the newest entry's date must not be older than the day of the
// last release tag (vYYYY.MM.DD.N, scripts/calver.mjs). If a release went out
// on a day with nothing added here, this fails wherever the v* tags are
// present (a local clone, or the deploy, which fetches them and warns via
// `calver.mjs check-whats-new`). Where no tags were fetched there is nothing
// to compare against, and the rule is checked on the fixtures below instead.
import { describe, it, expect } from 'vitest';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import entries from '../src/whatsNew.json';
import quietFile from '../src/whatsNew.quiet.json';
import { VersionAndWhatsNew, WhatsNewList } from '../src/WhatsNew.jsx';
import { latestCalverDate, whatsNewIsBehind, PLACEHOLDER_THROUGH, placeholderAllowed } from '../../scripts/calver.mjs';

const ISO = /^\d{4}-\d\d-\d\d$/;
// Words written for us, not for a host. None may reach this list.
const JARGON = /#\d|\bP[0-3]\b|\be2e\b|hostv2|\bCRA\b|\bjest\b|vitest|pytest|\bPR\b|audit|lane [A-G]\b|\bspec\b|refactor|token|census|harness|payload|backend|\bAPI\b|commit|v\d{4}\.\d/i;

describe('the list itself', () => {
  it('every entry has a date, a version-free headline and 1 to 3 plain bullets', () => {
    expect(entries.length).toBeGreaterThan(0);
    for (const e of entries) {
      expect(e.date).toMatch(ISO);
      expect(typeof e.headline).toBe('string');
      expect(e.headline.length).toBeGreaterThan(3);
      expect(Array.isArray(e.bullets)).toBe(true);
      expect(e.bullets.length).toBeGreaterThanOrEqual(1);
      expect(e.bullets.length).toBeLessThanOrEqual(3);
      for (const t of [e.headline, ...e.bullets]) {
        expect(t, t).not.toMatch(JARGON);
        expect(t, t).not.toMatch(/\bpending\b/i); // UX_06
      }
    }
  });

  it('is newest first', () => {
    const dates = entries.map((e) => e.date);
    expect(dates).toEqual([...dates].sort().reverse());
  });
});

describe('the guard: never older than the last release', () => {
  it('the rule, on fixtures', () => {
    const list = [{ date: '2026-11-22', through: 'v2026.11.22.2' }, { date: '2026-11-20', through: 'v2026.11.20.1' }];
    expect(whatsNewIsBehind(list, ['v2026.11.21.1', 'v2026.11.22.2'])).toBe(false);
    expect(whatsNewIsBehind(list, ['v2026.11.23.1'])).toBe(true);
    expect(whatsNewIsBehind([], ['v2026.11.23.1'])).toBe(true);
    expect(whatsNewIsBehind(list, [])).toBe(false);
  });

  // PER RELEASE, NOT PER DAY (owner, 11/24/2026: "Is the what's new section
  // being updated on each release"). It wasn't: one 11/24 entry covered .1 and
  // eight more releases went out under it, because a same-day date passed. The
  // newest entry now names the last release it covers (`through`), and a later
  // release tag with no entry is behind.
  it('the rule, per release', () => {
    const tags = ['v2026.11.24.1', 'v2026.11.24.9'];
    expect(whatsNewIsBehind([{ date: '2026-11-24', through: 'v2026.11.24.1' }], tags)).toBe(true);
    expect(whatsNewIsBehind([{ date: '2026-11-24', through: 'v2026.11.24.9' }], tags)).toBe(false);
    expect(whatsNewIsBehind([{ date: '2026-11-24', through: 'v2026.11.24.10' }], tags)).toBe(false);
    expect(whatsNewIsBehind([{ date: '2026-11-25', through: 'v2026.11.25.1' }], tags)).toBe(false);
    // The newest entry must say what it covers; a date alone no longer will do.
    expect(whatsNewIsBehind([{ date: '2026-11-24' }], tags)).toBe(true);
  });

  // A RELEASE WITH NOTHING A HOST CAN SEE (owner, 12/1/2026). v2026.12.01.11
  // and .12 shipped only work behind a flag, so there was nothing to write, yet
  // the guard flagged them. They are named in whatsNew.quiet.json, a checked-in
  // list the guard skips. A release with no entry that is NOT named there is
  // still behind.
  it('the rule, with quiet releases', () => {
    const list = [{ date: '2026-12-01', through: 'v2026.12.01.10' }];
    const quiet = ['v2026.12.01.11', 'v2026.12.01.12'];
    expect(whatsNewIsBehind(list, ['v2026.12.01.10', 'v2026.12.01.11', 'v2026.12.01.12'], quiet)).toBe(false);
    // A visible release after the quiet ones, with no entry: behind.
    expect(whatsNewIsBehind(list, ['v2026.12.01.11', 'v2026.12.01.12', 'v2026.12.01.13'], quiet)).toBe(true);
    // A visible release between quiet ones still counts.
    expect(whatsNewIsBehind(list, ['v2026.12.01.11', 'v2026.12.01.12'], ['v2026.12.01.12'])).toBe(true);
    // No quiet list: as before.
    expect(whatsNewIsBehind(list, ['v2026.12.01.11'])).toBe(true);
  });

  it('the quiet list is only release names, and never one an entry covers by name', () => {
    expect(Array.isArray(quietFile.quiet)).toBe(true);
    for (const t of quietFile.quiet) expect(t).toMatch(/^v\d{4}\.\d{2}\.\d{2}\.\d+$/);
    const named = new Set(entries.map((e) => e.through).filter(Boolean));
    for (const t of quietFile.quiet) expect(named.has(t), `${t} is both quiet and an entry's through`).toBe(false);
  });

  // THE PLACEHOLDER IS A PR-ONLY STAND-IN (owner, 12/7/2026): see calver.mjs.
  // Main must still fail on it, and on a stale real tag.
  it('the placeholder `through` is not a release, so main and the deploy stay behind on it', () => {
    const tags = ['v2026.12.07.3'];
    expect(whatsNewIsBehind([{ date: '2026-12-07', through: PLACEHOLDER_THROUGH }], tags)).toBe(true);
    expect(whatsNewIsBehind([{ date: '2026-12-07', through: 'v2026.12.07.2' }], tags)).toBe(true);
    expect(whatsNewIsBehind([{ date: '2026-12-07', through: 'v2026.12.07.4' }], tags)).toBe(false);
  });

  it('the PR-only switch is off unless it is exactly 1', () => {
    expect(placeholderAllowed({})).toBe(false);
    expect(placeholderAllowed({ WHATS_NEW_PLACEHOLDER_OK: '' })).toBe(false);
    expect(placeholderAllowed({ WHATS_NEW_PLACEHOLDER_OK: 'true' })).toBe(false);
    expect(placeholderAllowed({ WHATS_NEW_PLACEHOLDER_OK: '1' })).toBe(true);
  });

  it('the real list against the real tags', () => {
    let tags = [];
    try { tags = execFileSync('git', ['tag', '-l', 'v*'], { encoding: 'utf8' }).split('\n').filter(Boolean); } catch { tags = []; }
    const last = latestCalverDate(tags);
    // ON A PR ONLY: a placeholder `through` stands for the release the merge
    // will name, which is by definition after every tag that exists now. On
    // main, in the nightly and in the deploy it is not read this way: it stays
    // "no release named" and fails (see the fixtures test below).
    const live = placeholderAllowed()
      ? entries.map((e) => (e.through === PLACEHOLDER_THROUGH ? { ...e, through: 'v9999.12.31.9999' } : e))
      : entries;
    expect(whatsNewIsBehind(live, tags, quietFile.quiet), `newest What's new entry covers ${entries[0].through || 'no release (no `through`)'}; the last release is ${[...tags].sort((a, b) => a.localeCompare(b, 'en', { numeric: true })).pop()} (${last}). Write the entry for what shipped, or, if it shipped nothing a host can see, name it in whatsNew.quiet.json.`).toBe(false);
  });
});

describe('on screen', () => {
  // THE TIME OF THE RELEASE (owner, 11/25/2026: "What's new should carry time
  // of the release"). An entry names the last release it covers (`through`);
  // the build knows each release's time (its tag, or for the release being
  // built, the build itself). Shown in the host's own zone. An entry whose
  // release time isn't known keeps its date alone: never a made-up time.
  it('each entry carries the time of its release, in the host\'s zone', () => {
    const list = [
      { date: '2026-11-24', through: 'v2026.11.24.11', headline: 'See the full invite', bullets: ['One.'] },
      { date: '2026-11-23', headline: 'Older', bullets: ['Two.'] },
    ];
    const html = renderToStaticMarkup(createElement(WhatsNewList, {
      entries: list, releaseTimes: { 'v2026.11.24.11': '2026-11-25T04:44:25Z' }, timeZone: 'America/New_York',
    }));
    expect(html).toContain('Nov 24, 2026 · 11:44 PM EST');
    expect(html).toContain('Nov 23, 2026<');
    expect(html).not.toMatch(/Nov 23, 2026 ·/);
  });

  // `through` is the EARLIEST release an entry can ship in (owner, 11/30/2026:
  // "Date timestamp … should be where device is timezone"). #389 was written
  // for v2026.11.30.15, but main's checks ran past midnight EST and it shipped
  // as v2026.12.01.1. The entry shows the first release at or after its
  // `through`, in the host's own zone: Dec 1 at 12:08 AM in New York, still
  // Nov 30 in Los Angeles. Never the guessed day.
  it('an entry shows the first release at or after its through, in the host\'s zone', () => {
    const list = [{ date: '2026-11-30', through: 'v2026.11.30.15', headline: 'Every risk is listed', bullets: ['One.'] }];
    const releaseTimes = { 'v2026.11.30.14': '2026-12-01T04:05:00Z', 'v2026.12.01.1': '2026-12-01T05:08:00Z', 'v2026.12.01.2': '2026-12-01T06:00:00Z' };
    const at = (timeZone) => renderToStaticMarkup(createElement(WhatsNewList, { entries: list, releaseTimes, timeZone }));
    expect(at('America/New_York')).toContain('Dec 1, 2026 · 12:08 AM EST');
    expect(at('America/Los_Angeles')).toContain('Nov 30, 2026 · 9:08 PM PST');
    // .10 sorts after .9: release numbers compare as numbers, not text.
    const tenth = renderToStaticMarkup(createElement(WhatsNewList, {
      entries: [{ date: '2026-12-02', through: 'v2026.12.02.9', headline: 'H', bullets: ['B.'] }],
      releaseTimes: { 'v2026.12.02.10': '2026-12-02T20:00:00Z', 'v2026.12.03.1': '2026-12-03T20:00:00Z' }, timeZone: 'America/New_York',
    }));
    expect(tenth).toContain('Dec 2, 2026 · 3:00 PM EST');
  });

  it('the version line is a closed button until tapped, then the list', () => {
    const closed = renderToStaticMarkup(createElement(VersionAndWhatsNew, { build: { commit: 'abc1234def', builtAt: null, version: '2026.11.22.3' } }));
    expect(closed).toContain('data-build-line');
    expect(closed).toContain('Version 2026.11.22.3 (abc1234)');
    expect(closed).toContain('aria-expanded="false"');
    expect(closed).toContain('What’s new');
    expect(closed).not.toContain('data-whats-new-list');
    const list = renderToStaticMarkup(createElement(WhatsNewList, { entries }));
    expect(list).toContain('data-whats-new-list');
    expect(list).toContain(entries[0].headline.replace(/&/g, '&amp;').replace(/'/g, '&#x27;').replace(/"/g, '&quot;'));
    expect(list).toMatch(/Nov 22, 2026/);
  });
});

// ─── ONE TIME FOR A RELEASE (owner, 12/1/2026) ───────────────────────────────
// An entry showed its release's BUILD time while it was the newest release,
// then the release's TAG time once the next one shipped (10:34 became 10:37):
// the tag is pushed after the site is live, minutes after the build. Now the
// deploy stamps the time once (RELEASE_BUILT_AT), the build bakes it, and the
// tag is made with that same time as its date, so every later build reads the
// very instant this one showed.
describe('one time for a release, before and after the next one ships', () => {
  const BUILT = '2026-12-01T15:34:00Z';
  const keep = { RELEASE_SHA: process.env.RELEASE_SHA, RELEASE_VERSION: process.env.RELEASE_VERSION, RELEASE_BUILT_AT: process.env.RELEASE_BUILT_AT };
  const restore = () => { for (const [k, v] of Object.entries(keep)) { if (v === undefined) delete process.env[k]; else process.env[k] = v; } };

  it('the build bakes the deploy\'s stamp, for its own release and its own line', async () => {
    const { default: viteConfig } = await import('../vite.config.js');
    try {
      Object.assign(process.env, { RELEASE_SHA: 'f'.repeat(40), RELEASE_VERSION: '2026.12.01.10', RELEASE_BUILT_AT: BUILT });
      const cfg = viteConfig({ command: 'build', mode: 'production' });
      expect(JSON.parse(cfg.define.__NGW_BUILD__).builtAt).toBe(BUILT);
      expect(JSON.parse(cfg.define.__NGW_RELEASE_TIMES__)['v2026.12.01.10']).toBe(BUILT);
    } finally { restore(); }
  });

  it('the deploy stamps the time once and makes the tag with it', () => {
    const wf = readFileSync(new URL('../../.github/workflows/pages-from-source.yml', import.meta.url), 'utf8');
    // Stamped once, before the build, into the job's env and its outputs.
    expect(wf).toMatch(/RELEASE_BUILT_AT=\$\(date -u \+%Y-%m-%dT%H:%M:%SZ\)/);
    expect(wf).toMatch(/built_at: \$\{\{ steps\.calver\.outputs\.built_at \}\}/);
    // The tag is dated with that stamp, not with the moment it is pushed.
    expect(wf).toMatch(/BUILT_AT: \$\{\{ needs\.build\.outputs\.built_at \}\}/);
    expect(wf).toMatch(/GIT_COMMITTER_DATE="\$\{BUILT_AT\}" git tag -a "\$\{TAG\}"/);
  });

  it('a tag made with that date reads back as the same instant', () => {
    const dir = mkdtempSync(path.join(tmpdir(), 'ngw-tag-'));
    const g = (args, env = {}) => execFileSync('git', args, { cwd: dir, encoding: 'utf8', env: { ...process.env, ...env } });
    try {
      g(['init', '-q']);
      g(['-c', 'user.name=t', '-c', 'user.email=t@example.com', 'commit', '-q', '--allow-empty', '-m', 'r']);
      g(['-c', 'user.name=t', '-c', 'user.email=t@example.com', 'tag', '-a', 'v2026.12.01.10', '-m', 'Release 2026.12.01.10'],
        { GIT_COMMITTER_DATE: BUILT });
      const [tag, at] = g(['for-each-ref', '--format=%(refname:strip=2) %(taggerdate:iso-strict)', 'refs/tags/v*']).trim().split(' ');
      expect(tag).toBe('v2026.12.01.10');
      expect(new Date(at).getTime()).toBe(new Date(BUILT).getTime());
      // So the next build shows exactly what this one showed.
      const shown = (releaseTimes) => renderToStaticMarkup(createElement(WhatsNewList, {
        entries: [{ date: '2026-12-01', through: 'v2026.12.01.10', headline: 'H', bullets: ['B.'] }], releaseTimes, timeZone: 'America/New_York',
      }));
      expect(shown({ 'v2026.12.01.11': '2026-12-01T18:00:00Z', [tag]: at })).toBe(shown({ 'v2026.12.01.10': BUILT }));
    } finally { rmSync(dir, { recursive: true, force: true }); }
  });
});

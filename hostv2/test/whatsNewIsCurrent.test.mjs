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
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import entries from '../src/whatsNew.json';
import quietFile from '../src/whatsNew.quiet.json';
import { VersionAndWhatsNew, WhatsNewList } from '../src/WhatsNew.jsx';
import { latestCalverDate, whatsNewIsBehind } from '../../scripts/calver.mjs';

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

  it('the real list against the real tags', () => {
    let tags = [];
    try { tags = execFileSync('git', ['tag', '-l', 'v*'], { encoding: 'utf8' }).split('\n').filter(Boolean); } catch { tags = []; }
    const last = latestCalverDate(tags);
    expect(whatsNewIsBehind(entries, tags, quietFile.quiet), `newest What's new entry covers ${entries[0].through || 'no release (no `through`)'}; the last release is ${[...tags].sort((a, b) => a.localeCompare(b, 'en', { numeric: true })).pop()} (${last}). Write the entry for what shipped, or, if it shipped nothing a host can see, name it in whatsNew.quiet.json.`).toBe(false);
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

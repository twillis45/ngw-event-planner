// A WORD BESIDE EVERY MARK: THE ONLY ONES WITHOUT (owner 12/29/2026, "Build B, with a word beside every mark"; owner 12/30/2026, "Yes, skip the word"
// for step trackers and checkbox/tick rows). wordlessMarkExceptions.json is that list, each entry naming its file and the ruling. It only shrinks:
// the ids allowed are written here, an entry whose mark has left its file must go, and a second mark of the same kind in a file fails.
// The plan tiles draw no "Open" or "Done" (owner 12/30/2026; statusLegend tileShowsWord), though each still speaks it.
// The words themselves are measured in the browser: e2e/everyMarkHasItsWord.spec.mjs.
import { describe, test, expect } from 'vitest';
import fs from 'node:fs';

const at = (p) => fs.readFileSync(new URL(p, import.meta.url), 'utf8');
const list = JSON.parse(at('./wordlessMarkExceptions.json'));
const RULED = ['plan-strip', 'guest-step-lights', 'date-step-lights', 'venue-step-lights', 'hiring-step-dots', 'lodging-step-keys', 'day-start-to-finish', 'part-start-to-finish', 'after-step-rows',
  'day-of-kit-ticks', 'day-agenda-ticks', 'day-morning-ticks', 'weather-check-ticks', 'day-page-check-ticks', 'shell-check-ticks', 'day-then-row-ticks'];
const times = (file, mark) => at('../src/' + file).split(mark).length - 1;

describe('the marks that stand without a state word are a short, owned list', () => {
  test('nothing is on it that the owner did not rule on', () => {
    expect(list.entries.map((e) => e.id).filter((id) => !RULED.includes(id))).toEqual([]);
  });
  test('every entry names its file, its kind, who owns it and the ruling', () => {
    for (const e of list.entries) {
      expect(e.file, e.id).toMatch(/\.jsx$/);
      expect(['step tracker', 'tick row'], e.id).toContain(e.kind);
      expect(e.owner, e.id).toBeTruthy();
      expect(e.ruling, e.id).toContain('12/30/2026');
    }
  });
  test('each entry’s mark is still in its file, and no more often than listed', () => {
    for (const e of list.entries) expect(times(e.file, e.mark), e.id + ' in ' + e.file).toBe(e.sites);
  });
});

// EVERY MARK THE COMPONENTS DRAW IS ACCOUNTED FOR (review round 2, B, 12/30/2026): a mark stands with words on its own line, or is in
// wordlessMarkExceptions.json (the owner's ruling), or is in wordedMarks.json, which names the code that writes its word. A new mark that is
// none of these fails. MARKS is the list of what draws one; a status rule in neu-dot.css for anything else fails below until it is placed.
const worded = JSON.parse(at('./wordedMarks.json'));
const MARKS = /(?<!data-)neu-light(?![\w-])|neu-hr-light|neu-hr-dot(?![\w-])|neu-more-led|neu-rail-dot|srail-lgdot|yp-lgdot|rv-sdot|neu-vp-mark|neu-g-disc|neu-af-tick|neu-fl-dot(?![\w-])|neu-handoff-dot|fcheck(?![\w-])|className="dot"|\blight\(|\bmarkOf\(/;
// words on the same line, straight after the mark: <i … />Make the call. A `{…}` there may write nothing, so it counts only when listed.
const BESIDE = /(aria-hidden="true" \/>|\blight\('\w+'\)\})\}?[A-Z]/;
const code = (file) => at('../src/' + file).replace(/(^|[\s{(;])\/\*[\s\S]*?\*\//gm, '$1').split('\n').filter((l) => !l.trim().startsWith('//'));
const files = fs.readdirSync(new URL('../src/', import.meta.url)).filter((f) => f.endsWith('.jsx'));
const sites = files.flatMap((file) => code(file).filter((l) => MARKS.test(l)).map((line) => ({ file, line: line.trim() })));
const listed = [...list.entries, ...worded.entries];

describe('every mark in the components is known', () => {
  test('the scan finds the marks', () => { expect(sites.length).toBeGreaterThan(80); });
  test('each one has words beside it, or is on one of the two lists', () => {
    const lost = sites.filter((s) => !BESIDE.test(s.line) && !listed.some((e) => e.file === s.file && s.line.includes(e.mark)));
    expect(lost.map((s) => s.file + ': ' + s.line.slice(0, 160))).toEqual([]);
  });
  test('each worded entry names the code that writes the word, and its mark is there no more often than listed', () => {
    for (const e of worded.entries) {
      expect(times(e.file, e.mark), e.mark + ' in ' + e.file).toBe(e.sites);
      expect(e.word, e.mark).toBeTruthy();
      expect(at('../src/' + e.file), e.mark + ': its word').toContain(e.says);
    }
  });
  test('every status rule in neu-dot.css is for a mark the scan looks for, or one drawn on the words that say it', () => {
    // drawn as a pseudo-element on the element that holds the words, so the word is there by construction
    const ON_TEXT = /yp-row|srail-row|yp-st|then-row|p\.done|data-neu-done|data-sweep-done|vc-paid|vc-chip|vc-pill|\.wl\b|\.val\b|fstat-v|db-row|pill-note|\.of\b|\.fig\b|ef-why|ef-row|vd-group-state|nsp-state|data-message-status|neu-calls-due|neu-live-behind|neu-live-sub|neu-calm-row|neu-rail-late|neu-late-fold|cal-group-label|data-overdue-here|\.mark\b/;
    const css = at('../src/neu-dot.css');
    const foot = css.slice(css.indexOf('THE STATUS MARKS:')).replace(/\/\*[\s\S]*?\*\//g, '').replace(/^[^\n]*\*\/\n/, '');
    const selectors = [...foot.matchAll(/([^{}]+)\{/g)].flatMap((m) => m[1].split(/,\n/)).map((x) => x.trim()).filter((x) => x.startsWith('[data-neu]'));
    expect(selectors.length).toBeGreaterThan(60);
    const scanned = (x) => MARKS.test(x.replace(/\./g, ' ')) || /data-yp-legend-dot/.test(x);
    expect(selectors.filter((x) => !scanned(x) && !ON_TEXT.test(x))).toEqual([]);
  });
});

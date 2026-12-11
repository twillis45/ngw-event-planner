// ─── DATE & TIME IN THE DEPTH LOOK (?neu=1; canvas DT1-DT6) ──────────────────
// The depth look's Date & time page asks and sets through the app's own writes, with no native date or time
// control on it: the day through the shell's one date write, the hour through writeStartTime, the poll through
// the existing datePoll helpers. Run: node --test hostv2/test/theDatePageIsKeys.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const src = (f) => fs.readFileSync(path.join(here, '..', 'src', f), 'utf8');
const NEU = src('NeuDatePage.jsx');
const PAGE = src('DatePartPage.jsx');
const SHELL = src('HostShellV2.jsx');
const CSS = src('neu-date.css');

test('no native date or time control on the depth look\'s page', () => {
  assert.doesNotMatch(NEU, /type=["']date["']/);
  assert.doesNotMatch(NEU, /type=["']time["']/);
  const neuBranch = PAGE.slice(PAGE.indexOf('if (neu) {'), PAGE.indexOf('return (\n    <PartPage {...common} part="date"'));
  assert.ok(neuBranch.length > 500);
  assert.doesNotMatch(neuBranch, /dateEditor\(/);
  assert.doesNotMatch(neuBranch, /a\.datePoll/);
});

test('the day is written through the one date write the From / To editor confirms with', () => {
  assert.match(SHELL, /const commitEventDates = \(v, endV\) =>/);
  assert.match(SHELL, /commitEventDates\(says\.date, says\.endDate\)/);
  assert.match(SHELL, /commitDates: \(from, to\) => commitEventDates\(from, to\)/);
  assert.match(PAGE, /a\.commitDates\(/);
  // the write keeps its guard and its Undo
  const fn = SHELL.slice(SHELL.indexOf('const commitEventDates'), SHELL.indexOf('const renderEditor = (a)'));
  assert.match(fn, /eventDateStatus\(v\)/);
  assert.match(fn, /eventDatesPatch\(event/);
  assert.match(fn, /patchEvent\(patch/);
});

test('the hour and the poll use the app\'s own handlers', () => {
  assert.match(PAGE, /a\.confirmTime/);
  assert.match(PAGE, /a\.useTime\(/);
  assert.match(NEU + PAGE, /a\.usePoll\(/);
  assert.match(PAGE, /a\.poll\.write\(/);
});

test('the three keys, the poll row and the sheets are all there', () => {
  assert.match(PAGE, /key: 'doors'/);
  assert.match(PAGE, /key: 'change-day'/);
  assert.match(PAGE, /key: 'calendar'/);
  assert.match(PAGE, /key: 'poll'/);
  assert.match(NEU, /export function NeuDaySheet/);
  assert.match(NEU, /export function NeuTimeSheet/);
  assert.match(NEU, /export function NeuDatePoll/);
});

test('the day sheet will not offer a day that has passed', () => {
  assert.match(NEU, /disabled=\{past \|\|/);
});

test('its stylesheet is scoped to the depth look and holds no colour literal', () => {
  const sel = CSS.replace(/\/\*[\s\S]*?\*\//g, '').split('}').map((r) => r.split('{')[0].trim()).filter((s) => s && !s.startsWith('@') && !s.startsWith('[data-neu') && !s.startsWith('.neu-') && !/^(from|to|\d+%)/.test(s));
  assert.deepEqual(sel.filter((s) => !s.includes('[data-neu')), []);
  assert.doesNotMatch(CSS, /#[0-9a-fA-F]{3,8}\b/);
  assert.doesNotMatch(CSS, /\brgba?\(/);
  assert.doesNotMatch(CSS, /:is\(/);
});

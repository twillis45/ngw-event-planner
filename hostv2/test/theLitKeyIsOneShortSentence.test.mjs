// ─── THE LIT BUTTON IS ONE SHORT SENTENCE (12/28/2026, handoff LANDING-DIAG fault 1) ───
// The Cancun flights step lit a button carrying the whole 315-character refund rule: workWords cut at a dash or a colon, never at the end
// of a sentence. The census calls the real reader on every step a playbook can put on a checklist.
import { test, expect } from 'vitest';
import fs from 'node:fs';
import { ALL_PLAYBOOKS } from '@app/lib/playbooks';
import { everyDeclaredStep, stepTargetKey, targetFor } from '@app/lib/stepTarget';
import { workWords, shortWork, isContainerLabel, KEY_MAX } from '@app/lib/partPath';

// OWNER RULING 12/28: when the first sentence is still past KEY_MAX, the lit key uses the screen's name ("Open the flights").

const steps = ALL_PLAYBOOKS.flatMap((pb) => everyDeclaredStep(pb).map((t) => ({ who: pb.type + '/' + t.id, step: t, type: pb.type, words: String(t.label || t.task || t.title || '') }))).filter((s) => s.words);
const keys = steps.map((s) => ({ ...s, key: workWords(s.words) })).filter((s) => s.key);
// A sentence ends at . ! or ? before a capital, outside a quotation; "U.S.", "e.g.", "No." and "St." end none.
const twoSentences = (key) => [...key.matchAll(/[.!?]["”’')\]]*\s+(?=["“(]?[A-Z])/g)].some((m) => {
  const before = key.slice(0, m.index);
  return !/(?:\b[A-Za-z]|\b(?:No|St|Mt|Dr|Mr|Mrs|Ms|vs))$/.test(before) && (before.match(/["“”]/g) || []).length % 2 === 0;
});

test('(premise) the census reaches every playbook step', () => {
  expect(steps.length).toBeGreaterThan(1900);
});
test('every key is one sentence', () => {
  expect(keys.filter((s) => twoSentences(s.key)).map((s) => `${s.who}: "${s.key}"`)).toEqual([]);
});
test('the Cancun flights key is the act alone', () => {
  const s = keys.find((k) => k.words.startsWith('Book with the airline directly if you can.'));
  expect(s.key).toBe('Book with the airline directly if you can');
});
test('an abbreviation does not end the sentence', () => {
  expect(workWords('Check the U.S. State Department page. Then book.')).toBe('Check the U.S. State Department page');
  expect(workWords('Call gate No. 3 about parking. Then park.')).toBe('Call gate No. 3 about parking');
});
// The lit key as the hero writes it for a step that lands on a named screen (HostShellV2 heroWorkKey: the short work words, else the screen's own name).
test('a step that lands on a screen is at most 60 characters on its key, and a long one wears the screen name', () => {
  expect(KEY_MAX).toBe(60);
  const named = steps.map((s) => { const ev = { id: 'e', type: s.type }; const tg = targetFor(stepTargetKey(ev, s.step), ev); return { ...s, name: tg && tg.label }; }).filter((s) => s.name && isContainerLabel(s.name));
  const long = named.filter((s) => (workWords(s.words) || '').length > KEY_MAX);
  expect(named.length).toBeGreaterThan(900);
  expect(long.length).toBeGreaterThan(500);
  expect(long.filter((s) => shortWork(s.words) !== null).map((s) => s.who)).toEqual([]);
  expect(named.map((s) => shortWork(s.words) || s.name).filter((k) => k.length > KEY_MAX || twoSentences(k))).toEqual([]);
});
test('the hero and the home command both write their key through shortWork', () => {
  const shell = fs.readFileSync(new URL('../src/HostShellV2.jsx', import.meta.url), 'utf8');
  const hero = shell.slice(shell.indexOf('const heroWorkKey = '), shell.indexOf('const pageStatus = '));
  expect(hero).toContain('shortWork(');
  expect(hero).not.toContain('workWords(');
  expect(fs.readFileSync(new URL('../../src/CommandCenter.jsx', import.meta.url), 'utf8')).toContain('const work = shortWork(urgent.title);');
});

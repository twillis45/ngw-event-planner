// ─── THE HERO'S HEADLINE IS THE STEP'S TITLE, NEVER ITS PARAGRAPH (owner 12/13/2026, the Cancun hero) ───
// A playbook step carries its act and its sources in one string (937 steps; 563 run past 90 characters). The hero's headline is heroRecord(step),
// so for EVERY seeded step it must be one short line: at most 90 characters, or at most 140 when the step holds a quoted example that must close.
// Fails for any step whose hero title runs long, and for the Cancun refund step by name (it read 310 characters over "Open the airports").
import { test, expect } from 'vitest';
import { ALL_PLAYBOOKS } from '@app/lib/playbooks';
import { heroRecord } from '@app/lib/heroAsk';

const steps = [];
for (const pb of ALL_PLAYBOOKS) for (const t of (pb.tasks || [])) if (t && (t.label || t.task || t.title)) steps.push({ type: pb.type, id: t.id, label: String(t.label || t.task || t.title) });
const head = (label) => heroRecord({ title: label.replace(/\.+$/, '') + '.' }, 'Catch up on this step.') || '';

test('every playbook step has a hero headline of at most 90 characters (140 with a quoted example)', () => {
  expect(steps.length).toBeGreaterThan(800);
  const long = steps.filter((s) => head(s.label).length > (/[“"]/.test(s.label) ? 140 : 90)).map((s) => `${s.type}/${s.id}: ${head(s.label).length}`);
  expect(long).toEqual([]);
});
test('the Cancun refund step reads as its act, with its verb, not as the rule under it', () => {
  const s = steps.find((x) => x.type === 'Couples Trip' && x.id === 't_flights_refund');
  expect(s.label.length).toBeGreaterThan(250);
  expect(head(s.label)).toBe('Book with the airline directly if you can');
});
test('a verb is dropped only before a noun phrase ("Book the flights" -> "The flights"), never before a preposition', () => {
  expect(head('Book the flights. For international flights the sellers disagree')).toBe('The flights');
  expect(head('Book with the airline directly if you can. A rule')).toMatch(/^Book with/);
});

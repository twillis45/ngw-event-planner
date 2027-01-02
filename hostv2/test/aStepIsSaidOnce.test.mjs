// A STEP IS SAID ONCE (owner 1/2/2027, "step once": built as pictured). The headline says the step whole (up to HERO_WHOLE_MAX characters), the card
// under it says only what the headline left out, and the key says only the act (lib/partPath stepKey), never the sentence again and never an
// ellipsis. Before: "Call the rental company about the forty folding chairs and…" over the same words in the card, over the whole sentence on the key.
// Swept over every playbook step through the real builders.
import { describe, it, expect } from 'vitest';
import { ALL_PLAYBOOKS } from '@app/lib/playbooks';
import { heroAskFor, heroRecord, HERO_WHOLE_MAX } from '@app/lib/heroAsk';
import { stepKey, titleUnderHeadline, STEP_KEY_MAX } from '@app/lib/partPath';
import { firstSentence } from '@app/lib/askVoice';
import { _selectEventNextActionInner } from '@app/CommandCenter';

const LONG = 'Call the rental company about the forty folding chairs and the two long banquet tables for the backyard';
const steps = ALL_PLAYBOOKS.flatMap((pb) => (pb.tasks || []).map((t) => ({ who: pb.type + '/' + t.id, id: t.id, label: String(t.label || t.task || t.title || '').replace(/\.+$/, '').trim() }))).filter((s) => s.label);
const act = (s) => ({ taskId: s.id, category: 'decision', title: s.label + '.', stepTitle: s.label });
const all = [...steps, { who: 'typed/long', id: 'c1', label: LONG }].map((s) => ({ ...s, head: heroAskFor(act(s), {}) }));
const bare = (x) => String(x || '').replace(/[.?!…]+$/, '').trim().toLowerCase();

describe('a step is said once', () => {
  it('(premise) the sweep reaches the playbooks, long steps included', () => {
    expect(HERO_WHOLE_MAX, 'the owner\u2019s number, 1/2/2027').toBe(120);
    expect(all.length).toBeGreaterThan(900);
    expect(all.filter((s) => firstSentence(s.label).length > 60).length).toBeGreaterThan(100);
  });
  it('the headline cuts no step whose first sentence fits HERO_WHOLE_MAX', () => {
    expect(all.filter((s) => /…$/.test(s.head) && firstSentence(s.label).length <= 120).map((s) => `${s.who}: ${s.head}`)).toEqual([]);
  });
  it('the card never opens with the words the headline just said', () => {
    const twice = all.map((s) => ({ ...s, rec: heroRecord(act(s), s.head) }))
      .filter((s) => s.rec && bare(s.head).length >= 12 && bare(s.rec).startsWith(bare(s.head))).map((s) => `${s.who}: "${s.head}" / "${s.rec}"`);
    expect(twice).toEqual([]);
  });
  it('a step said whole has no line under it; a step past the cap keeps the rest there', () => {
    expect(heroRecord(act({ id: 'c1', label: LONG }), heroAskFor(act({ id: 'c1', label: LONG }), {}))).toBeNull();
    const over = 'Call the rental company about the forty folding chairs and the two long banquet tables and the small round cake table and the gift table near the gate';
    const head = heroAskFor(act({ id: 'c1', label: over }), {});
    expect(head.endsWith('…')).toBe(true);
    const rec = heroRecord(act({ id: 'c1', label: over }), head);
    expect(over.toLowerCase().endsWith(rec.toLowerCase())).toBe(true);
    expect((bare(head) + ' ' + rec.toLowerCase())).toBe(over.toLowerCase());
  });
  it('the key is the act: a short opening of the step, no ellipsis', () => {
    expect(stepKey(LONG)).toBe('Call the rental company');
    expect(stepKey('Book the babysitter')).toBe('Book the babysitter');
    expect(stepKey('Ask about the forty folding chairs and the long tables')).toBeNull();
    expect(stepKey('If it rains, move the tables for the buffet to the garage')).toBeNull();
    expect(stepKey('Check what Cancel For Any Reason pays before you add it')).toBeNull();
    const bad = all.map((s) => ({ ...s, key: stepKey(s.label) })).filter((s) => s.key && (s.key.length > STEP_KEY_MAX || /…/.test(s.key) || !s.label.startsWith(s.key))).map((s) => `${s.who}: ${s.key}`);
    expect(bad).toEqual([]);
  });
  it('a row under the headline (the calm screen) takes the key when the headline already said it', () => {
    expect(titleUnderHeadline(LONG, LONG + '.')).toBe('Call the rental company');
    expect(titleUnderHeadline(LONG, 'Decide the menu.')).toBe(LONG);
    expect(titleUnderHeadline(LONG + ' and the cake table', LONG + ' and…')).toBe('Call the rental company');
  });
  it('the app asks a late typed step whole and puts only the act on its key', () => {
    const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + 8);
    const ev = { id: 'once', name: 'Backyard supper', type: 'Dinner Party', date: d.toISOString().slice(0, 10), createdAt: new Date(Date.now() - 60 * 864e5).toISOString(), startTime: '18:00', startTimeSource: 'host', venue: 'Our place', venueKind: 'home', venueAddress: '42 Elm Ct, Springfield, VA 22150', venueCity: 'Springfield, VA', guestMode: 'count', guestEstimate: 12, guestCount: 12, guestCountSource: 'host', totalBudget: 900, guests: [], vendors: [], budget: [], timeline: [{ id: 'c1', task: LONG, leadDays: -30, week: 'x', done: false, category: 'planning', phase: 'planning' }] };
    expect(_selectEventNextActionInner(ev).primaryCta).toBe('Call the rental company');
    // no detail word to cut before: the key opens the step's row, never the sentence again and never a route's internal name
    const plain = { ...ev, timeline: [{ ...ev.timeline[0], task: 'Ask the neighbors whether they can keep the driveway clear that evening' }] };
    expect(_selectEventNextActionInner(plain).primaryCta).toBe('Open your checklist');
  });
});

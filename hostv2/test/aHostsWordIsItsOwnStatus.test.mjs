// P0-2 S2: the fifth status, "said" (the host told the app this is handled; nothing in the app checks it).
// The vocabulary (statusLegend STATUS) owns its word, color name and ink; the engine (src/lib/statusBasis greenFrom) names
// the same key; the theme sets one dot and one ink for it from the same source. No screen shows it yet (stage 3).
// Red-proof: delete STATUS.said, or rename the engine's 'said', or paste the word into theme.js, and this fails.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { STATUS } from '../src/statusLegend.js';
import { PLAN_STATES } from '../src/planDoors.js';
import { greenFrom } from '../../src/lib/statusBasis.js';
import tokens from '../src/neuTokens.json';

const src = (f) => fs.readFileSync(new URL('../src/' + f, import.meta.url), 'utf8');

describe('said: the fifth status, one source', () => {
  it('STATUS has said, with a word, a grey color name (never green) and a note', () => {
    const s = STATUS.said;
    expect(s, 'STATUS.said').toBeTruthy();
    expect(s.key).toBe('said');
    expect(s.word).toBe('Marked by you');
    expect(s.color).toBe('grey');
    expect(s.note).toBeTruthy();
  });
  it('every word the engine rolls a claim up to that is shown as a status is a STATUS key', () => {
    const word = (claims) => greenFrom(claims);
    expect(STATUS[word([{ done: true, basis: 'act' }])], 'done').toBeTruthy();
    expect(word([{ done: true, basis: 'host_claim' }])).toBe('said');
    expect(STATUS[word([{ done: true, basis: 'host_claim' }])].key).toBe('said');
  });
  it('the tokens carry its ink and glow beside the other four, and its ink never turns on by itself', () => {
    expect(Object.keys(tokens.status.ink).sort()).toEqual(Object.keys(STATUS).sort());
    expect(Object.keys(tokens.status.inkOn).sort()).toEqual(Object.keys(STATUS).sort());
    expect(tokens.status.inkOn.said).toBe(false);
    expect(STATUS.said.token, 'its mark is the empty well: no color of its own').toBeNull();
  });
  it('no screen shows it yet: the plan legend is still its four', () => {
    expect(PLAN_STATES.map((p) => p.status).filter(Boolean)).toEqual(['next', 'needs', 'open', 'done']);
  });
  it('theme.js and the plan legend restate nothing: the word lives once, in statusLegend', () => {
    for (const f of ['theme.js', 'planDoors.js', 'CalendarSheet.jsx']) expect(src(f).includes('Marked by you'), f).toBe(false);
    expect((src('statusLegend.js').match(/Marked by you/g) || []).length).toBe(1);
  });
});

import { partsStatus, statusTally } from '../src/partPathFor.js';
describe('said in the row verdict', () => {
  it('current parts (no said flag) read now / open / done exactly as before', () => {
    expect(partsStatus([{ handled: true }, { handled: true }])).toBe('done');
    expect(partsStatus([{ handled: true }, { handled: false }])).toBe('open');
    expect(partsStatus([{ handled: false, now: true }])).toBe('now');
    expect(partsStatus([])).toBeNull();
  });
  it('every part handled with one resting on the host\'s word is said; an open part or a need still wins', () => {
    expect(partsStatus([{ handled: true, said: true }, { handled: true }])).toBe('said');
    expect(partsStatus([{ handled: true, said: true }, { handled: false }])).toBe('open');
    expect(partsStatus([{ handled: true, said: true }, { handled: false, now: true }])).toBe('now');
  });
  it('a said row is not counted as done', () => {
    expect(statusTally(['done', 'said', 'open'])).toEqual({ done: 1, total: 3 });
  });
});
